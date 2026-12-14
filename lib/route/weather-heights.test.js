// Heights for a route that came without them have a day's budget per address and a day's cap for everyone
// (lib/route/weather-heights.js). /api/route-weather looks up every point of a route sent without heights, one
// Open-Meteo call a point, and the alerts job (/api/push/dispatch) asks the same way. Owner, 2026-12-13: "a daily budget
// for /api/route-weather height points PER ADDRESS (your number, e.g. 1,000), plus a global daily cap well below the
// Open-Meteo day. When the global cap is hit, return the route weather without heights (degrade), never an error.
// Check whether points answered by our own server count toward the budget the same way."
import '../test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seen, reset, answerWith, json } from '../test-route-fakes.js'
import { createBudget } from '../ratelimit.js'
import { fillHeights } from './heights.js'

const { budgetedElevations, ADDRESS_POINTS, DAILY_WEATHER_POINTS } = await import('./weather-heights.js')
const { POST } = await import('../../app/api/route-weather/route.js')

// a straight line of n points without heights, `step` degrees of latitude apart (0.0002 is about 22 m)
const line = (n, lat0, step = 0.0002) => Array.from({ length: n }, (_, i) => ({ lat: lat0 + i * step, lon: 13, ele: null }))

test('the numbers: 1,000 new points a day for an address, 2,000 for everyone, a fifth of Open-Meteo\'s day', () => {
  assert.deepEqual([ADDRESS_POINTS, DAILY_WEATHER_POINTS], [1000, 2000])
})

// ── the lookup with its budget, by itself ─────────────────────────────────────────────────────
// the live service with a count of what it was asked, an address budget, and a day's cap that counts down
function parts({ address = 1000, day = 2000 } = {}) {
  const s = { requests: 0, points: 0, left: day, down: false }
  s.get = budgetedElevations({
    ask: async pts => { s.requests++; s.points += pts.length; return s.down ? null : pts.map((_, i) => 1000 + i) },
    global: async n => (n <= s.left ? (s.left -= n, true) : false),
    perAddress: createBudget({ max: address, windowMs: 86_400_000 }),
  })
  return s
}

test('a block of points is paid for once: asked again, by anyone, it is answered from memory and costs nothing', async () => {
  const s = parts(), block = line(100, 47)
  const first = await s.get('203.0.113.1')(block)
  assert.equal(first.length, 100)
  assert.deepEqual([s.requests, s.points, s.left], [1, 100, 1900])
  for (let i = 0; i < 30; i++) assert.deepEqual(await s.get('203.0.113.1')(block), first)
  assert.deepEqual(await s.get('203.0.113.2')(block), first)
  assert.deepEqual([s.requests, s.left], [1, 1900], 'the page sends the same route for every other day, pace and start')
  // another day of the same address: its 1,000 are still nearly whole
  for (let k = 1; k <= 9; k++) assert.equal((await s.get('203.0.113.1')(line(100, 47 + k))).length, 100)
  assert.equal(s.left, 1000)
})

test('an address that has used its day gets no heights, and nothing is asked for it; another address is served', async () => {
  const s = parts({ address: 300 })
  for (let k = 0; k < 3; k++) assert.equal((await s.get('203.0.113.1')(line(100, 47 + k))).length, 100)
  assert.deepEqual(await s.get('203.0.113.1')(line(100, 50)), [], 'an empty answer, not null and not an error')
  assert.deepEqual([s.requests, s.left], [3, 1700], 'not asked, and the day\'s cap is not charged for a refusal')
  assert.equal((await s.get('203.0.113.2')(line(100, 50))).length, 100)
})

test('the day\'s cap for everyone: used up, nobody gets new heights; what was paid for earlier is still answered', async () => {
  const s = parts({ day: 250 }), early = line(100, 47)
  await s.get('203.0.113.1')(early)
  await s.get('203.0.113.2')(line(100, 48))
  assert.deepEqual(await s.get('203.0.113.3')(line(100, 49)), [], '50 are left, 100 do not fit')
  assert.equal((await s.get('203.0.113.3')(line(50, 49))).length, 50)
  assert.deepEqual(await s.get('203.0.113.4')(line(1, 51)), [])
  assert.equal((await s.get('203.0.113.4')(early)).length, 100)
  assert.equal(s.requests, 3)
})

