// A load test's preview says what it is at /api/health/meteo, so the test can refuse to start against anything
// else (load/launch.js reads this first): the guard is on (lib/outside-guard.js), the public Open-Meteo service
// is off, and what the guard has refused so far, by host. Without the guard the answer has no such part
// (lib/health-meteo.test.js compares the whole answer). A file of its own: the guard wraps this process's fetch.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reset } from './test-route-fakes.js'
import { installOutsideGuard } from './outside-guard.js'

process.env.LOAD_TEST_GUARD = 'on'
delete process.env.OPEN_METEO_SELF
assert.equal(installOutsideGuard(), true)
const { GET } = await import('../app/api/health/meteo/route.js')
const ask = () => GET(new Request('https://preview.example/api/health/meteo'))

test('the guard is on and the public service is off: the answer says both, and nothing was refused yet', async () => {
  reset()
  process.env.OPEN_METEO_PUBLIC = 'off'
  const body = await (await ask()).json()
  assert.deepEqual(body.loadTest, { guard: true, publicOff: true, refused: {} })
})

test('the public service is still allowed: the answer says so, and the load test will not start', async () => {
  delete process.env.OPEN_METEO_PUBLIC
  assert.equal((await (await ask()).json()).loadTest.publicOff, false)
})

test('what the guard refused shows at once, also inside the minute the health answer is kept', async () => {
  await assert.rejects(fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=48.2&lon=16.4'), { name: 'OutsideRefused' })
  await assert.rejects(fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=47.1&lon=15.4'), { name: 'OutsideRefused' })
  assert.deepEqual((await (await ask()).json()).loadTest.refused, { 'api.met.no': 2 })
})
