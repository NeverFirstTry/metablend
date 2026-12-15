// The alerts for planned hikes ask for a planned route's missing heights through the same budget as
// /api/route-weather (lib/route/weather-heights.js); the job has no address, so only the day's cap counts for it.
// The job's route is called for real: one phone, one plan on a route that came without heights. A file of its own,
// because the budget is one per server copy and the tests of /api/route-weather use it up.
import '../test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seen, reset, answerWith, json, jobRequest } from '../test-route-fakes.js'

const { GET } = await import('../../app/api/push/dispatch/route.js')
const om = JSON.parse(fs.readFileSync(new URL('./__fixtures__/om-route-3pt.json', import.meta.url), 'utf8'))
const day0 = om[0].hourly.time[0].slice(0, 10)
// noon at the route on the first recorded day: no message is due then, the route's weather is still worked out
const NOON = Date.parse(`${day0}T12:00:00Z`) - om[0].utc_offset_seconds * 1000
const device = { id: 'dev-1', home_name: null, home_lang: null, alert_rain: false, alert_storm: false, alert_severe: false, alert_heat: false, briefing: false, briefing_hour: 7, lang: 'en', unit: 'c', token: 't', platform: 'android', apns_env: null, created_at: '2026-12-01T00:00:00Z' }
const plan = (id, lat0) => ({ id, device_id: 'dev-1', name: 'Gipfel', lat: 47.07, lon: 12.69, elev: 3000, date: day0, sent_evening: false, sent_morning: false, last_window: null,
  route: { name: 'Weg', pace: 'normal', roundTrip: false, points: Array.from({ length: 120 }, (_, i) => [lat0 + i * 0.0002, 12.69, null]) } })
let plans = [], counted = []
const net = () => {
  reset()
  answerWith(({ url, method }) => {
    if (method !== 'GET') return
    if (url.includes('/rest/v1/push_devices')) return json([device])
    if (url.includes('/rest/v1/hike_plans')) return json(plans)
    if (url.includes('/rest/v1/open_meteo_calls')) return json(counted)
    if (!url.includes('api.open-meteo.com/v1/')) return
    const n = new URL(url).searchParams.get('latitude').split(',').length
    return url.includes('/v1/elevation') ? json({ elevation: Array.from({ length: n }, (_, i) => 900 + i) }) : json(Array.from({ length: n }, (_, k) => om[k % 3]))
  })
}
const askedPoints = () => seen.filter(c => c.url.includes('/v1/elevation')).reduce((s, c) => s + new URL(c.url).searchParams.get('latitude').split(',').length, 0)
const run = () => GET(jobRequest('/api/push/dispatch?dry=1'))

test('the alerts job: a planned route without heights is looked up once and counted under the budget\'s kind; the next run asks nothing; a used-up day asks nothing for a new route', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOON })
  net(); counted = []; plans = [plan('plan-1', 47.0)]
  assert.equal((await run()).status, 200)
  assert.equal(askedPoints(), 120)
  assert.ok(seen.some(c => c.url.includes('/v1/forecast')), 'the route\'s weather was worked out')
  await new Promise(r => setTimeout(r, 20))
  const kinds = seen.filter(c => c.url.includes('/rpc/bump_open_meteo_calls')).map(c => JSON.parse(c.body)).filter(b => /heights/.test(b.p_kind)).map(b => [b.p_kind, b.p_calls])
  assert.deepEqual(kinds, [['weather-heights', 100], ['weather-heights', 20]])

  t.mock.timers.setTime(NOON + 15 * 60_000) // the next run, a quarter of an hour later: the same route
  net()
  assert.equal((await run()).status, 200)
  assert.equal(askedPoints(), 0, 'answered from memory')

  t.mock.timers.setTime(NOON + 30 * 60_000) // the counter says the day is used up: a new plan's route is not looked up
  net(); counted = [{ calls: 2000 }]; plans = [plan('plan-2', 47.5)]
  assert.equal((await run()).status, 200, 'the run goes on without the heights')
  assert.equal(askedPoints(), 0)
})
