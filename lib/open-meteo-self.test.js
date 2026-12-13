// The switch to our own Open-Meteo server (lib/open-meteo.js, "our own server"): where a request goes
// with each setting, what our server's failures do, that the access token reaches our server only, and
// that with the public service switched off nothing is ever sent to it.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'

// the counter writes to the database: an address for its client, as in lib/test-route-fakes.js (the fake below answers it)
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
const { openMeteoFetch, selfUrl, isOpenMeteo, resetSelf, loadSelfSetting, failuresSince } = await import('./open-meteo.js')

const SELF = 'https://weather.example.net'
const FORECAST = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&hourly=temperature_2m&models=ecmwf_ifs025,gfs_seamless'
const KEYS = ['OPEN_METEO_SELF', 'OPEN_METEO_PUBLIC', 'OPEN_METEO_SELF_ID', 'OPEN_METEO_SELF_SECRET', 'OPEN_METEO_SELF_TIMEOUT_MS']

// Runs `fn` with the settings and a faked network. answer(url, init) gives each outside request its
// Response (or throws); the counter's database calls are answered here and collected in `counted`.
async function withNet(settings, answer, fn) {
  const before = Object.fromEntries(KEYS.map(k => [k, process.env[k]]))
  for (const k of KEYS) delete process.env[k]
  Object.assign(process.env, settings)
  const realFetch = globalThis.fetch
  const asked = [], counted = []
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input?.url ?? input)
    if (url.includes('/rest/v1/')) {
      // the switch's row: on, no list of models (the switch itself: lib/open-meteo-first.test.js)
      if (url.includes('/rest/v1/settings')) return new Response('[{"value":{"on":true,"models":[]}}]', { status: 200, headers: { 'content-type': 'application/json' } })
      if (url.includes('bump_open_meteo_calls')) counted.push(JSON.parse(init.body))
      return new Response('0', { status: 200, headers: { 'content-type': 'application/json' } })
    }
    asked.push({ url, host: new URL(url).host, headers: Object.fromEntries(new Headers(init.headers ?? {})), redirect: init.redirect })
    return answer(url, init)
  }
  resetSelf()
  await loadSelfSetting()
  try {
    await fn({ asked, counted })
    await new Promise(r => setTimeout(r, 5)) // the counter is fire and forget
  } finally {
    globalThis.fetch = realFetch
    for (const k of KEYS) { if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k] }
    resetSelf()
  }
  return { asked, counted }
}
// an answer with a value for both models of FORECAST: one without values counts as not answered
const ok = () => new Response('{"hourly":{"time":["2026-11-12T00:00"],"temperature_2m_ecmwf_ifs025":[1.5],"temperature_2m_gfs_seamless":[2.5]}}', { status: 200 })
const fromSelf = url => url.startsWith(SELF)
// a different place per request: the gate shares one in-flight request between callers of the same URL
let n = 0
const spot = () => FORECAST.replace('47.07', (40 + ++n * 0.01).toFixed(2))

test('isOpenMeteo: open-meteo.com and its subdomains, not a host that merely ends in those letters', () => {
  assert.equal(isOpenMeteo('https://open-meteo.com/en/docs'), true)
  assert.equal(isOpenMeteo('https://api.open-meteo.com/v1/forecast'), true)
  assert.equal(isOpenMeteo('https://evil-open-meteo.com/v1/forecast'), false)
  assert.equal(isOpenMeteo('https://open-meteo.com.example.org/v1/forecast'), false)
})

test('selfUrl: same path and question on our server; only https (or localhost), only the hosts our server replaces', () => {
  const env = { OPEN_METEO_SELF: `${SELF}/ignored/path/` }
  assert.equal(selfUrl(FORECAST, env), FORECAST.replace('https://api.open-meteo.com', SELF))
  assert.equal(selfUrl('https://api.open-meteo.com/v1/elevation?latitude=47&longitude=12', env), `${SELF}/v1/elevation?latitude=47&longitude=12`)
  assert.equal(selfUrl('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=47&longitude=12', env), `${SELF}/v1/air-quality?latitude=47&longitude=12`)
  // the place search and the archive are not on our server
  assert.equal(selfUrl('https://geocoding-api.open-meteo.com/v1/search?name=Wien', env), null)
  assert.equal(selfUrl('https://archive-api.open-meteo.com/v1/archive?latitude=47&longitude=12', env), null)
  assert.equal(selfUrl('https://api.met.no/weatherapi/x', env), null)
  assert.equal(selfUrl(FORECAST, {}), null, 'unset')
  assert.equal(selfUrl(FORECAST, { OPEN_METEO_SELF: 'http://weather.example.net' }), null, 'the token must not travel in the clear')
  assert.equal(selfUrl(FORECAST, { OPEN_METEO_SELF: 'http://localhost:8080' }), FORECAST.replace('https://api.open-meteo.com', 'http://localhost:8080'))
  assert.equal(selfUrl(FORECAST, { OPEN_METEO_SELF: 'not an address' }), null)
})

