// One place's answer from MET Norway's locationforecast, asked the way its terms of service ask ("Caching headers"):
// "Never repeat requests until the time indicated in the Expires response header." and "Use the If-Modified-Since
// request header to avoid repeatedly downloading the same data." Until an answer's Expires the kept answer is
// returned without a request; after it the request carries If-Modified-Since with the Last-Modified received, and a
// 304 keeps the answer for the new Expires. The forecast (lib/weather.js) and the 7-day outlook
// (lib/outlook/national.js) both ask through here, so one request serves both. Never throws: null when the service
// fails, and no answer is handed out past its Expires.
// shortcut: kept in this server instance's memory, KEEP places, so two instances can each ask once inside one
// Expires window; upgrade to a store all instances share if MET Norway objects or the instances multiply.
const UA = { 'User-Agent': 'MetaBlend/1.0 github.com/NeverFirstTry/metablend' }
export const KEEP = 60 // an answer is about 90 KB of JSON
const kept = new Map() // address -> { json, expires (ms, 0 when the answer named none), lastModified }

export const forgetMetNorway = () => kept.clear() // tests

export async function metNorway(lat, lon, { fetch: get = fetch, now = Date.now, ms = 10000 } = {}) {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${+lat.toFixed(4)}&lon=${+lon.toFixed(4)}`
  const had = kept.get(url)
  if (had && now() < had.expires) return had.json
  try {
    const res = await get(url, { headers: had?.lastModified ? { ...UA, 'If-Modified-Since': had.lastModified } : UA, signal: AbortSignal.timeout(ms) })
    const expires = Date.parse(res.headers.get('expires') ?? '') || 0
    if (res.status === 304 && had) { had.expires = expires; return had.json }
    if (!res.ok) return null
    const json = await res.json()
    kept.delete(url) // a place asked again moves to the end: the oldest entry is the one that goes
    kept.set(url, { json, expires, lastModified: res.headers.get('last-modified') })
    if (kept.size > KEEP) kept.delete(kept.keys().next().value)
    return json
  } catch {
    return null
  }
}
