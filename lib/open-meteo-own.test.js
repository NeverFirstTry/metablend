// What counts as "answered" when our own Open-Meteo server answers (lib/open-meteo-own.js, pure). Owner,
// 2026-11-19: "before our server ever answers first, fix the empty-values problem" (a place outside the synced
// box came back 200 with empty values, and the switch took that as answered); 2026-11-29: the public service is
// the fallback "when our server is slow, down, or returns empty values for a model or hour", and "our server must
// never put blanks or zeros into the blend".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { askedModels, withModels, withoutParam, blankModels, nameSeries, mergeModels, hoursAhead, runState, insideBox } from './open-meteo-own.js'

const NOW = Date.parse('2026-11-29T19:20:00Z')
const axis = (n, from = '2026-11-29T00:00:00Z', stepMin = 60) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * stepMin * 60_000).toISOString().slice(0, 16))
const TWO = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&hourly=temperature_2m,wind_speed_10m&models=ecmwf_ifs025,icon_d2&timezone=GMT'
const full = (v = 3.2) => Array(48).fill(v), none = () => Array(48).fill(null)
const answer = (series, more = {}) => ({ utc_offset_seconds: 0, hourly: { time: axis(48), ...series }, ...more })
const both = () => answer({ temperature_2m_ecmwf_ifs025: full(), wind_speed_10m_ecmwf_ifs025: full(12), temperature_2m_icon_d2: full(2.9), wind_speed_10m_icon_d2: full(9) })

test('every model has values: nothing is left to ask', () => {
  assert.deepEqual(blankModels(TWO, both(), NOW), [])
})

test('a model without a single value is not answered; the model beside it is', () => {
  const a = { ...both() }
  a.hourly = { ...a.hourly, temperature_2m_icon_d2: none(), wind_speed_10m_icon_d2: none() }
  assert.deepEqual(blankModels(TWO, a, NOW), ['icon_d2'])
  // the same when its series are not in the answer at all
  const { temperature_2m_icon_d2, wind_speed_10m_icon_d2, ...rest } = both().hourly
  assert.ok(temperature_2m_icon_d2 && wind_speed_10m_icon_d2)
  assert.deepEqual(blankModels(TWO, { utc_offset_seconds: 0, hourly: rest }, NOW), ['icon_d2'])
})

test('values earlier in the day and none for the current hour: the data has run out, not answered', () => {
  const stale = [...Array(19).fill(4), ...Array(29).fill(null)] // hours 00 to 18; it is 19:20
  const a = both()
  a.hourly.temperature_2m_icon_d2 = stale; a.hourly.wind_speed_10m_icon_d2 = stale
  assert.deepEqual(blankModels(TWO, a, NOW), ['icon_d2'])
  // a model that simply ends later (a short-range model's last hour) is answered: that is its normal end
  const short = [...Array(30).fill(4), ...Array(18).fill(null)]
  a.hourly.temperature_2m_icon_d2 = short; a.hourly.wind_speed_10m_icon_d2 = short
  assert.deepEqual(blankModels(TWO, a, NOW), [])
  // one variable at the current hour is enough: a model without that variable is the normal case (rain chance)
  a.hourly.wind_speed_10m_icon_d2 = none()
  assert.deepEqual(blankModels(TWO, a, NOW), [])
})

test('zero is a value: a dry model is answered', () => {
  const a = both()
  a.hourly.temperature_2m_icon_d2 = full(0); a.hourly.wind_speed_10m_icon_d2 = full(0)
  assert.deepEqual(blankModels(TWO, a, NOW), [])
})

test('no model answered: the whole request is not answered', () => {
  assert.equal(blankModels(TWO, answer({ temperature_2m_ecmwf_ifs025: none(), temperature_2m_icon_d2: none() }), NOW), 'all')
  assert.equal(blankModels(TWO, { hourly: {} }, NOW), 'all')
  assert.equal(blankModels(TWO, null, NOW), 'all')
  assert.equal(blankModels(TWO, { error: true, reason: 'No data is available for this location' }, NOW), 'all')
})