test('unset: the public service is asked as before, counted with its weight', async () => {
  const url = spot()
  const { asked, counted } = await withNet({}, ok, async () => { assert.equal((await openMeteoFetch(url, { kind: 'outlook' })).status, 200) })
  assert.deepEqual(asked.map(a => a.host), ['api.open-meteo.com'])
  assert.equal(counted.length, 1)
  assert.equal(counted[0].p_kind, 'outlook')
  assert.ok(counted[0].p_calls >= 1)
})

test('set: our server answers, with the token, without following a redirect; counted as self:<kind> with weight 0; the public service is not asked', async () => {
  const url = spot()
  const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_SELF_ID: 'id-123', OPEN_METEO_SELF_SECRET: 'secret-456' }, ok, async () => {
    assert.equal((await openMeteoFetch(url, { kind: 'summit', headers: { 'User-Agent': 'MetaBlend' } })).status, 200)
  })
  assert.equal(asked.length, 1)
  assert.equal(asked[0].url, url.replace('https://api.open-meteo.com', SELF))
  assert.equal(asked[0].headers['cf-access-client-id'], 'id-123')
  assert.equal(asked[0].headers['cf-access-client-secret'], 'secret-456')
  assert.equal(asked[0].headers['user-agent'], 'MetaBlend', "the caller's own headers stay")
  assert.equal(asked[0].redirect, 'error')
  assert.deepEqual(counted.map(c => [c.p_kind, c.p_calls]), [['self:summit', 0]])
})

test('our server fails (500, no answer, a redirect, 401): the same request goes to the public service, and the token does not go with it', async () => {
  // a failure is counted as the public service standing in (fallback:<kind>, capped an hour: lib/open-meteo-fallback.test.js);
  // a 400 or 404 is an answer of our server, and the public request keeps its kind
  for (const [fail, counted_as] of [
    [() => new Response('boom', { status: 500 }), 'fallback:forecast'],
    [() => { throw new TypeError('fetch failed') }, 'fallback:forecast'],
    [() => { throw new TypeError('redirect mode is set to error') }, 'fallback:forecast'],
    [() => new Response('who are you', { status: 401 }), 'fallback:forecast'],
    [() => new Response('{"error":true,"reason":"No data is available for this location"}', { status: 400 }), 'forecast'],
    [() => new Response('not here', { status: 404 }), 'forecast'],
  ]) {
    const url = spot()
    const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_SELF_ID: 'id-123', OPEN_METEO_SELF_SECRET: 'secret-456' },
      u => (fromSelf(u) ? fail() : ok()),
      async () => { assert.equal((await openMeteoFetch(url, { kind: 'forecast' })).status, 200) })
    assert.deepEqual(asked.map(a => a.host), ['weather.example.net', 'api.open-meteo.com'])
    assert.equal(asked[1].url, url)
    assert.equal(asked[1].headers['cf-access-client-id'], undefined)
    assert.equal(asked[1].headers['cf-access-client-secret'], undefined)
    assert.notEqual(asked[1].redirect, 'error')
    assert.deepEqual(counted.map(c => c.p_kind).sort(), [counted_as, 'self:forecast'])
  }
})