test('the alerts job has no address: only the day\'s cap counts for it', async () => {
  const s = parts({ address: 100, day: 400 })
  for (let k = 0; k < 4; k++) assert.equal((await s.get()(line(100, 47 + k))).length, 100)
  assert.deepEqual(await s.get()(line(100, 60)), [])
})

test('a refusal neither waits nor asks twice; a lookup that gave nothing and is tried again after the pause is charged again', async () => {
  const s = parts({ day: 100 })
  let waits = 0
  const none = await fillHeights(line(120, 47), s.get('203.0.113.1'), { wait: async () => { waits++ } })
  assert.deepEqual([none.filled, waits, s.requests], [100, 0, 1], 'the first 100 fit, the last 20 are refused at once')
  const t = parts({ day: 200 }); t.down = true
  const failed = await fillHeights(line(100, 47), t.get('203.0.113.1'), { wait: async () => { waits++; t.down = false } })
  assert.deepEqual([failed.filled, waits, t.requests, t.left], [100, 1, 2, 0], 'two requests went out, two were charged')
})

test('every lookup that goes out is charged: a block whose lookup gave nothing is paid for again, and not asked once the budget is spent', async () => {
  const s = parts({ address: 300 }); s.down = true
  const block = line(100, 47), get = s.get('203.0.113.1')
  for (let i = 0; i < 3; i++) assert.equal(await get(block), null)
  assert.deepEqual([s.requests, s.left], [3, 1700], 'three lookups went out and three were charged')
  assert.deepEqual(await get(block), [], 'the address has spent its day')
  assert.equal(s.requests, 3, 'and nothing more is asked for it')
  s.down = false // the service answers again: another address pays once, after that the block comes from memory
  assert.equal((await s.get('203.0.113.2')(block)).length, 100)
  await s.get('203.0.113.2')(block); await get(block)
  assert.deepEqual([s.requests, s.left], [4, 1600])
})

test('asked by several at the same moment, a block is looked up once and charged once', async () => {
  let requests = 0, charged = 0, release
  const hold = new Promise(r => { release = r })
  const get = budgetedElevations({
    ask: async pts => { requests++; await hold; return pts.map(() => 1500) },
    global: async n => { charged += n; return true },
    perAddress: createBudget({ max: 1000, windowMs: 86_400_000 }),
  })
  const block = line(100, 47)
  const all = Promise.all([get('203.0.113.1')(block), get('203.0.113.1')(block), get('203.0.113.2')(block), get()(block)])
  await new Promise(r => setTimeout(r, 5))
  release()
  assert.ok((await all).every(a => a.length === 100))
  assert.deepEqual([requests, charged], [1, 100])
})

test('while the day\'s cap is used up an address is not charged for what it did not get', async () => {
  const s = parts({ address: 300, day: 0 })
  for (let k = 0; k < 5; k++) assert.deepEqual(await s.get('203.0.113.1')(line(100, 47 + k)), [])
  s.left = 300 // the next UTC day: the address still has its own 300
  for (let k = 0; k < 3; k++) assert.equal((await s.get('203.0.113.1')(line(100, 47 + k))).length, 100)
})

test('one address uses up no more of the day\'s cap than its own budget, however many requests it sends at once', async () => {
  const s = parts({ address: 1000, day: 2000 })
  const answers = await Promise.all(Array.from({ length: 20 }, (_, k) => s.get('203.0.113.1')(line(100, 47 + k))))
  assert.deepEqual([answers.filter(a => a.length === 100).length, answers.filter(a => a.length === 0).length], [10, 10])
  assert.deepEqual([s.requests, s.left], [10, 1000], 'the other half of the day is still there for everyone else')
  assert.equal((await s.get('203.0.113.2')(line(100, 80))).length, 100)
})

