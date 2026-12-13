import { withErrorLog, logError } from '@/lib/log'
import { withJobLog } from '@/lib/job-log'
import { jobKeyProblem } from '@/lib/auth'
import { runDispatch } from '@/lib/push/dispatch'
import * as store from '@/lib/push/store'
import { senderFromEnv } from '@/lib/push/send'
import { getRegion } from '@/lib/weather'
import { loadOutlookWeights } from '@/lib/outlook/weights'
import { getJson as outlookGetJson } from '@/lib/outlook/http'
import { routeWeather } from '@/lib/route/weather'
import { weatherElevations } from '@/lib/route/weather-heights'
import { supabase } from '@/lib/supabase'
import { warningsIn, warningsAtPoint } from '@/lib/warnings/store'
import { lookupWarnings } from '@/lib/warnings/lookup'
import { avalancheLevel } from '@/lib/avalanche/avalanche'
import { ratingsFor } from '@/lib/avalanche/fetch'

// Hourly from pg_cron (supabase/cron.sql, job push-dispatch-hourly), and every
// 15 minutes with ?only=rain (rain and official warnings; job push-dispatch-nowcast), with the calibrate
// secret from Vault — same gate as /api/station-calibrate.
// ?dry=1 lists what would be sent right now without sending anything.

// our own endpoints, with the server key: outlook / summit / nowcast skip
// their per-visitor limits for it (one run asks for every home city)
async function getJson(url) {
  const key = process.env.CALIBRATE_SECRET
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: key ? { 'x-calibrate-key': key } : {} })
    if (!r.ok) return null
    const j = await r.json()
    return j?.error ? null : j
  } catch { return null }
}

// weather along a planned route, with the same regional weights as /api/route-weather, and heights for a route
// planned without them from the same day's cap (no address here: the job asks for every phone)
async function routeWeatherFor(q) {
  const weights = await loadOutlookWeights(getRegion(q.points[0].lat, q.points[0].lon))
  return routeWeather(q, { getJson: outlookGetJson, getElevations: weatherElevations(), weights })
}

// The two region maps are 1.5 and 1.7 MB: loaded on the first lookup that
// needs them, not on every cold start (most runs plan no hike, so the
// avalanche map usually never loads at all).
const warningRegions = () => import('@/lib/warnings/regions.json').then(m => m.default)
const avalancheRegions = () => import('@/lib/avalanche/regions.json').then(m => m.default)

// official warnings at a spot; null outside MeteoAlarm's regions (model-based alerts then)
const warningsAt = async (lat, lon, cc = null) => {
  const found = await lookupWarnings(lat, lon, cc, {
    regionData: await warningRegions(), inRegions: ids => warningsIn(supabase, ids), atPoint: (la, lo) => warningsAtPoint(supabase, la, lo),
  })
  return found.covered ? found.warnings : null
}

// the official avalanche danger at a spot on a day (1–5), null where not rated
const avalancheAt = async (lat, lon, date) => avalancheLevel(await avalancheRegions(), await ratingsFor(date), lat, lon)?.level ?? null

export const GET = withErrorLog('push.dispatch', withJobLog('push-dispatch', async (request) => {
  const denied = jobKeyProblem(request) // no key configured → nobody can trigger sends
  if (denied) return Response.json({ error: denied.error }, { status: denied.status })
  const sp = new URL(request.url).searchParams
  const dry = sp.get('dry') === '1'
  const only = sp.get('only') === 'rain' ? 'rain' : null
  const summary = await runDispatch({ store, getJson, sender: senderFromEnv(), dry, routeWeather: routeWeatherFor, only, warningsAt, avalancheAt })
  if (summary.failed) await logError('push.dispatch', new Error(`${summary.failed} sends failed`), { errors: summary.errors })
  // out of time: what the run did not get to (lib/push/dispatch.js RUN_MS); a sign of a flood of registrations
  const { leftPlaces, leftPlans, leftSends } = summary
  if (leftPlaces || leftPlans || leftSends) await logError('push.dispatch', new Error('the run ran out of time'), { leftPlaces, leftPlans, leftSends, devices: summary.devices, cities: summary.cities })
  if (summary.warningErrors?.length) await logError('push.warnings', new Error(summary.warningErrors[0]), { errors: summary.warningErrors })
  return Response.json(summary, { headers: { 'Cache-Control': 'no-store' } })
}))
