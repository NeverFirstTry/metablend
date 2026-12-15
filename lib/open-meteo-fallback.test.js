// Two rules for requests to our own Open-Meteo server and for the public service standing in for it
// (lib/open-meteo.js). Owner, 2026-12-13, after the load test's stage at 100 visits a minute: "A: own-server gate,
// 8 slots per copy; public keeps 4; 10 s wait stays. B: the 150-an-hour public fallback cap, behind an env switch
// that is ON by default, so I can turn it off with a redeploy of the same build ... Include many-at-once tests."
// A. Requests to our own server have a gate of their own: eight under way at once per server copy. The public
//    service keeps its four, and neither waits for the other.
// B. When a request goes to the public service in place of our own server (our server failed, gave nothing, or is
//    left out for a while), it counts against 150 weighted calls an hour, all server copies together. Past that it
//    is not sent and fails as "FallbackCap". OPEN_METEO_FALLBACK_CAP=off switches the cap off, a number changes it.
//    Owner, 2026-12-13, on the cap's first reading: "build gaps 1, 3, 5 and the two small things as one commit":
//    a copy reads the counter again after every tenth of the cap it let through, any answer of our server that is
//    not ok (but a 400 or a 404) is capped, the counter's reading gives up after a second, 0 means none, and a
//    reading never lowers what a copy already knows.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
const { openMeteoFetch, resetSelf, loadSelfSetting, FALLBACK_AN_HOUR } = await import('./open-meteo.js')

const SELF = 'https://weather.example.net'
const FORECAST = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&hourly=temperature_2m&models=ecmwf_ifs025,gfs_seamless'
const KEYS = ['OPEN_METEO_SELF', 'OPEN_METEO_PUBLIC', 'OPEN_METEO_SELF_ID', 'OPEN_METEO_SELF_SECRET', 'OPEN_METEO_SELF_TIMEOUT_MS', 'OPEN_METEO_FALLBACK_CAP']
// what the request counter holds for this hour under the fallback kinds, as other server copies wrote it
let hourRows = []
// the counter's reading answered another way: (init) => Response or a promise of one
let hourAnswer = null
// a number makes the faked counter a real one: what any copy counts under a fallback kind is added, and a reading gets the sum
let shared = null

// Runs `fn` with the settings and a faked network: answer(url) gives each outside request its Response (or throws,
// or a promise that stays open); the counter's database calls are answered here and collected in `counted`.
async function withNet(settings, answer, fn) {
  const before = Object.fromEntries(KEYS.map(k => [k, process.env[k]]))
  for (const k of KEYS) delete process.env[k]
  Object.assign(process.env, settings)
  const realFetch = globalThis.fetch
  const asked = [], counted = []
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input?.url ?? input)
    if (url.includes('/rest/v1/')) {
      if (url.includes('/rest/v1/settings')) return new Response('[{"value":{"on":true,"models":[]}}]', { status: 200, headers: { 'content-type': 'application/json' } })
      if (url.includes('bump_open_meteo_calls')) {
        const row = JSON.parse(init.body)
        counted.push(row)
        if (shared !== null && row.p_kind.startsWith('fallback:')) shared += row.p_calls
      }
      if (url.includes('/rest/v1/open_meteo_calls')) {
        if (hourAnswer) return hourAnswer(init)
        return new Response(JSON.stringify(shared === null ? hourRows : [{ calls: shared }]), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response('0', { status: 200, headers: { 'content-type': 'application/json' } })
    }
    asked.push({ url, host: new URL(url).host })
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
    hourRows = []
    hourAnswer = null
    shared = null
  }
  return { asked, counted }
}
const ok = () => new Response('{"hourly":{"time":["2026-11-12T00:00"],"temperature_2m_ecmwf_ifs025":[1.5],"temperature_2m_gfs_seamless":[2.5]}}', { status: 200 })
const fromSelf = url => url.startsWith(SELF)
// a different place per request: the gate shares one in-flight request between callers of the same URL
let n = 0
const spot = () => FORECAST.replace('47.07', (40 + ++n * 0.001).toFixed(3))
const toPublic = asked => asked.filter(a => a.host === 'api.open-meteo.com').length
const outcome = p => p.then(r => r.status, e => e.name)

