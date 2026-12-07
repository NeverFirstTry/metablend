// The parts of the launch-day load test (load/launch.js) that are plain arithmetic and text, tested here because
// k6 itself is not part of the test run: how 2,000 visits are spread over the minutes, which addresses one visit
// asks (the same ones the pages ask), what stops the test before it starts, and how an answer is counted.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stages, visit, preflight, outcome, hostOf, refusedDuring } from './plan.js'

const delivered = p => p.stages.reduce((sum, s, i, all) => { const from = i ? all[i - 1].target : 0; return sum + (from + s.target) / 2 / 60 * parseInt(s.duration, 10) }, 0)

test('2,000 visits in 5 minutes: a minute up, three at 500 a minute, a minute down', () => {
  const p = stages(2000, 5)
  assert.deepEqual(p.stages, [{ duration: '60s', target: 500 }, { duration: '180s', target: 500 }, { duration: '60s', target: 0 }])
  assert.equal(p.peakPerMinute, 500)
  assert.equal(delivered(p), 2000)
})

test('a smoke run of 20 visits in a minute keeps the same shape and brings what was asked, within one visit', () => {
  const p = stages(20, 1)
  assert.deepEqual(p.stages.map(s => s.duration), ['12s', '36s', '12s'])
  assert.ok(Math.abs(delivered(p) - 20) <= 1, String(delivered(p)))
})

test('a visit asks what the pages ask: the page, the search while typing, forecast and outlook by city, then the nowcast at the place', () => {
  const v = visit('https://preview.example', { name: 'Köln', country: 'DE', lat: 50.94, lon: 6.96 })
  assert.equal(v.page, 'https://preview.example/')
  assert.equal(v.search, 'https://preview.example/api/places/search?q=K%C3%B6ln&lang=en')
  assert.equal(v.forecast, 'https://preview.example/api/forecast?city=k%C3%B6ln&lang=en')
  assert.equal(v.outlook, 'https://preview.example/api/outlook?city=k%C3%B6ln&lang=en')
  assert.equal(v.nowcast(50.9375, 6.9603), 'https://preview.example/api/nowcast?lat=50.9375&lon=6.9603')
  assert.equal(v.summit({ name: 'Hoher Sonnblick', lat: 47.0541, lon: 12.95743, elev: 3106 }), 'https://preview.example/api/hike?lat=47.054&lon=12.957&elev=3106&name=Hoher%20Sonnblick')
  // the search box asks with the first letters typed, four at most
  assert.equal(visit('https://preview.example', { name: 'Saint Petersburg' }).search, 'https://preview.example/api/places/search?q=Sain&lang=en')
})

const READY = { ok: true, set: true, answering: true, loadTest: { guard: true, publicOff: true, refused: {} } }

test('the test starts only against a preview that runs the guard, has the public service off and our own server answering', () => {
  assert.equal(preflight('https://metablend-git-test-launch-load.vercel.app', 200, READY), null)
  assert.equal(preflight('http://localhost:3000', 200, READY), null)
})

test('never against the public site, whatever it answers', () => {
  for (const base of ['https://metablend.app', 'https://www.metablend.app', 'https://METABLEND.app/']) assert.match(preflight(base, 200, READY), /public site/)
  assert.match(preflight('', 200, READY), /BASE/)
  assert.match(preflight('metablend-preview.vercel.app', 200, READY), /BASE/)
})

test('each missing piece stops it and says which one', () => {
  const url = 'https://preview.example'
  assert.match(preflight(url, 401, null), /protection/)
  assert.match(preflight(url, 200, null), /health/)
  assert.match(preflight(url, 200, { ok: true, set: true, answering: true }), /LOAD_TEST_GUARD/)
  assert.match(preflight(url, 200, { ...READY, loadTest: { guard: true, publicOff: false, refused: {} } }), /OPEN_METEO_PUBLIC/)
  assert.match(preflight(url, 200, { ...READY, set: false }), /own Open-Meteo server/)
  assert.match(preflight(url, 200, { ...READY, answering: false }), /own Open-Meteo server/)
  // our server is there but reports a fault: stop, unless the run is forced
  assert.match(preflight(url, 503, { ...READY, ok: false, state: 'data running out' }), /data running out/)
  assert.equal(preflight(url, 503, { ...READY, ok: false, state: 'data running out' }, { force: true }), null)
})

test('an answer is counted by what it means for the launch', () => {
  assert.equal(outcome(200, {}), 'ok')
  assert.equal(outcome(404, {}), 'not-found')
  assert.equal(outcome(429, {}), 'limited')
  assert.equal(outcome(401, {}), 'protected')
  assert.equal(outcome(403, {}), 'blocked')
  assert.equal(outcome(429, { 'X-Vercel-Mitigated': 'challenge' }), 'blocked', 'the platform stepped in, not our own limit')
  assert.equal(outcome(200, { 'x-vercel-mitigated': 'challenge' }), 'blocked')
  assert.equal(outcome(502, {}), 'failed')
  assert.equal(outcome(0, {}), 'no-answer')
})

test('the host is read from the address without help from the engine, and what the guard refused is the difference', () => {
  assert.equal(hostOf('https://Preview-ABC.vercel.app/x?y=1'), 'preview-abc.vercel.app')
  assert.equal(hostOf('http://localhost:3000'), 'localhost')
  assert.equal(hostOf('preview.vercel.app'), null)
  assert.deepEqual(refusedDuring({ 'api.met.no': 2 }, { 'api.met.no': 12, 'api.brightsky.dev': 3, 'discord.com': 0 }), { 'api.met.no': 10, 'api.brightsky.dev': 3 })
  assert.deepEqual(refusedDuring(undefined, { 'api.met.no': 1 }), { 'api.met.no': 1 })
})