test('one model, or none named: plain names, judged as a whole', () => {
  const one = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&hourly=temperature_2m&models=icon_d2&timezone=GMT'
  assert.deepEqual(blankModels(one, answer({ temperature_2m: full() }), NOW), [])
  assert.equal(blankModels(one, answer({ temperature_2m: none() }), NOW), 'all')
  const now = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&current=temperature_2m,windspeed_10m&timezone=auto'
  assert.deepEqual(blankModels(now, { current: { time: '2026-11-29T19:15', interval: 900, temperature_2m: -1.4, windspeed_10m: 7 } }, NOW), [])
  assert.equal(blankModels(now, { current: { time: '2026-11-29T19:15', interval: 900, temperature_2m: null, windspeed_10m: null } }, NOW), 'all')
  assert.equal(blankModels(now, {}, NOW), 'all')
  // two blocks asked: both must hold something
  const uv = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&current=uv_index&daily=uv_index_max&timezone=auto'
  assert.equal(blankModels(uv, { current: { uv_index: 0 }, daily: { time: ['2026-11-29'], uv_index_max: [null] } }, NOW), 'all')
  assert.deepEqual(blankModels(uv, { current: { uv_index: 0 }, daily: { time: ['2026-11-29'], uv_index_max: [1.2] } }, NOW), [])
})

test('the first step alone (the forecast\'s "now" requests): blank is not answered', () => {
  const now = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&minutely_15=temperature_2m,wind_speed_10m&models=ecmwf_ifs025,icon_seamless&forecast_minutely_15=1&timezone=GMT'
  const a = { utc_offset_seconds: 0, minutely_15: { time: ['2026-11-29T19:15'], temperature_2m_ecmwf_ifs025: [1.1], wind_speed_10m_ecmwf_ifs025: [5], temperature_2m_icon_seamless: [null], wind_speed_10m_icon_seamless: [null] } }
  assert.deepEqual(blankModels(now, a, NOW), ['icon_seamless'])
})

test('the place\'s own clock: the offset says which step is now', () => {
  // Sydney, UTC+11: 19:20 UTC is 06:20 on the 30th; the axis starts at local midnight of the 30th
  const a = { utc_offset_seconds: 39600, hourly: { time: axis(24, '2026-11-30T00:00:00Z'), temperature_2m_ecmwf_ifs025: Array(24).fill(21), wind_speed_10m_ecmwf_ifs025: Array(24).fill(9),
    temperature_2m_icon_d2: [...Array(6).fill(20), ...Array(18).fill(null)], wind_speed_10m_icon_d2: Array(24).fill(null) } }
  assert.deepEqual(blankModels(TWO, a, NOW), ['icon_d2'], 'values until 05:00 local, none at 06:00')
  a.hourly.temperature_2m_icon_d2 = [...Array(7).fill(20), ...Array(17).fill(null)]
  assert.deepEqual(blankModels(TWO, a, NOW), [])
})

test('a day that does not hold now (a planned hike next week, yesterday): any value counts', () => {
  const next = { utc_offset_seconds: 0, hourly: { time: axis(24, '2026-12-05T00:00:00Z'), temperature_2m_ecmwf_ifs025: Array(24).fill(1), temperature_2m_icon_d2: [null, 2, ...Array(22).fill(null)] } }
  assert.deepEqual(blankModels(TWO, next, NOW), [])
  const daily = 'https://api.open-meteo.com/v1/forecast?latitude=47.07&longitude=12.69&daily=temperature_2m_max&models=ecmwf_ifs025,icon_d2&timezone=GMT'
  assert.deepEqual(blankModels(daily, { daily: { time: ['2026-11-29', '2026-11-30'], temperature_2m_max_ecmwf_ifs025: [4, 5], temperature_2m_max_icon_d2: [null, null] } }, NOW), ['icon_d2'])
})

test('heights: every point needs one', () => {
  const h = 'https://api.open-meteo.com/v1/elevation?latitude=47.07,47.1&longitude=12.69,12.7'
  assert.deepEqual(blankModels(h, { elevation: [3650, 2100] }, NOW), [])
  assert.equal(blankModels(h, { elevation: [3650, null] }, NOW), 'all')
  assert.equal(blankModels(h, {}, NOW), 'all')
})

test('the public service\'s series for the missing models go into our answer; one model\'s plain names get its name', () => {
  const own = both()
  own.hourly.temperature_2m_icon_d2 = none(); own.hourly.wind_speed_10m_icon_d2 = none()
  const one = answer({ temperature_2m: full(2.5), wind_speed_10m: full(8) }) // asked for icon_d2 alone
  assert.equal(mergeModels(TWO, own, one, ['icon_d2']), true)
  assert.equal(own.hourly.temperature_2m_icon_d2[0], 2.5)
  assert.equal(own.hourly.wind_speed_10m_icon_d2[0], 8)
  assert.equal(own.hourly.temperature_2m_ecmwf_ifs025[0], 3.2, 'ours stays')
  assert.equal(own.hourly.temperature_2m, undefined)
  // several models: the names come with the model already
  const three = TWO.replace('ecmwf_ifs025,icon_d2', 'ecmwf_ifs025,icon_d2,gfs_seamless')
  const mine = answer({ temperature_2m_ecmwf_ifs025: full(), wind_speed_10m_ecmwf_ifs025: full() })
  const two = answer({ temperature_2m_icon_d2: full(1), wind_speed_10m_icon_d2: full(2), temperature_2m_gfs_seamless: full(3), wind_speed_10m_gfs_seamless: full(4) })
  assert.equal(mergeModels(three, mine, two, ['icon_d2', 'gfs_seamless']), true)
  assert.deepEqual([mine.hourly.temperature_2m_icon_d2[5], mine.hourly.wind_speed_10m_gfs_seamless[5]], [1, 4])
  // a variable the public service has no series for stays without values, at the answer's length
  const thin = answer({ temperature_2m: full(2.5) })
  const again = both()
  assert.equal(mergeModels(TWO, again, thin, ['icon_d2']), true)
  assert.deepEqual(again.hourly.wind_speed_10m_icon_d2, none())
})