// ── A. a gate of its own for our server ───────────────────────────────────────────────────────
test('eight requests to our own server are under way at once, the ninth waits; the public service has its own four, and neither waits for the other', async () => {
  let open = 0, mostSelf = 0, openPublic = 0, mostPublic = 0
  const release = []
  const held = url => new Promise(resolve => {
    if (fromSelf(url)) mostSelf = Math.max(mostSelf, ++open); else mostPublic = Math.max(mostPublic, ++openPublic)
    release.push(() => { if (fromSelf(url)) open--; else openPublic--; resolve(ok()) })
  })
  await withNet({ OPEN_METEO_SELF: SELF }, held, async () => {
    const ours = Array.from({ length: 12 }, () => openMeteoFetch(spot(), { kind: 'forecast' }))
    // the place search is not on our server: it goes to the public service
    const theirs = Array.from({ length: 7 }, (_, i) => openMeteoFetch(`https://geocoding-api.open-meteo.com/v1/search?name=ort${i}`, { kind: 'geocoding' }))
    const all = Promise.allSettled([...ours, ...theirs])
    try {
      await new Promise(r => setTimeout(r, 20))
      assert.deepEqual([open, openPublic], [8, 4], 'eight of ours and four of theirs are under way, the rest wait their turn')
    } finally {
      // everything is let through whatever the check said: a request left waiting would outlive this test
      const drain = setInterval(() => { while (release.length) release.shift()() }, 1)
      await all
      clearInterval(drain)
    }
    assert.deepEqual((await all).map(r => r.value?.status), Array(19).fill(200))
  })
  assert.deepEqual([mostSelf, mostPublic], [8, 4], 'never more than eight and four at once')
})

// ── B. the public service in place of our own server ──────────────────────────────────────────
test('the number: 150 weighted calls an hour', () => { assert.equal(FALLBACK_AN_HOUR, 150) })

test('our server fails: 150 requests an hour go to the public service in its place, the next is not sent; counted under fallback:<kind>', async () => {
  const outcomes = []
  const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    for (let i = 0; i < 155; i++) outcomes.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })))
  })
  assert.deepEqual([outcomes.filter(o => o === 200).length, outcomes.filter(o => o === 'FallbackCap').length], [150, 5])
  assert.deepEqual(outcomes.slice(150), Array(5).fill('FallbackCap'), 'the first 150 are answered, the rest refused')
  assert.equal(toPublic(asked), 150, 'a refused request is not sent')
  const kinds = counted.filter(c => !c.p_kind.startsWith('self')).map(c => c.p_kind)
  assert.deepEqual([...new Set(kinds)], ['fallback:forecast'])
  assert.equal(counted.filter(c => c.p_kind === 'fallback:forecast').reduce((s, c) => s + c.p_calls, 0), 150, 'weighted as every public call is')
})

test('many at once: 400 requests in the same moment, with our server failing and then left out, send 150 and no more', async () => {
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    const all = await Promise.all(Array.from({ length: 400 }, () => outcome(openMeteoFetch(spot(), { kind: 'forecast' }))))
    assert.deepEqual([all.filter(o => o === 200).length, all.filter(o => o === 'FallbackCap').length], [150, 250])
  })
  assert.equal(toPublic(asked), 150)
})

test('a request that was sent counts whether or not the public service answers: failing answers buy no further tries', async () => {
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF }, u => new Response(fromSelf(u) ? 'boom' : '{"error":true,"reason":"busy"}', { status: fromSelf(u) ? 500 : 503 }), async () => {
    const all = await Promise.all(Array.from({ length: 200 }, () => outcome(openMeteoFetch(spot(), { kind: 'outlook' }))))
    assert.deepEqual([all.filter(o => o === 503).length, all.filter(o => o === 'FallbackCap').length], [150, 50])
  })
  assert.equal(toPublic(asked), 150)
})

