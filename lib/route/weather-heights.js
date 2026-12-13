// Heights for a route that came without them, for the weather along it (/api/route-weather) and the alerts for
// planned hikes (/api/push/dispatch). Such a route is looked up point by point in the terrain model, one Open-Meteo
// call a point, so the lookup has a budget. Owner, 2026-12-13: "a daily budget for /api/route-weather height points
// PER ADDRESS (your number, e.g. 1,000), plus a global daily cap well below the Open-Meteo day. When the global cap
// is hit, return the route weather without heights (degrade), never an error."
// - An address gets ADDRESS_POINTS new points in 24 hours, counted in memory on this server copy like every limit
//   per address (lib/ratelimit.js). The alerts job has no address: only the day's cap counts for it.
// - Everyone together gets DAILY_WEATHER_POINTS new points a UTC day (OPEN_METEO_WEATHER_POINTS). The request
//   counter holds what the public service was asked under this kind, by every server copy; what our own server
//   answered is not in it, so this server copy counts what it let through itself as well (dailyBudget, everyAnswer).
// - A block of points that was looked up is answered from memory for a day, on this server copy, whoever asks:
//   the page sends the same route again for every other day, pace or start, and that must cost nothing and ask
//   nobody. Kept under the block's fingerprint with its heights; the points themselves are not kept.
// - Every lookup that goes out is charged. Whoever asks for a block while its lookup is under way shares that one
//   lookup; a lookup that gave nothing is forgotten at once, so trying the block again is charged like a new one.
// - An address pays in the same step in which it is checked, before anything is waited for, so its requests at the
//   same moment cannot pass together: one address uses up no more of the day's cap than its own budget. What the
//   day's cap then refuses it gets back, so while the cap is used up it keeps its budget.
// - Over either limit the lookup answers with no heights: [] and not null, because null makes fillHeights wait and
//   ask once more. The route then comes back like any route without heights: its distance, no walking time.
// Server only.
import { supabase } from '../supabase.js'
import { fetchElevations } from '../hike/sources.js'
import { createBudget, forgetExpired } from '../ratelimit.js'
import { dailyBudget, lineKey } from './height-store.js'

export const ADDRESS_POINTS = 1000
// A fifth of Open-Meteo's 10,000 calls a day. The listed routes may ask 3,000 and the saved routes 1,000
// (height-store.js, /api/route-heights), so all three together stay under two thirds of the day.
export const DAILY_WEATHER_POINTS = 2000
const DAY_MS = 24 * 60 * 60 * 1000

// ask(points) → heights or null; global(n) → may n more points be asked today; perAddress: spend and refund.
// Returns address => getElevations for fillHeights; no address (the alerts job): the day's cap alone.
export function budgetedElevations({ ask, global, perAddress, now = () => Date.now() }) {
  const paid = new Map() // a block's fingerprint → { until, answer: its heights, or the one lookup still under way }
  forgetExpired(t => { for (const [k, e] of paid) if (t >= e.until) paid.delete(k) })
  const forget = (key, entry) => { if (paid.get(key) === entry) paid.delete(key) }
  return (address = null) => async points => {
    const key = lineKey(points), n = points.length
    const held = paid.get(key)
    if (held && held.until > now()) return held.answer
    if (address != null && !perAddress.spend(address, n, now())) return []
    const entry = { until: now() + DAY_MS }
    entry.answer = Promise.resolve()
      .then(() => global(n))
      .then(ok => {
        if (ok) return ask(points)
        if (address != null) perAddress.refund(address, n)
        return []
      })
      // kept only with heights: a refusal, an empty answer or a failure leaves nothing that could be asked again for free
      .then(heights => { if (!Array.isArray(heights) || !heights.length) forget(key, entry); return heights }, () => { forget(key, entry); return null })
    paid.set(key, entry)
    return entry.answer
  }
}

export const weatherElevations = budgetedElevations({
  ask: points => fetchElevations(points, { kind: 'weather-heights' }),
  global: dailyBudget(supabase, { kind: 'weather-heights', limit: Number(process.env.OPEN_METEO_WEATHER_POINTS) || DAILY_WEATHER_POINTS, everyAnswer: true }),
  perAddress: createBudget({ max: ADDRESS_POINTS, windowMs: DAY_MS }),
})
