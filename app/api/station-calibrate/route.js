import { openMeteoFetch, countRequest } from '@/lib/open-meteo'
import { supabase } from '@/lib/supabase'
import { readAll } from '@/lib/push/paging'
import { median, deltaFromDiff, rawErrors } from '@/lib/scoring'
import { applyDeltas } from '@/lib/weights'
import { updateCityBias, shownConsensus } from '@/lib/blend'
import { withErrorLog, logError } from '@/lib/log'
import { withJobLog } from '@/lib/job-log'
import { jobKeyProblem } from '@/lib/auth'
import { haversineKm } from '@/lib/geo'
import { localHourIso } from '@/lib/localtime'
import { parseSummitMulti } from '@/lib/hike/parse'
import { OM_MODELS } from '@/lib/outlook/models'
import { SUMMITS, nearestStation, chooseTruth, summitErrors, stationTemps, summitShown } from '@/lib/shadow'
import { loadOutlookWeights } from '@/lib/outlook/weights'
import { purgeShortLived, SHORT_LIVED } from '@/lib/retention'

// Ground-truth calibration from aviation METAR observations (NOAA Aviation
// Weather Center — free, no key). For each city with a recent forecast, pull
// every METAR in a bounding box around it, take the median temperature of the
// nearest fresh reports as ground truth, and re-weight every API's stored
// forecast against it — same delta/normalization the feedback route uses.
// Replaced Weather Underground PWS, which required a key we never had, so the
// hourly calibration had been silently skipping since launch.
// Where no airport is near, a town's own official station stands in (STATION_KM).

// METARs are prefetched in parallel and weights persist as one batch upsert,
// and 15 cities of DB work once outgrew a short limit (a run 504ed when
// traffic picked up) — the shared 300 s default gives it real headroom.

const RADIUS_KM = 60           // METAR stations (airports) are sparser than PWS
const LOOKBACK_MIN = 60        // only score forecasts stored in the last hour
const MAX_CITIES = 15          // cap per run out of courtesy to the free API
const MAX_STATIONS = 4         // nearest N fresh reports (median of these)
const MAX_OBS_AGE_MIN = 90     // METARs are hourly; skip anything staler
// Where no airport is within RADIUS_KM (East Tyrol has none) the town's own official station is the truth,
// when one stands this near (owner, 2026-11-14: Lienz, Sillian, Großkirchheim). Not farther: Ainet's nearest
// is Lienz's, 9.9 km down the valley, and Matrei's stands 267 m higher in the next valley.
const STATION_KM = 3
// And only when the forecast point lies this near the station's height (owner, 2026-11-15): Sillianberg is
// a hamlet 312 m above Sillian's station, 1.3 km away. A degree is about 150 m of height. Sillian itself
// falls out as well while its stored point lies on the slope, 180 m above the village and its station.
const HEIGHT_M = 100

// Fresh METAR observations within RADIUS_KM of the point, nearest first.
// Returns { temps, winds, km } — temps in °C, winds in km/h (METAR wspd is knots),
// km to the nearest report.
async function metarObs(lat, lon) {
  const bbox = `${(lat - 0.7).toFixed(2)},${(lon - 1.0).toFixed(2)},${(lat + 0.7).toFixed(2)},${(lon + 1.0).toFixed(2)}`
  try {
    const res = await fetch(`https://aviationweather.gov/api/data/metar?bbox=${bbox}&format=json`, {
      headers: { 'User-Agent': 'MetaBlend/1.0 github.com/NeverFirstTry/metablend' }, // as every other request to this service
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return { temps: [], winds: [] }
    const reports = await res.json()
    if (!Array.isArray(reports)) return { temps: [], winds: [] }
    const cutoff = Date.now() - MAX_OBS_AGE_MIN * 60 * 1000
    const nearest = reports
      .filter(r => typeof r.temp === 'number' && r.lat != null && r.lon != null)
      .filter(r => !r.reportTime || new Date(r.reportTime).getTime() >= cutoff)
      .map(r => ({ ...r, distanceKm: haversineKm(lat, lon, r.lat, r.lon) }))
      .filter(r => r.distanceKm <= RADIUS_KM)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, MAX_STATIONS)
    return {
      temps: nearest.map(r => r.temp),
      winds: nearest.filter(r => typeof r.wspd === 'number').map(r => r.wspd * 1.852),
      km: nearest.length ? Math.round(nearest[0].distanceKm * 10) / 10 : null,
    }
  } catch {
    return { temps: [], winds: [] }
  }
}

// The official stations (GeoSphere, 10-minute readings) nearest to this run's places, and the five summit
// stations: one request. → { near: per place { id, km } or null, temps: Map(station id → °C) }. A list or
// an answer that fails costs the stations, never the airports.
async function stationReadings(cities) {
  try {
    const { default: stations } = await import('@/lib/shadow-stations.json')
    const near = cities.map(c => nearestStation(stations, c.lat, c.lon))
    const ids = [...new Set([...near.filter(Boolean).map(s => s.id), ...SUMMITS.map(s => s.station)])]
    const res = await fetch(`https://dataset.api.hub.geosphere.at/v1/station/current/tawes-v1-10min?parameters=TL&station_ids=${ids.join(',')}`, { signal: AbortSignal.timeout(8000) }).catch(() => null)
    return { near, temps: stationTemps(res?.ok ? await res.json() : null) }
  } catch (e) {
    await logError('station-readings', e)
    return { near: cities.map(() => null), temps: new Map() }
  }
}

// The height of each place's forecast point in Open-Meteo's height model (the one its forecasts for the
// point use): one request for all of them, counted with the shadow run's. [] when it does not answer:
// without a height a place is not checked against its station.
async function pointHeights(places) {
  if (!places.length) return []
  const url = `https://api.open-meteo.com/v1/elevation?latitude=${places.map(p => p.lat).join(',')}&longitude=${places.map(p => p.lon).join(',')}`
  void countRequest(url, { kind: 'shadow' })
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) }).catch(() => null)
  const body = res?.ok ? await res.json().catch(() => null) : null
  return Array.isArray(body?.elevation) ? body.elevation : []
}