test('all server copies together: what the counter holds for this hour counts, and a heavier request counts by its weight', async () => {
  hourRows = [{ calls: 100 }, { calls: 40.5 }]
  const heavy = () => spot().replace('hourly=temperature_2m', 'hourly=' + Array.from({ length: 20 }, (_, i) => `v${i}`).join(',')) // 20 values of 2 models: 4 calls
  const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    const all = []
    for (let i = 0; i < 4; i++) all.push(await outcome(openMeteoFetch(heavy(), { kind: 'summit' })))
    assert.deepEqual(all, [200, 200, 'FallbackCap', 'FallbackCap'], '140.5 are used; two requests of 4 calls fit, a third would pass 150')
    assert.equal(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })), 200, 'a request of one call still fits')
  })
  assert.equal(toPublic(asked), 3)
  assert.deepEqual(counted.filter(c => c.p_kind.startsWith('fallback')).map(c => [c.p_kind, c.p_calls]), [['fallback:summit', 4], ['fallback:summit', 4], ['fallback:forecast', 1]])
})

test('a new hour starts at nothing', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-14T10:58:00Z') })
  await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '3' }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    const first = []
    for (let i = 0; i < 5; i++) first.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })))
    assert.deepEqual(first, [200, 200, 200, 'FallbackCap', 'FallbackCap'])
    t.mock.timers.setTime(Date.parse('2026-12-14T11:00:30Z'))
    assert.equal(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })), 200)
  })
})

test('the switch: OPEN_METEO_FALLBACK_CAP=off takes the cap away, a number sets another one; the default is on', async () => {
  const run = async settings => {
    const { asked } = await withNet({ OPEN_METEO_SELF: SELF, ...settings }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
      await Promise.all(Array.from({ length: 200 }, () => outcome(openMeteoFetch(spot(), { kind: 'forecast' }))))
    })
    return toPublic(asked)
  }
  assert.equal(await run({}), 150)
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: 'off' }), 200)
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: '20' }), 20)
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: 'nonsense' }), 150, 'anything else is the default')
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: '0' }), 0, 'zero is a number: nothing goes to the public service in place of our server')
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: '-5' }), 150, 'a number below zero is no cap anyone meant')
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: '' }), 150, 'an empty variable is an unset one')
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: ' ' }), 150, 'and so is one that holds only a space')
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: ' off ' }), 200, 'spaces around the value do not count: typed by hand, in a hurry')
  assert.equal(await run({ OPEN_METEO_FALLBACK_CAP: '20 ' }), 20)
})

test('what the cap does not touch: an answer our server gave, a place search, a 404 of our server, and the height lookups with their own budgets', async () => {
  // our server answers: nothing goes to the public service at all
  let net = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, ok, async () => {
    for (let i = 0; i < 6; i++) assert.equal(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })), 200)
  })
  assert.equal(toPublic(net.asked), 0)
  // the place search is the public service's own work, not a stand-in
  net = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, ok, async () => {
    for (let i = 0; i < 6; i++) assert.equal(await outcome(openMeteoFetch(`https://geocoding-api.open-meteo.com/v1/search?name=stadt${i}`, { kind: 'geocoding' })), 200)
  })
  assert.deepEqual([...new Set(net.counted.map(c => c.p_kind))], ['geocoding'])
  // a 404 or 400 of our server is an answer (a path or a place it does not serve), not a failure: as before
  net = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, u => (fromSelf(u) ? new Response('not here', { status: 404 }) : ok()), async () => {
    for (let i = 0; i < 6; i++) assert.equal(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })), 200)
  })
  assert.deepEqual([toPublic(net.asked), [...new Set(net.counted.filter(c => !c.p_kind.startsWith('self')).map(c => c.p_kind))]], [6, ['forecast']])
  // height lookups have a day's budget of their own and keep their kind, which that budget reads
  net = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : new Response('{"elevation":[100]}', { status: 200 })), async () => {
    for (let i = 0; i < 6; i++) assert.equal(await outcome(openMeteoFetch(`https://api.open-meteo.com/v1/elevation?latitude=${47 + i * 0.01}&longitude=12`, { kind: 'weather-heights' })), 200)
  })
  assert.deepEqual([toPublic(net.asked), [...new Set(net.counted.filter(c => !c.p_kind.startsWith('self')).map(c => c.p_kind))]], [6, ['weather-heights']])
})