test('our server is slow: it gets its own short limit while the public service stands behind it, and the caller\'s full time when alone', async () => {
  const slow = (u, init) => (fromSelf(u)
    ? new Promise((resolve, reject) => {
      const t = setTimeout(() => resolve(ok()), 80)
      init.signal?.addEventListener('abort', () => { clearTimeout(t); reject(init.signal.reason) })
    })
    : ok())
  const behind = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_SELF_TIMEOUT_MS: '30' }, slow, async () => {
    assert.equal((await openMeteoFetch(spot(), { kind: 'forecast', timeoutMs: 5000 })).status, 200)
  })
  assert.deepEqual(behind.asked.map(a => a.host), ['weather.example.net', 'api.open-meteo.com'], 'given up after 30 ms, then the public service')
  const alone = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_SELF_TIMEOUT_MS: '30', OPEN_METEO_PUBLIC: 'off' }, slow, async () => {
    assert.equal((await openMeteoFetch(spot(), { kind: 'forecast', timeoutMs: 5000 })).status, 200)
  })
  assert.deepEqual(alone.asked.map(a => a.host), ['weather.example.net'], 'waited the 80 ms')
})

test('three failures in a row: our server is left out for a minute, then asked again; a 404 or 400 does not count', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-11-20T10:00:00Z') })
  let selfAnswer = () => new Response('boom', { status: 503 })
  await withNet({ OPEN_METEO_SELF: SELF }, u => (fromSelf(u) ? selfAnswer() : ok()), async ({ asked }) => {
    const hosts = async () => { asked.length = 0; await openMeteoFetch(spot(), { kind: 'forecast' }); return asked.map(a => a.host) }
    // answers that are not an outage, any number of them
    selfAnswer = () => new Response('not here', { status: 404 })
    for (let i = 0; i < 4; i++) assert.deepEqual(await hosts(), ['weather.example.net', 'api.open-meteo.com'])
    selfAnswer = () => new Response('boom', { status: 503 })
    for (let i = 0; i < 3; i++) assert.deepEqual(await hosts(), ['weather.example.net', 'api.open-meteo.com'])
    // paused: straight to the public service, our server is not asked
    assert.deepEqual(await hosts(), ['api.open-meteo.com'])
    t.mock.timers.tick(59_000)
    assert.deepEqual(await hosts(), ['api.open-meteo.com'])
    t.mock.timers.tick(2_000)
    selfAnswer = ok
    assert.deepEqual(await hosts(), ['weather.example.net'], 'asked again after the minute')
    // two failures, a good answer, two failures: never three in a row, so no pause
    selfAnswer = () => new Response('boom', { status: 503 })
    await hosts(); await hosts()
    selfAnswer = ok
    await hosts()
    selfAnswer = () => new Response('boom', { status: 503 })
    await hosts()
    assert.deepEqual(await hosts(), ['weather.example.net', 'api.open-meteo.com'])
  })
})

test('the public service switched off: it is never asked, whatever our server does', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-15T10:00:00Z') })
  const since = Date.now()
  let selfAnswer = () => new Response('boom', { status: 500 })
  const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_PUBLIC: 'off' }, u => (fromSelf(u) ? selfAnswer() : ok()), async () => {
    // our server's own failure comes back as it is
    assert.equal((await openMeteoFetch(spot(), { kind: 'outlook' })).status, 500)
    selfAnswer = () => { throw new TypeError('fetch failed') }
    await assert.rejects(openMeteoFetch(spot(), { kind: 'outlook' }), /fetch failed/)
    await assert.rejects(openMeteoFetch(spot(), { kind: 'outlook' }), /fetch failed/)
    // three in a row: paused, and a request is refused without being sent anywhere
    await assert.rejects(openMeteoFetch(spot(), { kind: 'outlook' }), { name: 'SelfPaused' })
    // what our server does not replace (place search, archive) is refused too
    await assert.rejects(openMeteoFetch('https://geocoding-api.open-meteo.com/v1/search?name=Wien', { kind: 'geocoding' }), { name: 'PublicOff' })
    await assert.rejects(openMeteoFetch('https://archive-api.open-meteo.com/v1/archive?latitude=47&longitude=12', { kind: 'climate' }), { name: 'PublicOff' })
    t.mock.timers.tick(61_000)
    selfAnswer = ok
    assert.equal((await openMeteoFetch(spot(), { kind: 'outlook' })).status, 200)
  })
  assert.ok(asked.length === 4 && asked.every(a => a.host === 'weather.example.net'), 'only our server was asked')
  // the pause the three failures started is counted once (owner, 2026-11-30)
  assert.deepEqual(counted.map(c => [c.p_kind, c.p_calls]), [...Array(3).fill(['self:outlook', 0]), ['self-pause:outlook', 0], ['self:outlook', 0]], 'four requests to our server and one pause, nothing counted against the public service')
  // a refused request is in the failure notes, so a thin blend's log says why
  assert.ok(failuresSince(since).some(f => f.reason === 'SelfPaused') && failuresSince(since).some(f => f.reason === 'PublicOff'))
})

