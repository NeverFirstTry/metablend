// The hourly station comparison keeps two more values on a summit row, shown nowhere (owner, 2026-12-05:
// "shadow only, tests first, nothing visible"): the free air's temperature at the summit's height and
// "half ICON as today, half free air", each as its error against the summit station. They stand in the row's
// errors under names no source has ("variant:…"). The route is called for real with every outside call faked
// (lib/test-route-fakes.js); a quiet hour (no forecast rows) records the summits all the same.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { json, seen, answerWith, reset, jobRequest } from './test-route-fakes.js'
import { callWeight } from './open-meteo.js'

// the answers carry the summit's local day (UTC+1), every hour the same value: whichever hour the test runs in is there
const hours = () => { const day = new Date(Date.now() + 3600_000).toISOString().slice(0, 10); return Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, '0')}:00`) }
const all = v => hours().map(() => v)
const SUMMIT = { utc_offset_seconds: 3600, elevation: 3106, hourly: { time: hours(), temperature_2m_ecmwf_ifs025: all(-15), temperature_2m_icon_seamless: all(-11) } }
// the air at Hoher Sonnblick (3,106 m): 700 hPa at 3,006 m with -6, 600 hPa at 4,206 m with -12: a degree every 200 m, so -6.5 at the top
const air = (models = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless']) => ({ utc_offset_seconds: 3600, hourly: Object.fromEntries([['time', hours()], ...models.flatMap(m => [
  [`temperature_800hPa_${m}`, all(0)], [`geopotential_height_800hPa_${m}`, all(1950)],
  [`temperature_700hPa_${m}`, all(-6)], [`geopotential_height_700hPa_${m}`, all(3006)],
  [`temperature_600hPa_${m}`, all(-12)], [`geopotential_height_600hPa_${m}`, all(4206)],
])]) })

async function run({ airAnswer = json(air()), summitAnswer = json(SUMMIT) } = {}) {
  const { GET } = await import('../app/api/station-calibrate/route.js')
  reset()
  answerWith(({ url }) => {
    if (url.includes('dataset.api.hub.geosphere.at')) return json({ features: [{ properties: { station: '11343', parameters: { TL: { data: [-7] } } } }] })
    if (url.includes('api.open-meteo.com/v1/forecast') && url.includes('hPa')) return airAnswer
    if (url.includes('api.open-meteo.com/v1/forecast')) return summitAnswer
  })
  const res = await GET(jobRequest('/api/station-calibrate'))
  const rows = seen.filter(c => c.method === 'POST' && c.url.includes('/rest/v1/station_errors')).flatMap(c => [JSON.parse(c.body)].flat())
  return { status: res.status, rows, asked: seen.filter(c => c.url.includes('api.open-meteo.com/v1/forecast')).map(c => c.url) }
}

test('a summit row keeps the free air and half ICON, half free air, beside the models as asked today', async () => {
  const { status, rows, asked } = await run()
  assert.equal(status, 200)
  const [row, ...more] = rows.filter(r => r.city === 'Hoher Sonnblick')
  assert.ok(row && !more.length, 'one row for the summit whose station answered')
  assert.deepEqual([row.truth, row.truth_km, row.actual], ['summit', 0, -7])
  assert.deepEqual(row.errors, { ecmwf: -8, icon: -4, 'variant:free-air': 0.5, 'variant:half-icon-free-air': -1.75 },
    'the models as before; the air -6.5 against -7; half of ICON\'s -11 and half of -6.5 is -8.75')
  assert.equal(row.shown, -13, 'what the peak view shows is untouched: the two models\' blend as asked today')
  // one request more for the summit, counted like the first: six variables, three models
  const airUrl = asked.find(u => u.includes('hPa'))
  assert.equal(asked.length, 2)
  assert.match(airUrl, /latitude=47\.0541&longitude=12\.95743/)
  assert.equal(callWeight(airUrl), 1.8)
})

test('no free air this hour (the request fails, or its body is no forecast): the row is written as before', async () => {
  for (const airAnswer of [new Response('busy', { status: 503 }), json({ error: true, reason: 'no data' }), json(air([]))]) {
    const { rows } = await run({ airAnswer })
    assert.deepEqual(rows.filter(r => r.city === 'Hoher Sonnblick').map(r => r.errors), [{ ecmwf: -8, icon: -4 }])
  }
})

test('ICON without a value this hour: the free air is kept, the half and half is not', async () => {
  const { rows } = await run({ summitAnswer: json({ ...SUMMIT, hourly: { time: hours(), temperature_2m_ecmwf_ifs025: all(-15) } }) })
  assert.deepEqual(rows.find(r => r.city === 'Hoher Sonnblick').errors, { ecmwf: -8, 'variant:free-air': 0.5 })
})