test('an answer of ours without any value is no answer: the public service stands in, within the cap', async () => {
  const empty = () => new Response('{"hourly":{"time":["2026-11-12T00:00"],"temperature_2m_ecmwf_ifs025":[null],"temperature_2m_gfs_seamless":[null]}}', { status: 200 })
  const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, u => (fromSelf(u) ? empty() : ok()), async () => {
    const all = []
    for (let i = 0; i < 4; i++) all.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })))
    assert.deepEqual(all, [200, 200, 'FallbackCap', 'FallbackCap'])
  })
  assert.equal(toPublic(asked), 2)
  assert.equal(counted.filter(c => c.p_kind === 'fallback:forecast').length, 2)
})

test('a 429 of our server means too many requests, which is load: the public service stands in within the cap, not without it', async () => {
  const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, u => (fromSelf(u) ? new Response('too many', { status: 429 }) : ok()), async () => {
    const all = []
    for (let i = 0; i < 5; i++) all.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })))
    assert.deepEqual(all, [200, 200, 'FallbackCap', 'FallbackCap', 'FallbackCap'])
  })
  assert.equal(toPublic(asked), 2)
  assert.equal(counted.filter(c => c.p_kind === 'fallback:forecast').length, 2)
})

test('with the public service switched off nothing changes: it is never asked', async () => {
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_PUBLIC: 'off' }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    for (let i = 0; i < 5; i++) assert.notEqual(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })), 'FallbackCap')
  })
  assert.equal(toPublic(asked), 0)
})

// ── the cap's second reading (owner, 2026-12-13) ──────────────────────────────────────────────
test('two server copies at the same moment: each reads the counter again after a tenth of the cap, so together they stay within the cap and a tenth each', async () => {
  // a second copy of the module is a second server copy: its own count, its own gates, the same database
  const second = await import(new URL('./open-meteo.js?copy=2', import.meta.url).href)
  assert.notEqual(second.openMeteoFetch, openMeteoFetch, 'two copies, not one module twice')
  shared = 0
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    second.resetSelf()
    await second.loadSelfSetting()
    try {
      const all = await Promise.all(Array.from({ length: 400 }, (_, i) => outcome((i % 2 ? second.openMeteoFetch : openMeteoFetch)(spot(), { kind: 'forecast' }))))
      assert.equal(all.filter(o => o !== 200 && o !== 'FallbackCap').length, 0)
    } finally {
      second.resetSelf()
    }
  })
  const sent = toPublic(asked)
  assert.ok(sent >= FALLBACK_AN_HOUR, `the cap is there to be used: ${sent} sent`)
  assert.ok(sent <= FALLBACK_AN_HOUR + 2 * FALLBACK_AN_HOUR / 10, `${sent} sent: more than the cap and a tenth for each of the two copies`)
})

test('one copy, another one busy beside it: after a tenth of the cap the counter is read again, within the same minute', async () => {
  let readings = 0
  hourAnswer = () => new Response(JSON.stringify([{ calls: readings++ ? 140 : 0 }]), { status: 200, headers: { 'content-type': 'application/json' } })
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    const all = []
    for (let i = 0; i < 40; i++) all.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })))
    // 15 pass on the first reading (nothing used); the second reading says 140, so 10 more fit and the rest do not
    assert.deepEqual([all.filter(o => o === 200).length, all.filter(o => o === 'FallbackCap').length], [25, 15])
  })
  assert.equal(toPublic(asked), 25)
})