test('the public service switched off and no server of our own set: nothing is sent at all', async () => {
  const { asked, counted } = await withNet({ OPEN_METEO_PUBLIC: 'off' }, ok, async () => {
    await assert.rejects(openMeteoFetch(spot(), { kind: 'forecast' }), { name: 'PublicOff' })
  })
  assert.equal(asked.length, 0)
  assert.equal(counted.length, 0)
})

test('set, but the place search and the archive still go to the public service while it is allowed, without the token', async () => {
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_SELF_ID: 'id-123', OPEN_METEO_SELF_SECRET: 'secret-456' }, ok, async () => {
    await openMeteoFetch('https://geocoding-api.open-meteo.com/v1/search?name=Graz', { kind: 'geocoding' })
    await openMeteoFetch('https://archive-api.open-meteo.com/v1/archive?latitude=47.1&longitude=15.4', { kind: 'climate' })
  })
  assert.deepEqual(asked.map(a => a.host), ['geocoding-api.open-meteo.com', 'archive-api.open-meteo.com'])
  assert.ok(asked.every(a => a.headers['cf-access-client-secret'] === undefined))
})

// 2 December 2026: for about ten minutes after each full hour the tunnel in front of our server dropped requests,
// and every one of them waited the full 4 seconds before the public service was asked; at one to seven requests a
// minute three failures in a row never came, so no pause started (18:01 to 18:10 UTC: 11 of 12 requests). Owner,
// 2026-12-02: "skip our server for 10 minutes after the first timeout per instance." At the 1.5 seconds a page
// waits, a time limit is mostly an ordinary slow answer, not a stall (3 December: 5 to 10 % of the forecast requests
// took longer, spread over eleven hours of the day), so one alone must not start the pause; a stalled tunnel gives
// them back to back. Owner, 2026-12-04: "after two page timeouts in a row", 1.5 s unchanged.
// our server as the test sets it: 'slow' runs into the 30 ms limit, 'boom' answers 503, 'ok' answers
const selfAs = mode => (u, init) => {
  if (!fromSelf(u) || mode.now === 'ok') return ok()
  if (mode.now === 'boom') return new Response('boom', { status: 503 })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(ok()), 80)
    init.signal?.addEventListener('abort', () => { clearTimeout(timer); reject(init.signal.reason) })
  })
}
const LIMIT_ENV = { OPEN_METEO_SELF: SELF, OPEN_METEO_SELF_TIMEOUT_MS: '30' }
const BOTH = ['weather.example.net', 'api.open-meteo.com']
const pauses = net => net.counted.filter(c => c.p_kind.startsWith('self-pause')).map(c => c.p_kind)
const asker = asked => async () => { asked.length = 0; await openMeteoFetch(spot(), { kind: 'forecast', timeoutMs: 5000 }); return asked.map(a => a.host) }

test('two requests in a row that run into the time limit: our server is left out for ten minutes, counted as one pause; one alone does not', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-04T10:00:00Z') })
  const mode = { now: 'slow' }
  const net = await withNet(LIMIT_ENV, selfAs(mode), async ({ asked }) => {
    const hosts = asker(asked)
    assert.deepEqual(await hosts(), BOTH, 'the first request that ran into the limit')
    assert.deepEqual(await hosts(), BOTH, 'one alone starts no pause: our server is asked again')
    mode.now = 'ok'
    assert.deepEqual(await hosts(), ['api.open-meteo.com'], 'left out after the second in a row')
    t.mock.timers.tick(9 * 60_000 + 58_000)
    assert.deepEqual(await hosts(), ['api.open-meteo.com'], 'still left out just before the ten minutes')
    t.mock.timers.tick(3_000)
    assert.deepEqual(await hosts(), ['weather.example.net'], 'asked again after ten minutes')
  })
  assert.deepEqual(pauses(net), ['self-pause:forecast'])
})