test('other hours than ours: nothing is mixed', () => {
  const own = both(), before = JSON.stringify(own)
  const shifted = { utc_offset_seconds: 0, hourly: { time: axis(48, '2026-11-29T01:00:00Z'), temperature_2m: full(9), wind_speed_10m: full(9) } }
  assert.equal(mergeModels(TWO, own, shifted, ['icon_d2']), false)
  assert.equal(JSON.stringify(own), before)
  assert.equal(mergeModels(TWO, both(), { hourly: { time: axis(24), temperature_2m: Array(24).fill(1) } }, ['icon_d2']), false, 'another length')
  assert.equal(mergeModels(TWO, both(), null, ['icon_d2']), false)
})

test('an answer for one model, asked as part of a request for several, gets the model\'s name on its series', () => {
  const a = answer({ temperature_2m: full(1), wind_speed_10m: full(2) }, { hourly_units: { time: 'iso8601', temperature_2m: '°C' } })
  nameSeries(TWO, a, 'ecmwf_ifs025')
  assert.deepEqual(Object.keys(a.hourly).sort(), ['temperature_2m_ecmwf_ifs025', 'time', 'wind_speed_10m_ecmwf_ifs025'])
  assert.equal(a.hourly.time.length, 48)
})

test('the request, narrowed: its models replaced, a part left out, nothing else touched', () => {
  assert.deepEqual(askedModels(TWO), ['ecmwf_ifs025', 'icon_d2'])
  assert.deepEqual(askedModels('https://api.open-meteo.com/v1/forecast?latitude=1&longitude=2&current=temperature_2m'), [])
  assert.equal(withModels(TWO, ['icon_d2']), TWO.replace('ecmwf_ifs025,icon_d2', 'icon_d2'))
  const c = 'https://api.open-meteo.com/v1/forecast?latitude=1&longitude=2&current=temperature_2m&hourly=temperature_2m&models=a,b'
  assert.equal(withoutParam(c, 'current'), 'https://api.open-meteo.com/v1/forecast?latitude=1&longitude=2&hourly=temperature_2m&models=a,b')
  assert.equal(withoutParam('https://x.example/v1/forecast?current=t&models=a,b', 'current'), 'https://x.example/v1/forecast?models=a,b')
  assert.equal(withoutParam(TWO, 'current'), TWO)
})

test('how far ahead the server\'s data reaches: the model that ends first', () => {
  const a = both()
  a.hourly.temperature_2m_icon_d2 = [...Array(30).fill(4), ...Array(18).fill(null)] // last value 29:00 = the 30th, 05:00
  a.hourly.wind_speed_10m_icon_d2 = none()
  assert.equal(hoursAhead(TWO, a, NOW), 10, 'from the current hour (19:00) to 05:00')
  assert.equal(hoursAhead(TWO, both(), NOW), 28)
  assert.equal(hoursAhead(TWO, answer({}), NOW), null)
})

// Owner, 2026-11-29: "the health check should also catch a stalled sync within hours, not ~42. Use the server's
// per-model run metadata (last run initialisation time) and return 503 when a listed model's latest run is older
// than about twice its normal update interval." The file is data/<folder>/static/meta.json; the numbers below
// are the public service's own files of 29 November 2026, 20:42 UTC.
test('a run is too old when no newer one has arrived for twice the model\'s own interval', () => {
  const iconD2 = { last_run_initialisation_time: 1795975200, last_run_availability_time: 1795980271, update_interval_seconds: 10800 }
  const after = h => (iconD2.last_run_availability_time + h * 3600) * 1000 // h hours after that run arrived
  assert.deepEqual(runState(iconD2, after(1.3)), { old: false, hours: 1.3, every: 3, run: '2026-11-29T18:00:00.000Z' })
  assert.equal(runState(iconD2, after(3.5)).old, false, 'the next run is a little late: no alarm')
  assert.equal(runState(iconD2, after(6)).old, false)
  assert.deepEqual(runState(iconD2, after(6.1)), { old: true, hours: 6.1, every: 3, run: '2026-11-29T18:00:00.000Z' })
})

