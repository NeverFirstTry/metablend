// What counts as "answered" when our own Open-Meteo server answers (lib/open-meteo-own.js, pure). Owner,
// 2026-11-19: "before our server ever answers first, fix the empty-values problem" (a place outside the synced
// box came back 200 with empty values, and the switch took that as answered); 2026-11-29: the public service is
// the fallback "when our server is slow, down, or returns empty values for a model or hour", and "our server must
// never put blanks or zeros into the blend".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { askedModels, withModels, withoutParam, blankModels, nameSeries, mergeModels, hoursAhead, runState, insideBox, MODEL_FOLDERS, watchedParts } from './open-meteo-own.js'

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

// Owner, 2026-11-30: the stalled-sync check "only looks at the folders of the models in the open_meteo_self row,
// not every folder on the server. dwd_icon may stop updating after DWD's change on 30.11; a model that is not in
// the row must never raise an alarm." The folders each model reads come from Open-Meteo's own source; the status
// file below is the one our server wrote on 30 November 2026 at 13:00:01 UTC, unchanged.
const STATUS_1130 = JSON.parse(readFileSync(new URL('./__fixtures__/sync-status-2026-11-30.json', import.meta.url), 'utf8'))

test('every model id the site asks Open-Meteo for has its folders, except the two US models our server does not hold', async () => {
  const { OM_MODELS, CORE_MODELS } = await import('./outlook/models.js')
  const { MORE_MODELS } = await import('./weather.js')
  const { NOWCAST_MODELS } = await import('./nowcast.js')
  const ids = new Set([...OM_MODELS.map(m => m.model), ...CORE_MODELS, ...MORE_MODELS.map(m => m[1]), ...NOWCAST_MODELS.split(','), 'meteofrance_seamless'])
  const without = [...ids].filter(id => !MODEL_FOLDERS[id]).sort()
  assert.deepEqual(without, ['ncep_nbm_conus', 'ncep_rrfs_conus'])
})

test('the row\'s 17 models against the server\'s file of 30 November: every model has its folders there, only air quality is left unwatched', () => {
  const ROW = ['ecmwf_ifs025', 'icon_seamless', 'gfs_seamless', 'chmi_aladin_central_europe_2km', 'gem_seamless', 'jma_seamless', 'cma_grapes_global', 'ecmwf_aifs025_single', 'meteoswiss_icon_ch1', 'italia_meteo_arpae_icon_2i', 'knmi_harmonie_arome_europe', 'dmi_harmonie_arome_europe', 'meteofrance_seamless', 'best_match', 'icon_d2', 'meteofrance_arome_france_hd', 'metno_nordic']
  const { parts, unwatched, notInFile } = watchedParts(ROW, STATUS_1130.runs)
  assert.deepEqual([unwatched, notInFile], [[], []])
  const watched = new Set(parts.flat().filter(f => f in STATUS_1130.runs))
  assert.deepEqual(Object.keys(STATUS_1130.runs).filter(f => !watched.has(f)).sort(), ['cams_europe', 'cams_global'])
  // and with the file's own times, nothing is old
  const at = (STATUS_1130.written + 5 * 60) * 1000
  assert.deepEqual(parts.map(p => p.filter(f => f in STATUS_1130.runs)).filter(p => p.every(f => runState(STATUS_1130.runs[f], at).old)), [])
})

test('only the row\'s models: a folder of a model that is not in the row is never part of the check', () => {
  const { parts } = watchedParts(['ecmwf_ifs025'], STATUS_1130.runs)
  assert.deepEqual(parts, [['ecmwf_ifs025'], ['ecmwf_ifs025_ensemble']])
  assert.deepEqual(watchedParts([], STATUS_1130.runs).parts, [])
  assert.deepEqual(watchedParts(null, STATUS_1130.runs).parts, [])
})

test('DWD\'s two ways of storing one grid are one part: the regular folder and the native one, as fresh as the fresher', () => {
  const { parts } = watchedParts(['icon_seamless'], STATUS_1130.runs)
  assert.ok(parts.some(p => p.includes('dwd_icon') && p.includes('dwd_icon_global_native')), JSON.stringify(parts))
  assert.ok(parts.some(p => p.includes('dwd_icon_d2') && p.includes('dwd_icon_d2_native')))
  // two models that share a part judge it once
  const both = watchedParts(['icon_seamless', 'icon_d2', 'best_match'], STATUS_1130.runs).parts
  assert.equal(both.filter(p => p.includes('dwd_icon_d2')).length, 1)
  assert.equal(both.filter(p => p.includes('dwd_icon')).length, 1)
})

