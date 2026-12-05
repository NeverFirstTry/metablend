// The weighting formula's shadow run (supabase/station-errors.sql): which reading each
// source is compared with. Pure, so it runs under plain node --test. Nothing here feeds
// the live weights: those keep using the airports only.
import { haversineKm } from './geo.js'
import { blendSummitHourly } from './hike/blend.js'
import { median, rawErrors } from './scoring.js'

// Featured summits with an official GeoSphere station on top: within 300 m and 50 m of height.
export const SUMMITS = [
  { name: 'Patscherkofel', lat: 47.20883, lon: 11.46061, elev: 2246, station: 11126 },
  { name: 'Hoher Sonnblick', lat: 47.0541, lon: 12.95743, elev: 3106, station: 11343 },
  { name: 'Schöckl', lat: 47.19762, lon: 15.46253, elev: 1445, station: 11241 },
  { name: 'Dobratsch', lat: 46.60366, lon: 13.67039, elev: 2166, station: 11265 },
  { name: 'Schmittenhöhe', lat: 47.32936, lon: 12.73762, elev: 1965, station: 11340 },
]

// lib/shadow-stations.json: [id, lat, lon, height in m] of GeoSphere's stations up to 1500 m (a town isn't
// checked against a mountain top). The shadow run compares within 10 km whatever the heights; the live
// calibration holds the station's height against the forecast point's (app/api/station-calibrate).
export function nearestStation(stations, lat, lon, maxKm = 10) {
  let best = null
  for (const [id, sLat, sLon, alt] of stations) {
    const km = haversineKm(lat, lon, sLat, sLon)
    if (km <= maxKm && (!best || km < best.km)) best = { id, km: Math.round(km * 10) / 10, alt }
  }
  return best
}

// A station in town says more about the town than an airport up to 60 km away.
export function chooseTruth({ stationTemp, stationKm, metarTemps, metarKm }) {
  if (typeof stationTemp === 'number') return { truth: 'station', actual: stationTemp, km: stationKm }
  if (metarTemps?.length) return { truth: 'metar', actual: median(metarTemps), km: metarKm }
  return null
}

// Each model at the summit, this hour, against the summit's station.
export function summitErrors(parsed, hourIso, actual) {
  const now = (parsed?.series ?? []).flatMap(s => {
    const p = s.hourly.find(h => h.t.startsWith(hourIso))
    return p ? [{ api_id: s.id, temp: p.temp }] : []
  })
  return rawErrors(now, actual)
}

// The summit temperature as the app's peak view shows it for this hour: the same blend (lib/hike/blend.js) with
// the outlook's weights by lead time. null when no model has the hour (a later hour is not taken for it).
export function summitShown(parsed, hourIso, weightsByHorizon) {
  const h = blendSummitHourly(parsed?.series ?? [], weightsByHorizon, { nowLocal: `${hourIso}:00`, elev: 0, hours: 1 })[0]
  return h?.t.startsWith(hourIso) && typeof h.temp === 'number' ? h.temp : null
}

// GeoSphere's answer for several stations at once → Map(station id → latest temperature).
export function stationTemps(body) {
  const temps = new Map()
  for (const f of body?.features ?? []) {
    const reading = f.properties?.parameters?.TL?.data?.findLast(v => v != null)
    if (typeof reading === 'number') temps.set(Number(f.properties.station), reading)
  }
  return temps
}

// The free air at a summit (owner, 2026-12-05: shadow only, nothing visible). Open-Meteo brings a model's 2 m value
// from the model's own ground up to the summit with a fixed 6.5 degrees per km, and that ground lies 100 to 1,700 m
// below the tops: the peak view was 3.4 degrees too cold on average at the five summits (7 Nov to 5 Dec 2026), 7.8 on
// 1 to 5 Dec. The air itself at the summit's height, between two of the models' pressure levels, needs no such step.
// Pressure levels with the height each lies at in a standard atmosphere, in metres.
const AIR_LEVELS = [[1000, 110], [925, 760], [850, 1460], [800, 1950], [700, 3010], [600, 4200], [500, 5570], [400, 7180], [300, 9160]]
export const AIR_MODELS = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless']

// The level nearest the summit's height and its two neighbours: a level's real height moves by a few hundred
// metres with the weather, so the two around the summit are not known beforehand.
export function airLevels(elev) {
  const nearest = AIR_LEVELS.reduce((best, [, m], i) => (Math.abs(m - elev) < Math.abs(AIR_LEVELS[best][1] - elev) ? i : best), 0)
  const mid = Math.min(Math.max(nearest, 1), AIR_LEVELS.length - 2)
  return AIR_LEVELS.slice(mid - 1, mid + 2).map(([hPa]) => hPa)
}

// Temperature and height of those levels: the same day and clock as the summit request, and no elevation,
// since the air's height comes with it. Six variables for three models: 1.8 weighted calls.
export const freeAirUrl = ({ lat, lon, elev }) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${airLevels(elev).flatMap(l => [`temperature_${l}hPa`, `geopotential_height_${l}hPa`]).join(',')}&models=${AIR_MODELS.join(',')}&forecast_days=1&timezone=auto`

// The air's temperature at the summit's height this hour: each model between the two levels around the summit,
// then the models' mean. A model whose levels do not lie around the summit, or with a value missing, does not
// vote (nothing is carried on beyond a level). null when no model has it.
export function freeAirAt(hourly, hourIso, elev, levels = airLevels(elev), models = AIR_MODELS) {
  const i = hourly?.time?.findIndex(t => t.startsWith(hourIso)) ?? -1
  if (i < 0) return null
  const temps = models.flatMap(m => {
    const points = levels.map(l => [hourly[`geopotential_height_${l}hPa_${m}`]?.[i], hourly[`temperature_${l}hPa_${m}`]?.[i]])
      .filter(([z, t]) => typeof z === 'number' && typeof t === 'number').sort((a, b) => a[0] - b[0])
    const above = points.findIndex(([z]) => z >= elev)
    if (above < 1) return []
    const [z0, t0] = points[above - 1], [z1, t1] = points[above]
    return [t0 + (t1 - t0) * (elev - z0) / (z1 - z0)]
  })
  return temps.length ? Math.round(temps.reduce((sum, t) => sum + t, 0) / temps.length * 100) / 100 : null
}

// What the row keeps of it, each against the station like every entry, under names no source has: the free air,
// and "half ICON as today, half free air" (the variant with the fewest hours too warm in the replay). ICON is the
// model whose ground lies nearest the tops; without its value this hour there is no half and half.
export function summitVariants({ icon, freeAir, actual }) {
  if (typeof freeAir !== 'number') return {}
  const against = v => Math.round((v - actual) * 100) / 100
  return { 'variant:free-air': against(freeAir), ...(typeof icon === 'number' ? { 'variant:half-icon-free-air': against((icon + freeAir) / 2) } : {}) }
}
