// The load test's guard (load/README.md; owner, 2026-12-07: "the test must hit our server path or mocks, never
// the public service in bulk"). With LOAD_TEST_GUARD=on this server sends a request only to its own database, to
// our own Open-Meteo server and to itself. Every other request is refused before it leaves: the public weather
// services, the providers with keys and their quotas, the alert webhook, the public site. A refused source then
// fails like any source that is down. Never on the production deployment, whatever is set there.
// Installed once when the server starts (instrumentation.js); not set, nothing is wrapped.

export const guardOn = (env = process.env) => env.LOAD_TEST_GUARD === 'on' && env.VERCEL_ENV !== 'production'

const hostOf = value => { try { return new URL(value).hostname } catch { return null } }

// the database, our own Open-Meteo server, this deployment's own addresses, this machine
export function allowedHosts(env = process.env) {
  return new Set([hostOf(env.NEXT_PUBLIC_SUPABASE_URL), hostOf(env.OPEN_METEO_SELF), env.VERCEL_URL, env.VERCEL_BRANCH_URL, 'localhost', '127.0.0.1', '[::1]'].filter(Boolean))
}

const MARK = '__outsideGuard'

export function installOutsideGuard(env = process.env, target = globalThis) {
  if (!guardOn(env) || target[MARK]) return false
  const allowed = allowedHosts(env), refused = new Map(), real = target.fetch
  function guarded(input, init) {
    let url = null
    try { url = new URL(typeof input === 'string' ? input : input?.url ?? String(input)) } catch { /* not an address: refused below */ }
    if (url && url.protocol !== 'http:' && url.protocol !== 'https:') return real.call(this, input, init)
    if (url && allowed.has(url.hostname)) return real.call(this, input, init)
    const host = url?.hostname ?? 'unreadable'
    refused.set(host, (refused.get(host) ?? 0) + 1)
    return Promise.reject(Object.assign(new TypeError(`fetch refused by the load test guard: ${host}`), { name: 'OutsideRefused' }))
  }
  // Next marks the fetch it has patched; the marks stay readable, so it does not patch a second time on top
  target.fetch = Object.assign(guarded, real)
  target[MARK] = { refused }
  return true
}

// for /api/health/meteo: is the guard on, and what did it refuse since this server started (hosts and counts only)
export function outsideGuardState(target = globalThis) {
  const g = target[MARK]
  return { on: !!g, refused: g ? Object.fromEntries(g.refused) : {} }
}