// ── through the route ─────────────────────────────────────────────────────────────────────────
const om = JSON.parse(fs.readFileSync(new URL('./__fixtures__/om-route-3pt.json', import.meta.url), 'utf8'))
const day0 = om[0].hourly.time[0].slice(0, 10)
const NOW = Date.parse(`${day0}T06:00:00Z`) - om[0].utc_offset_seconds * 1000
let counted = [] // what the request counter says the public service was asked today under this kind
const net = () => {
  reset()
  answerWith(({ url }) => {
    if (url.includes('/rest/v1/open_meteo_calls')) return json(counted)
    if (!url.includes('api.open-meteo.com/v1/')) return
    const n = new URL(url).searchParams.get('latitude').split(',').length
    return url.includes('/v1/elevation') ? json({ elevation: Array.from({ length: n }, (_, i) => 900 + i) }) : json(Array.from({ length: n }, (_, k) => om[k % 3]))
  })
}
const post = (points, ip) => POST(new Request('https://metablend.app/api/route-weather', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
  body: JSON.stringify({ points: points.map(p => [p.lat, p.lon, null]), date: new Date(Date.now()).toISOString().slice(0, 10) }),
}))
const askedPoints = () => seen.filter(c => c.url.includes('/v1/elevation')).reduce((s, c) => s + new URL(c.url).searchParams.get('latitude').split(',').length, 0)
const A = line(500, 47.0), B = line(500, 47.2), C = line(200, 47.4), D = line(100, 47.6), E = line(500, 47.8), G = line(200, 48.0), F = line(100, 48.2)

test('POST /api/route-weather: an address gets heights for 1,000 new points a day; its next new route comes back without heights, status 200, nothing asked', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW })
  net(); counted = []
  for (const route of [A, B]) {
    const res = await post(route, '203.0.113.50'), body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body).slice(0, 200))
    assert.deepEqual([body.noHeights ?? false, body.filledHeights, body.points.every(p => typeof p[2] === 'number')], [false, true, true])
  }
  assert.equal(askedPoints(), 1000)
  const third = await post(C, '203.0.113.50'), none = await third.json()
  assert.equal(third.status, 200, 'the route\'s weather without heights, never an error')
  assert.deepEqual([none.noHeights, none.stats.minutes, none.stats.ascentM, typeof none.stats.distanceKm, none.suggestion.reason], [true, null, null, 'number', 'heights'])
  assert.equal(askedPoints(), 1000, 'nothing was asked for it')
  // the same address opens its first route again (another day, pace or start sends the same points): heights, and nothing asked
  const again = await post(A, '203.0.113.50')
  assert.deepEqual([again.status, (await again.json()).filledHeights, askedPoints()], [200, true, 1000])
  // another address is not held back by the first
  const other = await post(C, '203.0.113.51')
  assert.deepEqual([other.status, (await other.json()).filledHeights, askedPoints()], [200, true, 1200])
  await new Promise(r => setTimeout(r, 20))
  const bumps = seen.filter(c => c.url.includes('/rpc/bump_open_meteo_calls')).map(c => JSON.parse(c.body))
  assert.equal(bumps.filter(b => b.p_kind === 'weather-heights').reduce((s, b) => s + b.p_calls, 0), 1200, 'counted under its own kind, which the day\'s cap reads')
  assert.deepEqual([...new Set(bumps.map(b => b.p_kind))].sort(), ['route', 'weather-heights'])
})

test('POST /api/route-weather: the day\'s cap for everyone. The counter says 2,000 points were asked today: a new route from a new address comes back without heights, status 200', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW + 2 * 60_000 }) // the counter is read once a minute at most
  net(); counted = [{ calls: 1500 }, { calls: 500 }]
  const res = await post(D, '203.0.113.60'), body = await res.json()
  assert.deepEqual([res.status, body.noHeights, askedPoints()], [200, true, 0])
})

test('POST /api/route-weather: points the counter never sees (our own server answered them) still use up the day on this server copy', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW + 4 * 60_000 })
  net(); counted = [] // nothing counted for the public service; this server copy let 1,200 through in the first test
  const d = await post(D, '203.0.113.60')
  assert.deepEqual([d.status, (await d.json()).filledHeights], [200, true]) // 1,300
  const e = await post(E, '203.0.113.61')
  assert.deepEqual([e.status, (await e.json()).filledHeights], [200, true]) // 1,800
  const g = await post(G, '203.0.113.63')
  assert.deepEqual([g.status, (await g.json()).filledHeights, askedPoints()], [200, true, 800]) // 2,000, the day is used up
  const f = await post(F, '203.0.113.62'), none = await f.json()
  assert.deepEqual([f.status, none.noHeights, askedPoints()], [200, true, 800])
})

// The alerts job asks through the same budget: lib/route/weather-heights-alerts.test.js (its route called for real).
