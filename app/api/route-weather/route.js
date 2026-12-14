import { withErrorLog, logError } from '@/lib/log'
import { clientIp } from '@/lib/auth'
import { createRateLimiter } from '@/lib/ratelimit'
import { getRegion } from '@/lib/weather'
import { loadOutlookWeights } from '@/lib/outlook/weights'
import { getJson, lastUpstreamFailure } from '@/lib/outlook/http'
import { parseRouteBody } from '@/lib/route/validate'
import { routeWeather } from '@/lib/route/weather'
import { weatherElevations } from '@/lib/route/weather-heights'
import { noStore } from '@/lib/no-store'

// Weather along a route, walking times and the suggested start.
// POST /api/route-weather { points: [[lat, lon, ele|null]…], date, pace?, start?, roundTrip? }
// A route sent without heights gets them from the terrain model within a day's budget per address and a day's cap
// for everyone (lib/route/weather-heights.js); past either it comes back without heights, never as an error.

const limiter = createRateLimiter({ max: 20, windowMs: 60 * 1000 })

export const POST = withErrorLog('route-weather', async (request) => {
  const ip = clientIp(request)
  if (limiter.limited(ip)) return noStore({ error: 'Too many requests — please slow down.' }, 429)
  const q = parseRouteBody(await request.json().catch(() => null), new Date().toISOString().slice(0, 10))
  if (!q.ok) return noStore({ error: q.error }, 400)
  const p0 = q.value.points[0]
  const weights = await loadOutlookWeights(getRegion(p0.lat, p0.lon))
  const r = await routeWeather(q.value, { getJson, getElevations: weatherElevations(ip), weights })
  if (!r) {
    await logError('route.upstream', new Error('route weather unavailable'), { upstream: lastUpstreamFailure() })
    return noStore({ error: 'Weather along the route is unavailable right now' }, 502)
  }
  return noStore(r, 200)
})
