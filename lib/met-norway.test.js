// MET Norway's terms of service, "Caching headers": "Never repeat requests until the time indicated in the Expires
// response header." and "Use the If-Modified-Since request header to avoid repeatedly downloading the same data."
// The code followed neither (legal audit, 2026-12-12): the forecast and the 7-day outlook each asked for a place with
// a plain request at every rebuild, every 15 minutes and after 2 minutes when a source had failed, while an answer
// is valid for about half an hour (read from the service on 2026-12-12: Last-Modified 16:01:40, Expires 16:33:03).
// lib/met-norway.js now keeps a place's answer until its Expires, asks with If-Modified-Since after it, and serves
// the forecast and the outlook from the one request. Kept per server instance (its own comment says so).
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { metNorway, forgetMetNorway, KEEP } from './met-norway.js'

const T0 = Date.parse('2026-12-12T16:18:33Z')
const http = ms => new Date(ms).toUTCString()
// the service: one answer per place, valid until `expires`, changed at `modified`
function service({ modified = T0 - 17 * 60e3, expires = T0 + 14.5 * 60e3, body = { properties: { timeseries: [{ n: 1 }] } } } = {}) {
  const s = { modified, expires, body, asked: [], down: false }
  s.fetch = async (url, init = {}) => {
    s.asked.push({ url: String(url), headers: init.headers ?? {} })
    if (s.down) return new Response('busy', { status: 503 })
    const headers = { 'content-type': 'application/json', expires: http(s.expires), 'last-modified': http(s.modified) }
    if (init.headers?.['If-Modified-Since'] === http(s.modified)) return new Response(null, { status: 304, headers })
    return new Response(JSON.stringify(s.body), { headers })
  }
  return s
}
const ask = (s, now, lat = 48.2082, lon = 16.3738) => metNorway(lat, lon, { fetch: s.fetch, now: () => now })

test('the first request for a place names us, carries no If-Modified-Since, and returns the answer', async () => {
  forgetMetNorway()
  const s = service()
  assert.deepEqual(await ask(s, T0), s.body)
  assert.equal(s.asked.length, 1)
  assert.equal(s.asked[0].url, 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=48.2082&lon=16.3738')
  assert.match(s.asked[0].headers['User-Agent'], /^MetaBlend\/1\.0 /)
  assert.equal('If-Modified-Since' in s.asked[0].headers, false)
})

test('until the answer\'s Expires the place is not asked again: the kept answer comes back', async () => {
  forgetMetNorway()
  const s = service()
  await ask(s, T0)
  for (const later of [2, 10, 14]) assert.deepEqual(await ask(s, T0 + later * 60e3), s.body, `${later} minutes on`)
  assert.equal(s.asked.length, 1, 'one request in the whole Expires window')
})

test('after Expires the request carries If-Modified-Since with the Last-Modified it was given; a 304 keeps the answer for the new Expires', async () => {
  forgetMetNorway()
  const s = service()
  await ask(s, T0)
  s.expires = T0 + 45 * 60e3 // the service says: unchanged, valid for another half hour
  assert.deepEqual(await ask(s, T0 + 15 * 60e3), s.body)
  assert.equal(s.asked.length, 2)
  assert.equal(s.asked[1].headers['If-Modified-Since'], http(s.modified), 'identical to the Last-Modified received')
  assert.deepEqual(await ask(s, T0 + 30 * 60e3), s.body)
  assert.equal(s.asked.length, 2, 'the 304\'s Expires is honoured too')
})

test('after Expires a changed answer replaces the kept one, with its own Last-Modified for the next time', async () => {
  forgetMetNorway()
  const s = service()
  await ask(s, T0)
  Object.assign(s, { modified: T0 + 14 * 60e3, expires: T0 + 45 * 60e3, body: { properties: { timeseries: [{ n: 2 }] } } })
  assert.deepEqual(await ask(s, T0 + 15 * 60e3), s.body)
  s.expires = T0 + 75 * 60e3
  await ask(s, T0 + 46 * 60e3)
  assert.equal(s.asked[2].headers['If-Modified-Since'], http(T0 + 14 * 60e3))
})

test('a failed request gives null, never an answer past its Expires, and the next call asks again', async () => {
  forgetMetNorway()
  const s = service()
  await ask(s, T0)
  s.down = true
  assert.equal(await ask(s, T0 + 15 * 60e3), null)
  s.down = false
  assert.deepEqual(await ask(s, T0 + 16 * 60e3), s.body)
  assert.equal(s.asked.length, 3)
  forgetMetNorway()
  const broken = { fetch: async () => { throw new Error('no network') } }
  assert.equal(await ask(broken, T0), null)
})

test('an answer without an Expires header is not kept past its request', async () => {
  forgetMetNorway()
  const s = { asked: 0 }
  s.fetch = async () => { s.asked++; return new Response('{"properties":{}}', { headers: { 'content-type': 'application/json' } }) }
  await ask(s, T0); await ask(s, T0 + 1000)
  assert.equal(s.asked, 2)
})

test('each place has its own answer, and at most KEEP places are kept', async () => {
  forgetMetNorway()
  const s = service()
  await ask(s, T0, 48.2082, 16.3738)
  await ask(s, T0, 46.8289, 12.769)
  assert.equal(s.asked.length, 2)
  assert.match(s.asked[1].url, /lat=46\.8289&lon=12\.769$/)
  for (let i = 0; i < KEEP; i++) await ask(s, T0, 10 + i * 0.01, 20)
  const before = s.asked.length
  await ask(s, T0 + 1000, 48.2082, 16.3738) // the first place has given way to newer ones
  assert.equal(s.asked.length, before + 1)
  await ask(s, T0 + 2000, 10 + (KEEP - 1) * 0.01, 20) // the newest is still kept
  assert.equal(s.asked.length, before + 1)
})

test('the forecast and the outlook ask through it, so one request serves both inside an Expires window', async () => {
  forgetMetNorway()
  const s = service({ body: { properties: { timeseries: [{ time: '2026-12-12T16:00:00Z', data: { instant: { details: { air_temperature: 3.2, wind_speed: 2 } }, next_1_hours: { summary: { symbol_code: 'cloudy' }, details: { precipitation_amount: 0 } } } }] } } })
  const real = globalThis.fetch, clock = Date.now
  globalThis.fetch = s.fetch; Date.now = () => T0
  try {
    const { fetchMETNorway } = await import('./weather.js')
    const { fetchMetNorwayRaw } = await import('./outlook/national.js')
    const forecast = await fetchMETNorway(48.2082, 16.3738)
    assert.equal(forecast.apiId, 'met-norway')
    assert.equal(forecast.temp, 3.2)
    const raw = await fetchMetNorwayRaw(48.2082, 16.3738)
    assert.deepEqual(raw, s.body)
    assert.equal(s.asked.length, 1)
  } finally { globalThis.fetch = real; Date.now = clock }
})
