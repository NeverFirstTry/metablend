// POST /api/feedback: one address, 20 reports an hour over all cities, beside the limit of one report per address
// and city in an hour. Owner, 2026-12-13: "a per-address limit on feedback writes (your number), rejected writes get
// 429, no change for normal users."
// The route is called for real, the database faked.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seen, reset } from './test-route-fakes.js'

const { POST } = await import('../app/api/feedback/route.js')
const NOW = Date.parse('2026-12-13T11:00:00Z')
const report = (city, ip) => POST(new Request('https://metablend.app/api/feedback', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
  body: JSON.stringify({ city, actualTemp: 4, actualCond: 'cloudy', lat: 47.07, lon: 15.44 }),
}))
const rows = () => seen.filter(c => c.method === 'POST' && c.url.includes('/rest/v1/feedback')).length

test('20 reports an hour from one address are saved; the 21st gets 429 and is not written; another address and the next hour are free', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW })
  reset()
  for (let i = 1; i <= 20; i++) assert.equal((await report(`Ort ${i}`, '203.0.113.80')).status, 200, `report ${i}`)
  assert.equal(rows(), 20)
  const over = await report('Ort 21', '203.0.113.80')
  assert.equal(over.status, 429)
  assert.match((await over.json()).error, /too many requests/i)
  assert.equal(rows(), 20, 'the refused report is not written')
  assert.equal((await report('Ort 21', '203.0.113.81')).status, 200, 'another address is not held back')
  t.mock.timers.setTime(NOW + 60 * 60_000 + 1000)
  assert.equal((await report('Ort 21', '203.0.113.80')).status, 200, 'an hour after its first report the address may report again')
  assert.equal(rows(), 22)
})

test('a normal reporter sees no change: a second report for the same city within the hour gets the answer it always got', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW + 3 * 60 * 60_000 })
  reset()
  assert.equal((await report('Graz', '203.0.113.90')).status, 200)
  const second = await report('Graz', '203.0.113.90')
  assert.equal(second.status, 429)
  assert.match((await second.json()).error, /already submitted feedback for this city/i)
  assert.equal((await report('Wien', '203.0.113.90')).status, 200, 'and another city is taken')
})