test('an answer between two requests that ran into the time limit: they were not in a row, no pause', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-04T10:00:00Z') })
  const mode = { now: 'slow' }
  const net = await withNet(LIMIT_ENV, selfAs(mode), async ({ asked }) => {
    const hosts = asker(asked)
    assert.deepEqual(await hosts(), BOTH, 'ran into the limit')
    mode.now = 'ok'
    assert.deepEqual(await hosts(), ['weather.example.net'], 'answered')
    mode.now = 'slow'
    assert.deepEqual(await hosts(), BOTH, 'ran into the limit again: the first of a new row')
    mode.now = 'ok'
    assert.deepEqual(await hosts(), ['weather.example.net'], 'not left out')
  })
  assert.deepEqual(pauses(net), [])
})

test('a request that ran into the time limit is one of three failures in a row: left out for a minute', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-04T10:00:00Z') })
  const mode = { now: 'slow' }
  const net = await withNet(LIMIT_ENV, selfAs(mode), async ({ asked }) => {
    const hosts = asker(asked)
    assert.deepEqual(await hosts(), BOTH, 'ran into the limit')
    mode.now = 'boom'
    assert.deepEqual(await hosts(), BOTH, 'a 503, the second failure')
    assert.deepEqual(await hosts(), BOTH, 'a 503, the third failure')
    mode.now = 'ok'
    assert.deepEqual(await hosts(), ['api.open-meteo.com'], 'left out after three failures in a row')
    t.mock.timers.tick(61_000)
    assert.deepEqual(await hosts(), ['weather.example.net'], 'asked again after the minute, not after ten')
  })
  assert.deepEqual(pauses(net), ['self-pause:forecast'])
})

// A background job's requests are not judged at all (owner, 2026-12-05: "the change so a background job can never
// pause our server"). On 5 December the hourly station comparison (kind shadow) asked our server for pressure
// levels, which it reads from S3 inside the request; two of them ran into the limit in a row at 19:17 UTC and every
// visitor was sent to the public service for ten minutes. A job's time limits and failures start no pause, and
// its answers do not start a visitor's row again: only a request a visitor waits for says whether our server
// is to be left out.
// The job's own wait is 30 ms here: its limit for our server is its own budget and no longer follows the visitors'
// setting (BACKGROUND_SELF_MS), so only a short wait of its own makes the slow answer a time limit.
const job = asked => async () => { asked.length = 0; await openMeteoFetch(spot(), { kind: 'shadow', timeoutMs: 30 }); return asked.map(a => a.host) }

test('a background job\'s requests that run into the time limit start no pause, however many in a row', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-05T19:17:00Z') })
  const mode = { now: 'slow' }
  const net = await withNet(LIMIT_ENV, selfAs(mode), async ({ asked }) => {
    const shadow = job(asked), page = asker(asked)
    for (let i = 1; i <= 5; i++) assert.deepEqual(await shadow(), BOTH, `the job's request ${i} ran into the limit and went on to the public service; our server is asked again`)
    mode.now = 'ok'
    assert.deepEqual(await page(), ['weather.example.net'], 'a visitor\'s page is answered by our server')
  })
  assert.deepEqual(pauses(net), [])
})

test('a background job\'s failures do not count towards the three in a row either', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-05T19:17:00Z') })
  const mode = { now: 'boom' }
  const net = await withNet(LIMIT_ENV, selfAs(mode), async ({ asked }) => {
    const shadow = job(asked), page = asker(asked)
    for (let i = 1; i <= 4; i++) assert.deepEqual(await shadow(), BOTH, `the job's request ${i} got a 503 and went on to the public service`)
    mode.now = 'ok'
    assert.deepEqual(await page(), ['weather.example.net'], 'not left out for a minute')
  })
  assert.deepEqual(pauses(net), [])
})

test('a background job\'s answer does not start a visitor\'s row again: two page time limits around it are two in a row', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-05T19:17:00Z') })
  const mode = { now: 'slow' }
  const net = await withNet(LIMIT_ENV, selfAs(mode), async ({ asked }) => {
    const shadow = job(asked), page = asker(asked)
    assert.deepEqual(await page(), BOTH, 'a page ran into the limit')
    mode.now = 'ok'
    assert.deepEqual(await shadow(), ['weather.example.net'], 'the job was answered in between')
    mode.now = 'slow'
    assert.deepEqual(await page(), BOTH, 'the next page ran into the limit: the second in a row for visitors')
    mode.now = 'ok'
    assert.deepEqual(await page(), ['api.open-meteo.com'], 'left out, as if the job had not asked')
  })
  assert.deepEqual(pauses(net), ['self-pause:forecast'])
})