test('a reading never lowers what a copy already knows: the counter can lag behind the copy that wrote to it', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-14T10:10:00Z') })
  hourRows = [{ calls: 140 }]
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    for (let i = 0; i < 5; i++) assert.equal(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })), 200)
    hourRows = [{ calls: 100 }] // the next minute's reading holds less than the 145 this copy knows of
    t.mock.timers.setTime(Date.parse('2026-12-14T10:11:30Z'))
    const later = []
    for (let i = 0; i < 10; i++) later.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })))
    assert.deepEqual([later.filter(o => o === 200).length, later.filter(o => o === 'FallbackCap').length], [5, 5])
  })
  assert.equal(toPublic(asked), 10)
})

test('any answer of our server that is not ok, other than a 400 or a 404: the public service stands in within the cap', async () => {
  for (const status of [402, 409, 418, 451]) {
    const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, u => (fromSelf(u) ? new Response('no', { status }) : ok()), async () => {
      const all = []
      for (let i = 0; i < 5; i++) all.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })))
      assert.deepEqual(all, [200, 200, 'FallbackCap', 'FallbackCap', 'FallbackCap'], `status ${status}`)
    })
    assert.equal(toPublic(asked), 2, `status ${status}`)
    assert.deepEqual([...new Set(counted.filter(c => !c.p_kind.startsWith('self')).map(c => c.p_kind))], ['fallback:forecast'], `status ${status}`)
  }
  // a 400 is an answer about the question, as a 404 is: the public service's own work, as before
  const { asked, counted } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '2' }, u => (fromSelf(u) ? new Response('bad', { status: 400 }) : ok()), async () => {
    for (let i = 0; i < 6; i++) assert.equal(await outcome(openMeteoFetch(spot(), { kind: 'forecast' })), 200)
  })
  assert.deepEqual([toPublic(asked), [...new Set(counted.filter(c => !c.p_kind.startsWith('self')).map(c => c.p_kind))]], [6, ['forecast']])
})

// how long a call took, or 'still waiting' after `ms`: a wait without an end must fail a test, not hang it
const within = (ms, p) => { const began = Date.now(); let timer; return Promise.race([p.then(() => Date.now() - began), new Promise(r => { timer = setTimeout(() => r('still waiting'), ms) })]).finally(() => clearTimeout(timer)) }

test('the counter cannot be read, the database answers 503: the reading is given up after a second and the copy goes on with its own count', async () => {
  let readings = 0
  hourAnswer = () => { readings++; return new Response('{"message":"starting"}', { status: 503, headers: { 'content-type': 'application/json' } }) }
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '3' }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    const all = []
    const took = await within(3000, (async () => { all.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' }))) })())
    assert.ok(typeof took === 'number' && took < 2500, `the first request waited ${took} ms for the counter: at most about a second`)
    const after = readings
    const rest = await within(500, (async () => { for (let i = 0; i < 4; i++) all.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' }))) })())
    assert.ok(typeof rest === 'number', 'the next requests of that minute do not wait for the counter again')
    assert.equal(readings, after, 'and do not ask it again')
    assert.deepEqual(all, [200, 200, 200, 'FallbackCap', 'FallbackCap'], 'the cap holds on what this copy let through itself')
  })
  assert.equal(toPublic(asked), 3)
})

test('the counter cannot be read, the database does not answer at all: the same, after a second', async () => {
  // as fetch does: no answer, an end only when the caller's own time limit ends the request, and none sent after that
  // (the database client tries an ended request again)
  hourAnswer = init => new Promise((_, reject) => { if (init.signal?.aborted) reject(init.signal.reason); else init.signal?.addEventListener('abort', () => reject(init.signal.reason)) })
  const { asked } = await withNet({ OPEN_METEO_SELF: SELF, OPEN_METEO_FALLBACK_CAP: '3' }, u => (fromSelf(u) ? new Response('boom', { status: 500 }) : ok()), async () => {
    const all = []
    const took = await within(3000, (async () => { for (let i = 0; i < 5; i++) all.push(await outcome(openMeteoFetch(spot(), { kind: 'forecast' }))) })())
    assert.ok(typeof took === 'number' && took < 2500, `five requests waited ${took} ms for the counter: at most about a second together`)
    assert.deepEqual(all, [200, 200, 200, 'FallbackCap', 'FallbackCap'])
  })
  assert.equal(toPublic(asked), 3)
})
