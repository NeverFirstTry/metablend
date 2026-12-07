// The plain parts of the launch-day load test (load/launch.js), without anything of k6, so they run in the
// project's own tests (load/plan.test.js). Written in old-fashioned JavaScript on purpose (no URL class, no
// optional chaining): k6 runs this file in its own engine, and the script could not be tried with k6 here.

// `users` visits in `minutes`: a fifth of the time up to the peak, three fifths at it, a fifth down. Rates per
// minute, because k6 takes whole numbers only. The two ramps together bring as much as one ramp's time at the peak.
export function stages(users, minutes) {
  const total = Math.round(minutes * 60), ramp = Math.round(total / 5), hold = total - 2 * ramp
  const peakPerMinute = Math.max(1, Math.round(users * 60 / (hold + ramp)))
  return { peakPerMinute: peakPerMinute, stages: [{ duration: ramp + 's', target: peakPerMinute }, { duration: hold + 's', target: peakPerMinute }, { duration: ramp + 's', target: 0 }] }
}

// What one visitor's browser asks, as the pages build it (app/HomePage.jsx cityKey, NowcastCard, lib/hike/params.js)
export function visit(base, city) {
  const key = encodeURIComponent(city.name.trim().toLowerCase())
  const r3 = function (n) { return Math.round(n * 1e3) / 1e3 }
  return {
    page: base + '/',
    search: base + '/api/places/search?q=' + encodeURIComponent(city.name.slice(0, 4)) + '&lang=en',
    forecast: base + '/api/forecast?city=' + key + '&lang=en',
    outlook: base + '/api/outlook?city=' + key + '&lang=en',
    nowcast: function (lat, lon) { return base + '/api/nowcast?lat=' + lat + '&lon=' + lon },
    summit: function (p) { return base + '/api/hike?lat=' + r3(p.lat) + '&lon=' + r3(p.lon) + '&elev=' + Math.round(p.elev) + '&name=' + encodeURIComponent(p.name) },
  }
}

// the host of an address that starts with http:// or https://, lower case; null for anything else
export function hostOf(base) {
  const m = /^https?:\/\/([^/:?#]+)/i.exec(String(base || ''))
  return m ? m[1].toLowerCase() : null
}

// Why the test must not start, or null. `health` is the answer of /api/health/meteo on the target.
export function preflight(base, status, health, opts) {
  const force = !!(opts && opts.force), host = hostOf(base)
  if (!host) return 'BASE is missing or no address: give the preview deployment as https://…'
  if (host === 'metablend.app' || /\.metablend\.app$/.test(host)) return 'This is the public site. The load test only runs against a preview deployment.'
  if (status === 401 || status === 403) return 'The preview\'s protection refused the request: BYPASS is missing or wrong (Vercel, Deployment Protection, Protection Bypass for Automation).'
  if (!health || typeof health !== 'object') return 'No health answer from ' + host + '/api/health/meteo (status ' + status + ').'
  if (!health.loadTest || health.loadTest.guard !== true) return 'This deployment does not run the load test guard. Set LOAD_TEST_GUARD=on for the preview and redeploy.'
  if (health.loadTest.publicOff !== true) return 'The public Open-Meteo service is not switched off there. Set OPEN_METEO_PUBLIC=off for the preview and redeploy.'
  if (health.set !== true || health.answering !== true) return 'Our own Open-Meteo server is not set or not answering on this deployment (OPEN_METEO_SELF and its two token values for Preview).'
  if (health.ok !== true && !force) return 'Our own Open-Meteo server reports "' + (health.state || 'a fault') + '". Fix that first, or run with FORCE=1.'
  return null
}

// What an answer means for the launch. The platform's own protection marks what it stopped.
export function outcome(status, headers) {
  const mitigated = Object.keys(headers || {}).some(function (h) { return h.toLowerCase() === 'x-vercel-mitigated' })
  if (mitigated || status === 403) return 'blocked'
  if (status === 200) return 'ok'
  if (status === 404) return 'not-found'
  if (status === 429) return 'limited'
  if (status === 401) return 'protected'
  if (status === 0) return 'no-answer'
  return 'failed'
}

// what the guard refused during the run, by host: the counts after minus the counts before
export function refusedDuring(before, after) {
  const out = {}
  Object.keys(after || {}).forEach(function (host) { const n = after[host] - ((before || {})[host] || 0); if (n > 0) out[host] = n })
  return out
}
