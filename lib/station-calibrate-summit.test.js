// The hourly station comparison asks NO free-air request for the summits, and a summit row holds the models
// only. The first version (feat/summit-free-air-shadow, live from 18:48 UTC of 5 December 2026) asked our own
// Open-Meteo server for the pressure levels around each summit. None of them is on that server's disk: it reads
// them from S3 inside the request, files of 150 to 200 MB whenever a new run has landed. At 19:17 UTC two of the
// five requests ran into the 4 s limit in a row, and the gate left our server out for ten minutes for every
// visitor. The functions for the free air stay in lib/shadow.js (tested in lib/shadow.test.js) for the day the
// levels are on the server's disk; until then nothing asks for them (owner, 2026-12-05: shadow only, nothing
// visible, and "the public limit is for visitors"). The route is called for real with every outside call faked
// (lib/test-route-fakes.js); a quiet hour (no forecast rows) records the summits all the same.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { json, seen, answerWith, reset, jobRequest } from './test-route-fakes.js'

// the answers carry the summit's local day (UTC+1), every hour the same value: whichever hour the test runs in is there
const hours = () => { const day = new Date(Date.now() + 3600_000).toISOString().slice(0, 10); return Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, '0')}:00`) }
const all = v => hours().map(() => v)
const SUMMIT = { utc_offset_seconds: 3600, elevation: 3106, hourly: { time: hours(), temperature_2m_ecmwf_ifs025: all(-15), temperature_2m_icon_seamless: all(-11) } }
// what a request for the levels would be answered with: it must not be asked at all
const AIR = { utc_offset_seconds: 3600, hourly: { time: hours(), temperature_700hPa_ecmwf_ifs025: all(-6), geopotential_height_700hPa_ecmwf_ifs025: all(3006), temperature_600hPa_ecmwf_ifs025: all(-12), geopotential_height_600hPa_ecmwf_ifs025: all(4206) } }

async function run() {
  const { GET } = await import('../app/api/station-calibrate/route.js')
  reset()
  answerWith(({ url }) => {
    if (url.includes('dataset.api.hub.geosphere.at')) return json({ features: [{ properties: { station: '11343', parameters: { TL: { data: [-7] } } } }] })
    if (url.includes('api.open-meteo.com/v1/forecast') && url.includes('hPa')) return json(AIR)
    if (url.includes('api.open-meteo.com/v1/forecast')) return json(SUMMIT)
  })
  const res = await GET(jobRequest('/api/station-calibrate'))
  const rows = seen.filter(c => c.method === 'POST' && c.url.includes('/rest/v1/station_errors')).flatMap(c => [JSON.parse(c.body)].flat())
  return { status: res.status, rows, asked: seen.filter(c => c.url.includes('open-meteo.com')).map(c => c.url) }
}

test('a summit row holds the models as asked today and nothing else, and no pressure level is asked', async () => {
  const { status, rows, asked } = await run()
  assert.equal(status, 200)
  const [row, ...more] = rows.filter(r => r.city === 'Hoher Sonnblick')
  assert.ok(row && !more.length, 'one row for the summit whose station answered')
  assert.deepEqual([row.truth, row.truth_km, row.actual, row.shown], ['summit', 0, -7, -13])
  assert.deepEqual(row.errors, { ecmwf: -8, icon: -4 }, 'the models against the station; no entry that is not a source')
  assert.deepEqual(asked.filter(u => u.includes('hPa')), [], 'no request names a pressure level')
  assert.equal(asked.length, 1, 'one Open-Meteo request for the one summit')
  assert.match(asked[0], /elevation=3106&hourly=temperature_2m&/)
})
