// The load test's guard (owner, 2026-12-07: "the test must hit our server path or mocks, never the public
// service in bulk"). One uncached forecast asks up to a dozen outside services (MET Norway always, Bright Sky,
// SMHI and GeoSphere by country, four providers with keys) and can post to the alert webhook; 2,000 different
// cities would do that 2,000 times. With LOAD_TEST_GUARD=on the server's fetch lets a request through only to
// its own database, to our own Open-Meteo server and to itself. Never on the production deployment.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { guardOn, allowedHosts, installOutsideGuard, outsideGuardState } from './outside-guard.js'

const ENV = { LOAD_TEST_GUARD: 'on', VERCEL_ENV: 'preview', NEXT_PUBLIC_SUPABASE_URL: 'https://proj.supabase.co', OPEN_METEO_SELF: 'https://meteo.example.net', VERCEL_URL: 'metablend-abc123.vercel.app' }
const fake = () => { const sent = []; return { sent, target: { fetch: Object.assign(async input => { sent.push(String(input?.url ?? input)); return 'answer' }, { __nextPatched: true }) } } }

test('on only when it is set, and never on the production deployment', () => {
  assert.equal(guardOn(ENV), true)
  assert.equal(guardOn({ ...ENV, LOAD_TEST_GUARD: undefined }), false)
  assert.equal(guardOn({ ...ENV, LOAD_TEST_GUARD: 'true' }), false, 'only the word on')
  assert.equal(guardOn({ ...ENV, VERCEL_ENV: 'production' }), false)
  assert.equal(guardOn({ LOAD_TEST_GUARD: 'on' }), true, 'a local server has no VERCEL_ENV')
})

test('allowed: the database, our own Open-Meteo server, this deployment and this machine; not the public site', () => {
  const hosts = allowedHosts(ENV)
  for (const h of ['proj.supabase.co', 'meteo.example.net', 'metablend-abc123.vercel.app', 'localhost', '127.0.0.1']) assert.ok(hosts.has(h), h)
  assert.equal(hosts.has('metablend.app'), false)
  assert.equal(hosts.has('api.open-meteo.com'), false)
})

test('not set: fetch is left alone', async () => {
  const { target, sent } = fake(), before = target.fetch
  assert.equal(installOutsideGuard({ ...ENV, LOAD_TEST_GUARD: undefined }, target), false)
  assert.equal(target.fetch, before)
  await target.fetch('https://api.met.no/weatherapi')
  assert.equal(sent.length, 1)
})

test('production: fetch is left alone even when the setting is there', () => {
  const { target } = fake(), before = target.fetch
  assert.equal(installOutsideGuard({ ...ENV, VERCEL_ENV: 'production' }, target), false)
  assert.equal(target.fetch, before)
})

test('on: every outside service is refused before the request leaves, and counted by host', async () => {
  const { target, sent } = fake()
  assert.equal(installOutsideGuard(ENV, target), true)
  for (const url of ['https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=48&lon=16', 'https://api.open-meteo.com/v1/forecast?latitude=48', 'https://api.brightsky.dev/weather',
    'https://api.openweathermap.org/data/3.0/onecall', 'https://discord.com/api/webhooks/1/x', 'https://metablend.app/api/forecast?city=vienna']) {
    await assert.rejects(target.fetch(url), e => e.name === 'OutsideRefused' && e instanceof TypeError, url)
  }
  await assert.rejects(target.fetch(new URL('https://api.met.no/again')), { name: 'OutsideRefused' })
  await assert.rejects(target.fetch({ url: 'https://api.met.no/as-a-request' }), { name: 'OutsideRefused' })
  assert.deepEqual(sent, [], 'nothing reached the real fetch')
  assert.deepEqual(outsideGuardState(target), { on: true, refused: { 'api.met.no': 3, 'api.open-meteo.com': 1, 'api.brightsky.dev': 1, 'api.openweathermap.org': 1, 'discord.com': 1, 'metablend.app': 1 } })
})

test('on: the database, our own server and the site itself still answer, with their arguments untouched', async () => {
  const { target, sent } = fake()
  installOutsideGuard(ENV, target)
  assert.equal(await target.fetch('https://proj.supabase.co/rest/v1/towns?select=name', { method: 'GET' }), 'answer')
  assert.equal(await target.fetch('https://meteo.example.net/v1/forecast?latitude=48'), 'answer')
  assert.equal(await target.fetch('http://localhost:3000/api/forecast?city=vienna'), 'answer')
  assert.equal(await target.fetch('https://metablend-abc123.vercel.app/api/outlook?city=vienna'), 'answer')
  assert.equal(sent.length, 4)
  assert.deepEqual(outsideGuardState(target).refused, {})
})

test('on: what is not a web address passes (a data: URL), and what cannot be read as an address is refused', async () => {
  const { target, sent } = fake()
  installOutsideGuard(ENV, target)
  assert.equal(await target.fetch('data:text/plain,hello'), 'answer')
  await assert.rejects(target.fetch('not an address'), { name: 'OutsideRefused' })
  assert.equal(sent.length, 1)
})

test('installed once, and the marks Next puts on its own fetch stay readable', () => {
  const { target } = fake()
  assert.equal(installOutsideGuard(ENV, target), true)
  const guarded = target.fetch
  assert.equal(installOutsideGuard(ENV, target), false, 'a second call changes nothing')
  assert.equal(target.fetch, guarded)
  assert.equal(target.fetch.__nextPatched, true)
})

test('the state without a guard says so', () => {
  assert.deepEqual(outsideGuardState(fake().target), { on: false, refused: {} })
})