test('a model the table does not know is named, and a model with no folder in the file is named apart', () => {
  const { unwatched, notInFile } = watchedParts(['ecmwf_ifs025', 'some_new_model', 'ukmo_seamless'], { ecmwf_ifs025: {} })
  assert.deepEqual(unwatched, ['some_new_model', 'ukmo_seamless'])
  assert.deepEqual(notInFile, [])
  assert.deepEqual(watchedParts(['jma_seamless'], { ecmwf_ifs025: {} }).notInFile, ['jma_seamless'])
})

// Seen in production, 30 November: a request for several places (the weather along a route) gets a list, one answer
// per place, and the list was judged empty, so every route went to the public service whole after our server had
// answered (counted self-empty:route). Owner, 2026-11-30: "a list answer for several places is not empty".
test('an answer for several places is a list: answered when every place is, otherwise not answered as a whole', () => {
  const ROUTE = 'https://api.open-meteo.com/v1/forecast?latitude=47.07,47.08&longitude=12.69,12.70&hourly=temperature_2m,wind_speed_10m&models=ecmwf_ifs025,icon_d2&timezone=GMT'
  assert.deepEqual(blankModels(ROUTE, [both(), both()], NOW), [])
  const half = both()
  half.hourly.temperature_2m_icon_d2 = none(); half.hourly.wind_speed_10m_icon_d2 = none()
  assert.equal(blankModels(ROUTE, [both(), half], NOW), 'all', 'one place without a model: the list cannot be filled place by place')
  assert.equal(blankModels(ROUTE, [], NOW), 'all')
  assert.equal(blankModels(ROUTE, [both(), { error: true, reason: 'x' }], NOW), 'all')
  assert.equal(blankModels(ROUTE, [both(), null], NOW), 'all')
})

// Owner, 2026-11-30: "Hourly models: yes, a floor of 3 hours (max of twice the interval and 3 h)." On dev the 1-hour
// KNMI model crossed twice its interval at 2.0 hours while five other hourly folders stood at 1.1 to 1.8 hours.
test('a model that comes every hour is old after 3 hours, not 2; a 3-hourly model still after 6', () => {
  const at = (arrivedHoursAgo, everyH) => ({ last_run_initialisation_time: 1795975200, last_run_availability_time: 1795975200 + 3600, update_interval_seconds: everyH * 3600, _now: (1795975200 + 3600 + arrivedHoursAgo * 3600) * 1000 })
  const old = (h, every) => { const m = at(h, every); return runState(m, m._now).old }
  assert.equal(old(2.5, 1), false, 'KNMI 2.5 hours after its last run: within the floor')
  assert.equal(old(3.1, 1), true)
  assert.equal(old(1.5, 0.25), false, 'a 15-minute feed: the floor too')
  assert.equal(old(5.9, 3), false)
  assert.equal(old(6.1, 3), true, 'twice the interval where that is longer than 3 hours')
})

// From the home-server session, 1 December 2026: since 30 November Open-Meteo no longer updates dwd_icon, dwd_icon_eu,
// dwd_icon_d2 and dwd_icon_d2_15min; they continue as their native twins. Owner: "each old ICON folder counts as fresh
// when its native successor is fresh, so status never alarms on the four old ones." The file is our server's own of
// 1 December 2026, 13:40 UTC, unchanged (folder names and times only).
const STATUS_1201 = JSON.parse(readFileSync(new URL('./__fixtures__/sync-status-2026-12-01.json', import.meta.url), 'utf8'))
const SUCCESSOR = { dwd_icon: 'dwd_icon_global_native', dwd_icon_eu: 'dwd_icon_eu_native', dwd_icon_d2: 'dwd_icon_d2_native', dwd_icon_d2_15min: 'dwd_icon_d2_native_15min' }

