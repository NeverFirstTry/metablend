// POST /api/route-heights keeps nothing of a saved route (owner, 2026-12-12, from the legal audit). The app sends a
// saved route's points here once, at a start, when the route has no heights (an imported GPX recorded without them).
// Until now the server kept a row for it for good: a fingerprint of the line and up to 100 heights (route_heights,
// under the id 'saved'). The privacy notice says the server does not store the route, so the address now neither
// reads nor writes that table: it asks the terrain model and answers. The listed routes of a peak keep their store
// (lib/route/height-store.test.js). The route is called for real, the terrain model and the database are faked.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seen, reset, answerWith, json } from './test-route-fakes.js'

const { POST } = await import('../app/api/route-heights/route.js')

// a short walk without heights, as a GPX recorded without them is saved
const POINTS = [[46.8289, 12.7690, null], [46.8301, 12.7702, null], [46.8312, 12.7718, null], [46.8325, 12.7731, null]]
const ask = (points, ip = '203.0.113.41') => POST(new Request('https://metablend.app/api/route-heights', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ points }),
}))
const terrain = () => answerWith(call => (call.url.startsWith('https://api.open-meteo.com/v1/elevation')
  ? json({ elevation: call.url.match(/latitude=([^&]+)/)[1].split(',').map((_, i) => 700 + i * 10) }) : undefined))

test('a saved route without heights gets them from the terrain model, and nothing of it is read from or written to the heights table', async () => {
  reset(); terrain()
  const res = await ask(POINTS)
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const body = await res.json()
  assert.equal(body.heights, true)
  assert.deepEqual(body.points.map(p => p[2]), [700, 710, 720, 730])
  assert.equal(seen.filter(c => c.url.startsWith('https://api.open-meteo.com/v1/elevation')).length, 1, 'one request to the terrain model')
  assert.deepEqual(seen.filter(c => c.url.includes('route_heights')).map(c => c.method), [], 'no row for a saved route')
})

test('the same route sent again is asked again: no copy of an earlier answer is kept here', async () => {
  reset(); terrain()
  await ask(POINTS, '203.0.113.42')
  await ask(POINTS, '203.0.113.42')
  assert.deepEqual(seen.filter(c => c.url.includes('route_heights')).map(c => c.method), [])
})