test('the clock starts when the run arrived, not when it began: ECMWF takes 7.8 hours to arrive and comes every 6', () => {
  // counted from the run's beginning it would be "older than twice its interval" for two hours of every cycle
  const ecmwf = { last_run_initialisation_time: 1795953600, last_run_availability_time: 1795981700, update_interval_seconds: 21600 }
  const justBeforeTheNext = (ecmwf.last_run_availability_time + 5.9 * 3600) * 1000
  assert.ok((justBeforeTheNext / 1000 - ecmwf.last_run_initialisation_time) / 3600 > 12, 'its beginning is 13.7 hours back')
  assert.equal(runState(ecmwf, justBeforeTheNext).old, false)
  assert.equal(runState(ecmwf, (ecmwf.last_run_availability_time + 12.5 * 3600) * 1000).old, true)
})

test('a file without its times cannot be judged', () => {
  for (const meta of [null, undefined, 'not found', {}, { last_run_availability_time: 1795980271 }, { update_interval_seconds: 10800 }, { last_run_availability_time: 0, update_interval_seconds: 10800 }]) {
    assert.equal(runState(meta, NOW), null, JSON.stringify(meta))
  }
})

// Seen on the real servers, 2026-11-29: asked for several models at a place only one of them covers, Open-Meteo
// leaves the others out and names the one model's series plainly ("temperature_2m"), as in an answer for a
// single model. The answer does not say which model that is.
test('several models asked and plain series names in the answer: whose they are cannot be told', () => {
  const plain = answer({ temperature_2m: full(4), wind_speed_10m: full(6) })
  // from our server: nothing can be taken model by model, the whole request goes to the public service
  assert.equal(blankModels(TWO, plain, NOW), 'all')
  // from the public service, for two missing models: nothing is mixed in
  const three = TWO.replace('ecmwf_ifs025,icon_d2', 'ecmwf_ifs025,icon_d2,gfs_seamless')
  const mine = answer({ temperature_2m_ecmwf_ifs025: full(), wind_speed_10m_ecmwf_ifs025: full() }), before = JSON.stringify(mine)
  assert.equal(mergeModels(three, mine, plain, ['icon_d2', 'gfs_seamless']), false)
  assert.equal(JSON.stringify(mine), before)
})

test('how far ahead, for some of the asked models only (a regional model that is not in the answer does not count)', () => {
  const a = answer({ temperature_2m_ecmwf_ifs025: full(), wind_speed_10m_ecmwf_ifs025: full() }) // icon_d2 not in the answer
  assert.equal(hoursAhead(TWO, a, NOW), null)
  assert.equal(hoursAhead(TWO, a, NOW, ['ecmwf_ifs025']), 28)
  assert.equal(hoursAhead(TWO, a, NOW, []), null)
})

// Owner, 2026-11-29: "The sync uses --bounding-box 34,-25,72,45 (lat1,lon1,lat2,lon2) ... use the box as given
// and send everything outside straight to the public service without counting failures."
test('inside the box the sync covers: every place of the request, edges included', () => {
  const BOX = [34, -25, 72, 45]
  const at = (lat, lon) => `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m`
  assert.equal(insideBox(at(48.21, 16.37), BOX), true, 'Vienna')
  assert.equal(insideBox(at(40.71, -74.01), BOX), false, 'New York')
  assert.equal(insideBox(at(34, -25), BOX), true)
  assert.equal(insideBox(at(72, 45), BOX), true)
  assert.equal(insideBox(at(33.99, 10), BOX), false)
  assert.equal(insideBox(at(50, 45.01), BOX), false)
  // several places in one request (a route's points): all of them, or the request is not ours
  assert.equal(insideBox(at('47.1,47.2,47.3', '12.6,12.7,12.8'), BOX), true)
  assert.equal(insideBox(at('47.1,33.2,47.3', '12.6,12.7,12.8'), BOX), false)
  assert.equal(insideBox(at('47.1,47.2', '12.6'), BOX), false, 'places that do not pair up')
  assert.equal(insideBox(at('north', 12), BOX), false)
  // no box, or a request without a place: nothing to keep out
  assert.equal(insideBox(at(40.71, -74.01), null), true)
  assert.equal(insideBox('https://api.open-meteo.com/v1/forecast?current=temperature_2m', BOX), true)
})