test('DWD\'s four stopped folders (1 December): each is old alone, shares its part with its native successor, and no part of the row is old', async () => {
  const { AIR_QUALITY } = await import('./open-meteo-own.js')
  const at = (STATUS_1201.written + 5 * 60) * 1000
  for (const [old, native] of Object.entries(SUCCESSOR)) {
    assert.equal(runState(STATUS_1201.runs[old], at).old, true, `${old} stopped on 30 November`)
    assert.equal(runState(STATUS_1201.runs[native], at).old, false, `${native} carries on`)
    assert.ok(Object.values(MODEL_FOLDERS).flat().some(part => part.includes(old) && part.includes(native)), `${old} and ${native} are one part`)
  }
  const ROW = ['ecmwf_ifs025', 'icon_seamless', 'gfs_seamless', 'chmi_aladin_central_europe_2km', 'gem_seamless', 'jma_seamless', 'cma_grapes_global', 'ecmwf_aifs025_single', 'meteoswiss_icon_ch1', 'italia_meteo_arpae_icon_2i', 'knmi_harmonie_arome_europe', 'dmi_harmonie_arome_europe', 'meteofrance_seamless', 'best_match', 'icon_d2', 'meteofrance_arome_france_hd', 'metno_nordic']
  // the part is as fresh as the fresher of its folders, as the health check judges it
  const oldParts = models => watchedParts([...models, AIR_QUALITY], STATUS_1201.runs).parts
    .filter(part => part.filter(f => f in STATUS_1201.runs).map(f => runState(STATUS_1201.runs[f], at)).every(s => s.old))
  assert.deepEqual(oldParts(ROW), [], 'the row of 30 November')
  assert.deepEqual(oldParts(ROW.filter(m => m !== 'icon_seamless')), [], 'the row once icon_seamless is out of it')
})

// The check of the table against Open-Meteo's source at our server's version (1.8.0, read 2026-12-03) found two
// gaps. First: best_match reads ICON-EU and the ICON ensembles (rain probability) itself, and the table left them to
// icon_seamless's entry. Since icon_seamless left the row on 1 December, no model of the row watched those folders,
// while best_match, which is in the row, went on reading them. The row below is production's since that day.
const ROW_1201 = ['ecmwf_ifs025', 'gfs_seamless', 'chmi_aladin_central_europe_2km', 'gem_seamless', 'jma_seamless', 'cma_grapes_global', 'ecmwf_aifs025_single', 'meteoswiss_icon_ch1', 'italia_meteo_arpae_icon_2i', 'knmi_harmonie_arome_europe', 'dmi_harmonie_arome_europe', 'meteofrance_seamless', 'best_match', 'icon_d2', 'meteofrance_arome_france_hd', 'metno_nordic']

test('the row without icon_seamless: ICON-EU and the ICON ensembles stay watched, because best_match reads them', () => {
  const { parts, unwatched, notInFile } = watchedParts(ROW_1201, STATUS_1201.runs)
  assert.deepEqual([unwatched, notInFile], [[], []])
  const watched = new Set(parts.flat())
  for (const f of ['dwd_icon_eu_native', 'dwd_icon_global_eps_native', 'dwd_icon_eu_eps_native']) assert.ok(watched.has(f), `${f} is read by best_match`)
  // every folder our server keeps is read by a model of that row; air quality is added by the check itself
  assert.deepEqual(Object.keys(STATUS_1201.runs).filter(f => !watched.has(f)).sort(), ['cams_europe', 'cams_global'])
})

test('best_match alone names every folder it reads that our server keeps, whatever else is in the row', () => {
  const names = watchedParts(['best_match'], STATUS_1201.runs).parts.flat().sort()
  assert.deepEqual(names, [
    // everywhere: GFS, both ECMWF grids, ICON, and the three ensembles behind the rain probability
    'ncep_gfs013', 'ncep_gfs025', 'ecmwf_ifs025', 'ecmwf_ifs', 'dwd_icon', 'dwd_icon_global_native',
    'ncep_gefs05', 'ncep_gefs025', 'ecmwf_ifs025_ensemble', 'dwd_icon_eps', 'dwd_icon_global_eps_native', 'dwd_icon_eu_eps', 'dwd_icon_eu_eps_native',
    // by region, inside the box our sync covers: ICON-EU, ICON-D2 with its rapid update, MET Nordic, DMI, Météo-France
    'dwd_icon_eu', 'dwd_icon_eu_native', 'dwd_icon_d2', 'dwd_icon_d2_native', 'dwd_icon_d2_15min', 'dwd_icon_d2_native_15min', 'dwd_icon_d2_ruc_native', 'dwd_icon_d2_ruc_native_15min',
    'metno_nordic_pp', 'dmi_harmonie_arome_europe', 'meteofrance_arpege_europe', 'meteofrance_arome_france0025', 'meteofrance_arome_france_hd', 'meteofrance_arome_france0025_15min', 'meteofrance_arome_france_hd_15min',
  ].sort())
})

