import { withErrorLog, logError } from '@/lib/log'
import { clientIp, isInternal } from '@/lib/auth'
import { createRateLimiter } from '@/lib/ratelimit'
import { getRegion } from '@/lib/weather'
import { geocodeCity, learnName as learnNameOf } from '@/lib/geocode'
import { pickLang } from '@/lib/share'
import { parseNear } from '@/lib/geo'
import { fetchOpenMeteoMultiRaw } from '@/lib/outlook/sources'
import { loadClimate } from '@/lib/climate-store'
import { fetchNationalRaw, fetchMetNorwayRaw } from '@/lib/outlook/national'
import { buildOutlook } from '@/lib/outlook/build'
import { loadOutlookWeights } from '@/lib/outlook/weights'
import { saveSnapshots } from '@/lib/outlook/snapshots'
import { lastUpstreamFailure } from '@/lib/outlook/http'
import { noStore } from '@/lib/no-store'
import { keepAnswer, lastAnswer, keptResponse, placeKey, asker } from '@/lib/last-answer'

// The future forecast: today, tomorrow and the week — consensus + headlines.
// Language-neutral on purpose — every visitor of a city shares one CDN copy
// for 2 hours, so 1 or 1,000 viewers cost the same upstream calls. The models
// behind it change every few hours; what changes by the hour is "now", and
// every reader works that out itself (lib/outlook/at-now.js). After the 2 hours
// the copy is served for 30 minutes more while a new one is built: an answer is
// never older than two and a half hours.

const TTL = 7200, STALE = 1800
const limiter = createRateLimiter({ max: 40, windowMs: 60 * 1000, loadTest: true })

export const GET = withErrorLog('outlook', async (request) => {
  const sp = new URL(request.url).searchParams
  const q = sp.get('city')?.trim()
  if (!q) return noStore({ error: 'No city specified' }, 400)
  // the place is looked up in the visitor's language, like /api/forecast does —
  // in English, "Wien" is a town in Missouri, not Vienna
  const lang = pickLang(sp.get('lang'))
  // only cache misses reach this point — CDN hits never invoke the function
  if (!isInternal(request) && limiter.limited(clientIp(request))) return noStore({ error: 'Too many requests — please slow down.' }, 429)

  // where the search came from: tells same-name towns apart (lib/geo.js)
  const geo = await geocodeCity(q, lang, parseNear(sp.get('near')))
  if (!geo) return noStore({ error: `"${q}" was not found.` }, 404)
  const region = getRegion(geo.lat, geo.lon)

  const [multi, climate, national, weights, learnName] = await Promise.all([
    fetchOpenMeteoMultiRaw(geo.lat, geo.lon),
    // who asks: a place without a climate table is asked from the archive only within the day's budget (lib/climate-store.js)
    loadClimate(geo.lat, geo.lon, { by: asker(request) }),
    fetchNationalRaw(geo.lat, geo.lon),
    loadOutlookWeights(region),
    learnNameOf(geo, lang),
  ])
  // Open-Meteo hangs now and then on the full request: note how often
  if (!multi || multi.fallback) await logError('outlook.upstream', new Error(multi ? 'fell back to the core models' : 'model request failed'), { upstream: lastUpstreamFailure() })
  // The model request gave nothing: the place's last good answer comes first (up to 24 hours old,
  // marked with its time), then the one-source fallback below, then the error (lib/last-answer.js).
  // The place's name and country are this request's own: a kept answer carries none.
  const place = placeKey(geo.lat, geo.lon)
  if (!multi) {
    const kept = await lastAnswer('outlook', place)
    if (kept) return keptResponse({ ...kept.body, city: geo.name, country: geo.country ?? null, cc: geo.cc ?? null, lat: geo.lat, lon: geo.lon }, kept.madeAt)
  }
  // MET Norway only as the fallback when the model request failed
  const met = multi ? null : await fetchMetNorwayRaw(geo.lat, geo.lon)

  const { payload, series, utcOffsetSec, todayLocal } = buildOutlook({ geo, region, multi, climate, national, met, weights })
  if (!payload.hourly.length && !payload.days.length) {
    return noStore({ error: 'Forecast unavailable right now — please try again shortly.' }, 502)
  }

  // Learning must never break the forecast itself. Snapshots are keyed by the
  // English name; without one (lookup failed) this round is skipped rather
  // than filed under a second name for the same city.
  try {
    if (learnName) await saveSnapshots({ city: learnName, lat: geo.lat, lon: geo.lon, region, series, utcOffsetSec, todayLocal })
  } catch (e) {
    await logError('outlook.snapshot', e, { city: learnName })
  }

  // kept for an outage: the models' answer only (never the one-source fallback), without the place's name
  if (multi) await keepAnswer('outlook', place, { ...payload, city: null, country: null, cc: null }, { by: asker(request) })

  return Response.json(payload, {
    headers: { 'Cache-Control': `public, s-maxage=${TTL}, stale-while-revalidate=${STALE}` },
  })
})
