// In-memory, per-instance request throttle — best-effort (resets on cold
// start). CDN cache hits never reach a function, so it only ever counts the
// expensive cache misses.
import { outsideGuardState } from './outside-guard.js'

// Whatever counts by visitor address forgets an address once its count is over: every such list is
// swept once a minute while this copy of the server runs, whichever address of the site is asked.
// (Before 2026-11-14 an expired entry stayed until its own list passed 1,000 entries or the copy was
// recycled.) The privacy notice says an address is counted "jeweils höchstens einen Tag lang".
const sweeps = new Set()
let timer
export const sweepAll = (now = Date.now()) => { for (const sweep of sweeps) sweep(now) }
// sweep(now): drops what has expired from one list
export function forgetExpired(sweep) {
  sweeps.add(sweep)
  timer ??= setInterval(() => sweepAll(), 60_000)
  timer.unref?.() // never keeps a process alive
}

// loadTest: true marks a limit that a load test's visitors meet (the read routes of load/launch.js). It stands
// aside only on a server where the guard that keeps every outside service away is really installed
// (lib/outside-guard.js), which never happens on the production deployment. Every other limit stays, the ones
// in front of writes included.
export function createRateLimiter({ max, windowMs, loadTest = false }) {
  const hits = new Map()
  forgetExpired(now => { for (const [k, v] of hits) if (now > v.resetAt) hits.delete(k) })
  return {
    limited(key, now = Date.now()) {
      if (loadTest && outsideGuardState().on) return false
      const e = hits.get(key)
      if (!e || now > e.resetAt) {
        hits.set(key, { count: 1, resetAt: now + windowMs })
        return false
      }
      e.count += 1
      return e.count > max
    },
    get size() { return hits.size }, // how many keys it holds (the tests)
  }
}

// The same for what is spent an amount at a time (a route's points looked up, lib/route/weather-heights.js): a key
// may spend `max` in its window, which starts with its first spend. What does not fit is refused and not counted.
export function createBudget({ max, windowMs }) {
  const spent = new Map()
  forgetExpired(now => { for (const [k, v] of spent) if (now > v.resetAt) spent.delete(k) })
  return {
    spend(key, n, now = Date.now()) {
      let e = spent.get(key)
      if (!e || now > e.resetAt) spent.set(key, e = { used: 0, resetAt: now + windowMs })
      if (e.used + n > max) return false
      e.used += n
      return true
    },
    // gives back what was spent for nothing (the caller was refused further on)
    refund(key, n) {
      const e = spent.get(key)
      if (e) e.used = Math.max(0, e.used - n)
    },
    get size() { return spent.size },
  }
}
