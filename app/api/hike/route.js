import { LIVE_HEADER } from '@/lib/hike/summit-props'
import { withErrorLog, logError } from '@/lib/log'
import { clientIp, isInternal } from '@/lib/auth'
import { createRateLimiter } from '@/lib/ratelimit'
import { getRegion } from '@/lib/weather'
import { loadOutlookWeights } from '@/lib/outlook/weights'
import { parsePeakQuery } from '@/lib/hike/params'
import { fetchSummitRaw } from '@/lib/hike/sources'
import { buildHike } from '@/lib/hike/build'
import featured from '@/lib/hike/featured.json'
import { lastUpstreamFailure } from '@/lib/outlook/http'
import { noStore } from '@/lib/no-store'
import { keepAnswer, lastAnswer, keptResponse, placeKey, asker } from '@/lib/last-answer'

// Summit forecast for one peak: the outlook's models downscaled to its
// height. Language-neutral and CDN-cached per peak for an hour.

// an hour, then 30 minutes more while a new copy is built: at most 90 minutes old, as it was with
// 30 minutes and an hour (2026-11-10), so what reads it needs no change
const TTL = 3600, STALE = 1800
// stored=only reads the database, not Open-Meteo; the kept copy changes when a summit page is built again
const KEPT_ONLY_TTL = 600
const limiter = createRateLimiter({ max: 40, windowMs: 60 * 1000, loadTest: true })

export const GET = withErrorLog('hike', async (request) => {
  const sp = new URL(request.url).searchParams
  const peak = parsePeakQuery(sp)
  // models=core: the summit pages' stored copy, three models (lib/hike/summit-props.js). Who is counted
  // for the Open-Meteo request: the stored copy, the page's live button (it names itself in a header, so
  // the address and the CDN's hourly copy stay the shared ones) or everyone else
  const stored = sp.get('models') === 'core'
  const kind = stored ? 'summit-page' : request.headers.get(LIVE_HEADER) === '1' ? 'summit-live' : 'summit'
  if (!peak) return noStore({ error: 'lat, lon and elev are required' }, 400)
  // only cache misses reach this point — CDN hits never invoke the function
  if (!isInternal(request) && limiter.limited(clientIp(request))) return noStore({ error: 'Too many requests — please slow down.' }, 429)

  // stored=only: the summit pages' kept copy and nothing else, never Open-Meteo (the first-time peaks' shelf,
  // owner 2026-11-22); none kept: 404, and the shelf leaves the peak out
  if (sp.get('stored') === 'only') {
    const kept = await lastAnswer('summit', `${placeKey(peak.lat, peak.lon)},${peak.elev},core`)
    if (!kept) return noStore({ missing: true }, 404)
    return Response.json(kept.body, { headers: { 'Cache-Control': `public, s-maxage=${KEPT_ONLY_TTL}` } })
  }

  const region = getRegion(peak.lat, peak.lon)
  const [multi, weights] = await Promise.all([
    fetchSummitRaw(peak.lat, peak.lon, peak.elev, undefined, { coreOnly: stored, kind }),
    loadOutlookWeights(region),
  ])
  // Open-Meteo hangs now and then on the full request: note how often
  if (!multi || multi.fallback) await logError('hike.upstream', new Error(multi ? 'fell back to the core models' : 'no summit forecast'), { upstream: lastUpstreamFailure() })
  // the grade of a listed summit sets how much daylight its descent keeps; the request has only coordinates
  const listed = featured.find(p => Math.round(p.lat * 1e3) / 1e3 === peak.lat && Math.round(p.lon * 1e3) / 1e3 === peak.lon)
  const payload = buildHike({ peak: { ...peak, grade: listed?.grade }, region, multi, weights })
  // Open-Meteo refused or dropped every request: say so with 200, never cached, so the peak view shows
  // its retry card instead of a server error; the summit pages, push dispatch and the widget treat it as missing
  // (first the peak's last good answer, up to 24 hours old and marked with its time: lib/last-answer.js)
  const place = `${placeKey(peak.lat, peak.lon)},${peak.elev}${stored ? ',core' : ''}`
  if (!payload.hourly.length) {
    const kept = await lastAnswer('summit', place)
    if (kept) return keptResponse({ ...kept.body, peak: payload.peak }, kept.madeAt)
    return noStore({ ...payload, unavailable: true }, 200)
  }
  // kept for an outage, without the name this request gave the peak: one request must not name it for others
  await keepAnswer('summit', place, { ...payload, peak: { ...payload.peak, name: null } }, { by: asker(request) })

  return Response.json(payload, {
    headers: { 'Cache-Control': `public, s-maxage=${TTL}, stale-while-revalidate=${STALE}` },
  })
})