// Formula shadow run (supabase/station-errors.sql): every source's raw error, also where
// no airport is near (a town's official station within 10 km) and on summits with a station on top.
// The weights don't read it, and until the table exists (PGRST205) there's nothing to log.
async function saveShadow(cities, forecasts, observations, since, { near, temps }) {
  const rows = []
  for (const [i, { city, region }] of cities.entries()) {
    const reading = chooseTruth({ stationTemp: temps.get(near[i]?.id), stationKm: near[i]?.km, metarTemps: observations[i].temps, metarKm: observations[i].km })
    if (!reading) continue
    const latest = {}
    forecasts.filter(f => f.city === city).forEach(f => { latest[f.api_id] = f })
    // not the short-lived sources: an error beside the reading is the source's value, kept for the log's 30 days
    rows.push({ city, region, truth: reading.truth, truth_km: reading.km ?? null, actual: reading.actual, shown: await shownConsensus(city, since), errors: rawErrors(Object.values(latest).filter(f => !SHORT_LIVED.includes(f.api_id)), reading.actual) })
  }
  // the weights the peak view blends a summit with (one read a run), for the value it showed this hour
  const summitWeights = SUMMITS.some(s => temps.has(s.station)) ? await loadOutlookWeights('europe') : {}
  await Promise.all(SUMMITS.filter(s => temps.has(s.station)).map(async s => {
    // temperature only, one day: the app's summit request is far bigger than this needs
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lon}&elevation=${s.elev}&hourly=temperature_2m&models=${OM_MODELS.map(m => m.model).join(',')}&forecast_days=1&timezone=auto`
    // The free air at the summit's height (lib/shadow.js, freeAirUrl) is NOT asked here: no pressure level is on
    // our own server's disk, it reads them from S3 inside the request, and on 2026-12-05 two such requests in a
    // row ran into their time limit and left our server out for ten minutes for every visitor. It comes back
    // when the levels are on that disk and a background request can no longer start a pause.
    const answer = await openMeteoFetch(url, { timeoutMs: 8000, kind: 'shadow' }).catch(() => null)
    const parsed = answer?.ok ? parseSummitMulti(await answer.json().catch(() => null)) : null // one bad body costs one summit, not the hour
    if (!parsed) return
    const actual = temps.get(s.station)
    const hour = localHourIso(parsed.utcOffsetSec).slice(0, 13)
    const errors = summitErrors(parsed, hour, actual)
    // shown: what the app's peak view displays for this hour (since 2026-11-21; null in older rows)
    if (Object.keys(errors).length) rows.push({ city: s.name, region: 'europe', truth: 'summit', truth_km: 0, actual, shown: summitShown(parsed, hour, summitWeights), errors })
  }))
  if (!rows.length) return
  const { error } = await supabase.from('station_errors').insert(rows)
  if (error && error.code !== 'PGRST205') await logError('station-errors', error)
}

export const GET = withErrorLog('station-calibrate', withJobLog('station-calibrate', async (request) => {
  // Triggered by an external scheduler (GitHub Action / cron-job.org) rather than
  // a Vercel cron: needs CALIBRATE_SECRET, configured and matching.
  const denied = jobKeyProblem(request)
  if (denied) return Response.json({ error: denied.error }, { status: denied.status })

  const since = new Date(Date.now() - LOOKBACK_MIN * 60 * 1000).toISOString()
  const runStart = new Date().toISOString() // rows written during the run are scored next time
  // Ordered oldest-first so "last row wins" below really is the latest per API.
  // Every page: one request stops at 1000 rows.
  const forecasts = await readAll((from, to) => supabase
    .from('forecasts')
    .select('city, lat, lon, api_id, temp, wind_kmh, region, created_at')
    .gte('created_at', since)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .range(from, to))
  if (!forecasts?.length) {
    // the summits need no forecast rows, so a quiet hour still records them
    await saveShadow([], [], [], since, await stationReadings([])).catch(e => logError('station-errors', e))
    await purgeShortLived(supabase, runStart)
    return Response.json({ skipped: 'no forecasts in the last hour', since })
  }

  // Unique cities (with coordinates), capped
  const seen = new Set()
  const cities = []
  for (const f of forecasts) {
    if (f.lat == null || f.lon == null) continue
    if (!seen.has(f.city) && cities.length < MAX_CITIES) {
      seen.add(f.city)
      cities.push({ city: f.city, lat: f.lat, lon: f.lon, region: f.region ?? 'global' })
    }
  }

  const results = []
  let calibrated = 0

  // The slow network part runs in parallel up front; the DB scoring below
  // stays serial on purpose — cities in the same region touch the same weight
  // rows, and concurrent read-modify-writes would drop deltas.
  const [observations, town] = await Promise.all([Promise.all(cities.map(c => metarObs(c.lat, c.lon))), stationReadings(cities)])

  // The places whose own station may stand in: no airport near, the station within STATION_KM and with a
  // reading. Then the height of each one's forecast point against its station's (HEIGHT_M).
  const own = cities.flatMap((c, i) => (!observations[i].temps.length && town.near[i]?.km <= STATION_KM && typeof town.temps.get(town.near[i].id) === 'number' ? [i] : []))
  const heights = await pointHeights(own.map(i => cities[i]))
  const stationOf = new Map(own.flatMap((i, n) => (Math.abs(heights[n] - town.near[i].alt) <= HEIGHT_M ? [[i, town.temps.get(town.near[i].id)]] : [])))

  for (const [i, { city, lat, lon, region }] of cities.entries()) {
    const { temps, winds } = observations[i]
    const station = stationOf.get(i)
    if (!temps.length && typeof station !== 'number') { results.push({ city, skipped: `no fresh METAR within ${RADIUS_KM}km` }); continue }
    const actualTemp = temps.length ? median(temps) : station
    const actualWind = winds.length ? median(winds) : null

    // 4. Latest stored forecast per API for this city (within the lookback window)
    const latestPerApi = {}
    forecasts.filter(f => f.city === city).forEach(f => { latestPerApi[f.api_id] = f })
    const unique = Object.values(latestPerApi)

    // Cross-API median forecast — used for the outlier guard, same as feedback
    const medForecast = median(unique.map(f => f.temp))

    // Teach MetaBlend Local from station ground truth: its error vs the
    // consensus shown (the raw-source median, our own source excluded, when
    // none was stored in the window).
    const real = unique.filter(f => f.api_id !== 'metablend')
    if (real.length) {
      const shown = await shownConsensus(city, since)
      await updateCityBias(city, lat, lon, region, actualTemp - (shown ?? median(real.map(f => f.temp))))
    }

    // 5. Score + re-weight (identical math to the feedback / calibrate routes).
    // Temperature is the primary delta; when both sides report wind, a second
    // delta on the looser 'wind' scheme rewards wind accuracy too.
    const deltaMap = {}
    for (const f of unique) {
      const tempDelta = Math.abs(f.temp - medForecast) > 5
        ? -2
        : deltaFromDiff(Math.abs(f.temp - actualTemp), 'instant')
      const deltas = [tempDelta]
      if (actualWind != null && typeof f.wind_kmh === 'number') {
        deltas.push(deltaFromDiff(Math.abs(f.wind_kmh - actualWind), 'wind'))
      }
      deltaMap[f.api_id] = deltas
    }

    const applied = await applyDeltas(region, deltaMap)
    if (!applied) continue

    results.push({
      city,
      truth: temps.length ? 'metar' : 'station',
      actualTemp: Math.round(actualTemp * 10) / 10,
      actualWind: actualWind != null ? Math.round(actualWind) : null,
      stations: temps.length,
      apis: applied.map(u => ({ id: u.id, deltas: u.deltas })),
    })
    calibrated++
  }

  // the weights are saved by now: whatever happens in here can't touch them
  await saveShadow(cities, forecasts, observations, since, town).catch(e => logError('station-errors', e))

  // WeatherAPI's terms cap caching of current conditions at 60 minutes: its
  // rows were scored above and go now (lib/retention.js)
  await purgeShortLived(supabase, runStart)

  return Response.json({ calibrated, since, radiusKm: RADIUS_KM, results })
}))