// Second: ICON-D2's rapid update is two data sets, one hourly and one in 15-minute steps. They are not one grid
// stored two ways, and the table had them as one part, so the fresher one hid a stall of the other.
test('ICON-D2\'s rapid update: the hourly and the 15-minute data are two parts, and one that stalls is seen', () => {
  const at = (STATUS_1201.written + 5 * 60) * 1000
  const oldParts = runs => watchedParts(['icon_d2'], runs).parts
    .filter(part => part.filter(f => f in runs).map(f => runState(runs[f], at)).every(s => s.old))
  assert.deepEqual(oldParts(STATUS_1201.runs), [], 'the file as the server wrote it')
  const stalled = f => ({ ...STATUS_1201.runs, [f]: { ...STATUS_1201.runs[f], last_run_initialisation_time: STATUS_1201.written - 8 * 3600, last_run_availability_time: STATUS_1201.written - 7 * 3600 } })
  assert.deepEqual(oldParts(stalled('dwd_icon_d2_ruc_native_15min')), [['dwd_icon_d2_ruc_native_15min']])
  assert.deepEqual(oldParts(stalled('dwd_icon_d2_ruc_native')), [['dwd_icon_d2_ruc_native']])
})

test('icon_d2\'s rain probability comes from the D2 ensemble: its folders are in the table, and not judged while our server does not keep them', () => {
  assert.ok(MODEL_FOLDERS.icon_d2.some(part => part.includes('dwd_icon_d2_eps') && part.includes('dwd_icon_d2_eps_native')))
  assert.equal(watchedParts(['icon_d2'], STATUS_1201.runs).parts.flat().some(f => f.includes('d2_eps')), false)
})

// 4 December 2026: the health answer said "13 hours ahead" and not whose hours they were (it was CMA GRAPES).
test('how far ahead each model reaches: its hours, the moment of its last value, and null where it has none for the current hour', async () => {
  const { reachByModel } = await import('./open-meteo-own.js')
  const json = answer({ temperature_2m_ecmwf_ifs025: full(), temperature_2m_icon_d2: [...Array(24).fill(1), ...Array(24).fill(null)] }) // NOW is 19:20: icon_d2 ends at 23:00
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=48.21&longitude=16.37&hourly=temperature_2m&models=ecmwf_ifs025,icon_d2,metno_nordic&timezone=GMT'
  assert.deepEqual(reachByModel(url, json, NOW, ['ecmwf_ifs025', 'icon_d2']), [
    { model: 'ecmwf_ifs025', hours: 28, lastMs: Date.parse('2026-11-30T23:00:00Z') },
    { model: 'icon_d2', hours: 4, lastMs: Date.parse('2026-11-29T23:00:00Z') },
  ])
  const ranOut = answer({ temperature_2m_ecmwf_ifs025: full(), temperature_2m_icon_d2: [...Array(10).fill(1), ...Array(38).fill(null)] })
  assert.deepEqual(reachByModel(url, ranOut, NOW, ['icon_d2']), [{ model: 'icon_d2', hours: null, lastMs: Date.parse('2026-11-29T09:00:00Z') }])
  const never = answer({ temperature_2m_ecmwf_ifs025: full(), temperature_2m_icon_d2: none() })
  assert.deepEqual(reachByModel(url, never, NOW, ['icon_d2']), [{ model: 'icon_d2', hours: null, lastMs: null }])
  assert.deepEqual(reachByModel(url, { hourly: {} }, NOW, ['icon_d2']), [], 'an answer without its hours says nothing')
})
