// GET /api/health/meteo: our own Open-Meteo server has an address of its own for an outside monitor (owner,
// 2026-11-29: "our server's state visible in /api/health/db or a new check, so UptimeRobot can watch it"; and
// 2026-11-20: an alarm never fails /api/health). 200 while the server answers one small question with a value
// for the current hour from every model it is meant to hold and its data reaches some hours on; 503 otherwise.
// The route is called for real, our server and the database faked.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seen, reset, answerWith, json } from './test-route-fakes.js'

const { GET } = await import('../app/api/health/meteo/route.js')
const { resetSelf } = await import('./open-meteo.js')
const SELF = 'https://weather.example.net'
const NOW = Date.parse('2026-11-29T19:20:00Z')
// the route keeps its answer a minute per server: every test starts ten minutes after the one before
const clock = (t, n) => t.mock.timers.enable({ apis: ['Date'], now: NOW + n * 600_000 })
const ask = (ip = '203.0.113.91') => GET(new Request('https://metablend.app/api/health/meteo', { headers: { 'x-forwarded-for': ip } }))
const hours = Array.from({ length: 48 }, (_, i) => new Date(Date.parse('2026-11-29T00:00:00Z') + i * 3_600_000).toISOString().slice(0, 16))
const series = values => ({ utc_offset_seconds: 0, hourly: { time: hours, ...values } })
// the database's row and our server's answer for one test
function net({ row = { on: true, models: ['icon_seamless', 'ecmwf_ifs025'] }, self, pub = () => undefined }) {
  reset(); resetSelf()
  answerWith(call => (call.url.includes('/rest/v1/settings') ? json(row ? [{ value: row }] : [])
    : call.url.startsWith(SELF) ? self(call) : call.url.startsWith('https://api.open-meteo.com/') ? pub(call) : undefined))
}
const toSelf = () => seen.filter(c => c.url.startsWith(SELF))
const withAddress = async fn => { process.env.OPEN_METEO_SELF = SELF; try { await fn() } finally { delete process.env.OPEN_METEO_SELF } }

test('no address set: 200, nothing to watch yet, and nothing is asked', async t => {
  clock(t, 0); net({ self: () => json({}) })
  delete process.env.OPEN_METEO_SELF
  const res = await ask()
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await res.json(), { ok: true, set: false, answering: false, checked: '2026-11-29T19:20:00.000Z' })
  assert.equal(seen.filter(c => !c.url.includes('/rest/v1/')).length, 0)
})

test('every model it holds has the current hour and a day ahead: 200, with what was seen and nothing about where the server is', async t => {
  clock(t, 1)
  await withAddress(async () => {
    net({ self: () => json(series({ temperature_2m_icon_seamless: Array(48).fill(2), temperature_2m_ecmwf_ifs025: Array(48).fill(3) })) })
    const res = await ask()
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.deepEqual({ ...body, ms: 0 }, { ok: true, set: true, answering: true, state: 'ok', status: 200, ms: 0, models: 2, withoutValues: [], notAtProbePlace: [], hoursAhead: 28, box: null, checked: '2026-11-29T19:30:00.000Z' })
    assert.equal(toSelf().length, 1)
    assert.match(toSelf()[0].url, /^https:\/\/weather\.example\.net\/v1\/forecast\?latitude=48\.21&longitude=16\.37&hourly=temperature_2m&forecast_days=2&timezone=GMT&models=icon_seamless,ecmwf_ifs025$/)
    assert.doesNotMatch(JSON.stringify(body), /example|weather\./, 'the address is not in the answer')
  })
})

test('switched off, the server is watched all the same; "answering" says which it is', async t => {
  clock(t, 2)
  await withAddress(async () => {
    net({ row: { on: false, models: ['icon_seamless'] }, self: () => json(series({ temperature_2m: Array(48).fill(2) })) })
    const body = await (await ask()).json()
    assert.deepEqual([body.ok, body.answering, body.state, body.models], [true, false, 'ok', 1])
  })
})

test('a model without values: 503 and its name', async t => {
  clock(t, 3)
  await withAddress(async () => {
    net({ self: () => json(series({ temperature_2m_icon_seamless: Array(48).fill(2), temperature_2m_ecmwf_ifs025: Array(48).fill(null) })) })
    const res = await ask()
    assert.equal(res.status, 503)
    const body = await res.json()
    assert.deepEqual([body.ok, body.state, body.withoutValues], [false, 'models without values', ['ecmwf_ifs025']])
  })
})

test('the sync has stopped and the data is running out: 503 before the current hour is empty', async t => {
  clock(t, 4) // 20:00
  await withAddress(async () => {
    const ending = [...Array(24).fill(2), ...Array(24).fill(null)] // the last value is for 23:00, three hours on
    net({ self: () => json(series({ temperature_2m_icon_seamless: ending, temperature_2m_ecmwf_ifs025: Array(48).fill(3) })) })
    const res = await ask()
    assert.equal(res.status, 503)
    const body = await res.json()
    assert.deepEqual([body.state, body.hoursAhead, body.withoutValues], ['data running out', 3, []])
  })
})

test('no answer, a refusal, an answer without values: 503, and no error text from the network', async t => {
  await withAddress(async () => {
    clock(t, 5); net({ self: () => { throw new TypeError('fetch failed: getaddrinfo ENOTFOUND weather.example.net') } })
    let res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.status], [503, 'no answer', 0])
    assert.doesNotMatch(JSON.stringify(body), /example|ENOTFOUND/)
    t.mock.timers.setTime(NOW + 6 * 600_000); net({ self: () => new Response('forbidden', { status: 403 }) })
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.status], [503, 'no answer', 403])
    t.mock.timers.setTime(NOW + 7 * 600_000); net({ self: () => json(series({ temperature_2m_icon_seamless: Array(48).fill(null), temperature_2m_ecmwf_ifs025: Array(48).fill(null) })) })
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.withoutValues], [503, 'no values', null])
  })
})

test('the row cannot be read: the server is still watched, without a list of models', async t => {
  clock(t, 8)
  await withAddress(async () => {
    reset(); resetSelf()
    answerWith(call => (call.url.includes('/rest/v1/settings') ? json({ message: 'no table' }, 404) : call.url.startsWith(SELF) ? json(series({ temperature_2m: Array(48).fill(1) })) : undefined))
    const body = await (await ask()).json()
    assert.deepEqual([body.ok, body.answering, body.models, body.state], [true, false, null, 'ok'])
    assert.doesNotMatch(toSelf()[0].url, /models=/)
  })
})

test('many at once, or again within the minute: one question to our server (the address is public; the home line is not)', async t => {
  clock(t, 9)
  await withAddress(async () => {
    net({ self: () => json(series({ temperature_2m_icon_seamless: Array(48).fill(2), temperature_2m_ecmwf_ifs025: Array(48).fill(3) })) })
    const all = await Promise.all([ask(), ask('198.51.100.7'), ask('198.51.100.8'), ask(), ask()])
    assert.deepEqual(all.map(r => r.status), [200, 200, 200, 200, 200])
    assert.equal(toSelf().length, 1, 'five at once share one question')
    await ask(); await ask()
    assert.equal(toSelf().length, 1)
    t.mock.timers.setTime(NOW + 9 * 600_000 + 61_000)
    await ask()
    assert.equal(toSelf().length, 2, 'a minute later it is asked again')
  })
})

// ── a stalled sync, within hours ──────────────────────────────────────────────────────────────
// Owner, 2026-11-29: "the health check should also catch a stalled sync within hours, not ~42 ... return 503 when
// a listed model's latest run is older than about twice its normal update interval." The server's image does not
// serve its run files, and opening its raw data route for them is not wanted, so (owner, the same evening): "a
// small status file the server writes by cron (model, latest run arrived at), served read-only through the same
// tunnel and token". The file, /sync-status.json:
//   { "written": <unix seconds>, "runs": { "<data folder>": { "last_run_initialisation_time": s,
//     "last_run_availability_time": s, "update_interval_seconds": s }, ... } }
// that is, when the file was written and, per folder, the three numbers of the folder's own
// data/<folder>/static/meta.json. The row's "status": true makes the health check read it.
// Owner, 2026-11-30: the check "only looks at the folders of the models in the open_meteo_self row, not every
// folder on the server ... a model that is not in the row must never raise an alarm. Alarm if the file is older
// than 30 minutes." Which folders a model reads: lib/open-meteo-own.js MODEL_FOLDERS.
const WATCHED = { on: true, models: ['icon_seamless', 'ecmwf_ifs025'], status: true }
const good = () => json(series({ temperature_2m_icon_seamless: Array(48).fill(2), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }))
// a folder's entry: its run began `began` hours ago and arrived `arrived` hours ago; the model comes every `every` hours
const meta = (began, arrived, every) => ({ last_run_initialisation_time: Math.round(Date.now() / 1000 - began * 3600), last_run_availability_time: Math.round(Date.now() / 1000 - arrived * 3600), update_interval_seconds: every * 3600 })
// our server: the forecast question, and the status file written `minutes` ago with these folders (null: no such file)
const server = (runs, minutes = 2) => call => (!call.url.endsWith('/sync-status.json') ? good()
  : runs === null ? new Response('not found', { status: 404 }) : json({ written: Math.round(Date.now() / 1000 - minutes * 60), runs }))
// the public service's own run files (a folder not in the map: 404)
const publicFiles = map => call => {
  const folder = call.url.match(/\/data\/([^/]+)\/static\/meta\.json$/)?.[1]
  return folder !== undefined && folder in map ? json(map[folder]) : new Response('not found', { status: 404 })
}
const besideTheForecast = host => seen.filter(c => c.url.startsWith(host) && !c.url.includes('/v1/forecast')).map(c => c.url.slice(host.length))
// what the answer says about runs when the check found nothing to say
const NOTHING = { old: [], unreadable: [], lateAtSource: [], notInFile: [], unwatched: [] }
// made inside a test, after its clock is set: the times count back from "now"
// the air-quality folders, as on 30 November: our server answers air quality whatever the row's models (owner, 2026-11-30)
const air = () => ({ cams_europe: meta(13, 11, 24), cams_global: meta(14, 4, 12) })
const fresh = () => ({ ...air(), dwd_icon_d2: meta(2.7, 1.3, 3), ecmwf_ifs025: meta(12.8, 5, 6) })
const stalled = () => ({ ...air(), dwd_icon_d2: meta(8, 6.5, 3), ecmwf_ifs025: meta(12.8, 5, 6) }) // ICON-D2 comes every 3 hours; ours arrived 6.5 hours ago

test('every folder of the row\'s models has a run that arrived within twice its interval: 200, one small file read, the public service not asked', async t => {
  clock(t, 10)
  await withAddress(async () => {
    net({ row: WATCHED, self: server(fresh()) })
    const res = await ask(), body = await res.json()
    assert.equal(res.status, 200)
    assert.deepEqual([body.state, body.runs], ['ok', { file: 'ok', watched: 4, ...NOTHING }])
    assert.deepEqual(besideTheForecast(SELF), ['/sync-status.json'])
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), [])
  })
})

test('folders of models that are not in the row are never looked at, however old: 200, and the public service is not asked about them', async t => {
  clock(t, 11)
  await withAddress(async () => {
    // JMA, GFS, MET Nordic and the air quality are on the server but not in this row
    net({ row: WATCHED, self: server({ ...fresh(), jma_gsm: meta(40, 30, 6), ncep_gfs013: meta(40, 30, 6), metno_nordic_pp: meta(9, 8, 1), ncep_gefs05: meta(90, 80, 6), 'Icon-D2': { note: 'no times' } }), pub: publicFiles({ jma_gsm: meta(2, 1, 6) }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [200, 'ok', { file: 'ok', watched: 4, ...NOTHING }])
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), [])
  })
})

test('DWD stops its regular grid (30 November): the native folder of the same grid carries it, no alarm; both old is the alarm', async t => {
  clock(t, 12)
  await withAddress(async () => {
    const row = WATCHED
    net({ row, self: server({ ...fresh(), dwd_icon: meta(26, 20, 6), dwd_icon_global_native: meta(5, 2, 6) }) })
    let res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [200, 'ok', { file: 'ok', watched: 5, ...NOTHING }], 'the regular grid is 20 hours old and does not count')
    t.mock.timers.setTime(NOW + 12 * 600_000 + 61_000)
    net({ row, self: server({ ...fresh(), dwd_icon: meta(26, 20, 6), dwd_icon_global_native: meta(20, 14, 6) }), pub: publicFiles({ dwd_icon_global_native: meta(6, 3, 6) }) })
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.old], [503, 'runs too old', ['dwd_icon_global_native']], 'the fresher of the two is named')
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), ['/data/dwd_icon_global_native/static/meta.json'])
  })
})

test('the sync has stalled: a folder of a row model arrived more than twice its interval ago and the public service has a newer run: 503 within hours', async t => {
  clock(t, 13)
  await withAddress(async () => {
    // the forecast question is still answered in full: without the status file this would be a 200 for another day and a half
    net({ row: WATCHED, self: server(stalled()), pub: publicFiles({ dwd_icon_d2: meta(2, 0.6, 3) }) })
    const res = await ask(), body = await res.json()
    assert.equal(res.status, 503)
    assert.deepEqual([body.ok, body.state, body.runs, body.withoutValues], [false, 'runs too old', { file: 'ok', watched: 4, ...NOTHING, old: ['dwd_icon_d2'] }, []])
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), ['/data/dwd_icon_d2/static/meta.json'], 'only the folder in question')
  })
})

test('the model is late at its source (the public service has no newer run either): not our sync, 200, and said so', async t => {
  clock(t, 14)
  await withAddress(async () => {
    const late = meta(18, 12.6, 6) // as GFS on 29 November 2026: 9.3 hours without a new run at 20:42 UTC
    net({ row: { ...WATCHED, models: ['icon_seamless', 'ecmwf_ifs025', 'gfs_seamless'] }, self: server({ ...fresh(), ncep_gfs013: late }), pub: publicFiles({ ncep_gfs013: late }) })
    const res = await ask(), body = await res.json()
    assert.equal(res.status, 200)
    assert.deepEqual([body.state, body.runs], ['ok', { file: 'ok', watched: 5, ...NOTHING, lateAtSource: ['ncep_gfs013'] }])
  })
})

test('an old run and no word from the public service about it: 503, an old run is not excused by silence', async t => {
  clock(t, 15)
  await withAddress(async () => {
    net({ row: WATCHED, self: server(stalled()), pub: () => new Response('busy', { status: 503 }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.old], [503, 'runs too old', ['dwd_icon_d2']])
  })
})

test('a status file that is not there, is older than 30 minutes (the cron has stopped), or lists nothing: 503, never "all is well"', async t => {
  await withAddress(async () => {
    clock(t, 16); net({ row: WATCHED, self: server(null) })
    let res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [503, 'run times unreadable', { file: 'not readable', watched: 0, ...NOTHING }])
    t.mock.timers.setTime(NOW + 17 * 600_000); net({ row: WATCHED, self: server(fresh(), 31) }) // written 31 minutes ago
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.file], [503, 'run times unreadable', 'old'])
    t.mock.timers.setTime(NOW + 18 * 600_000); net({ row: WATCHED, self: server(fresh(), 29) }) // 29 minutes: still fresh
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.runs.file], [200, 'ok'])
    t.mock.timers.setTime(NOW + 19 * 600_000); net({ row: WATCHED, self: server({}) })
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.file], [503, 'run times unreadable', 'empty'])
    t.mock.timers.setTime(NOW + 20 * 600_000); net({ row: WATCHED, self: call => (call.url.endsWith('/sync-status.json') ? json({ runs: fresh() }) : good()) })
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.runs.file], [503, 'old'], 'a file that does not say when it was written')
  })
})

test('a row model\'s folder without its times: 503; a row model with no folder in the file at all: 503 and named', async t => {
  clock(t, 21)
  await withAddress(async () => {
    net({ row: WATCHED, self: server({ ...air(), dwd_icon_d2: meta(2.7, 1.3, 3), ecmwf_ifs025: { note: 'no times' } }), pub: publicFiles({}) })
    let res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [503, 'run times unreadable', { file: 'ok', watched: 4, ...NOTHING, unreadable: ['ecmwf_ifs025'] }])
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), [])
    t.mock.timers.setTime(NOW + 21 * 600_000 + 61_000)
    net({ row: WATCHED, self: server({ ...air(), dwd_icon_d2: meta(2.7, 1.3, 3) }) })
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [503, 'run times unreadable', { file: 'ok', watched: 3, ...NOTHING, notInFile: ['ecmwf_ifs025'] }])
  })
})

test('a row model the check has no folders for is named and raises no alarm', async t => {
  clock(t, 22)
  await withAddress(async () => {
    net({ row: { ...WATCHED, models: ['icon_seamless', 'ecmwf_ifs025', 'ukmo_seamless'] }, self: server(fresh()) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [200, 'ok', { file: 'ok', watched: 4, ...NOTHING, unwatched: ['ukmo_seamless'] }])
  })
})

test('with the public service switched off it is not asked about an old run either: old is old', async t => {
  clock(t, 23)
  await withAddress(async () => {
    process.env.OPEN_METEO_PUBLIC = 'off'
    try {
      net({ row: WATCHED, self: server(stalled()), pub: publicFiles({ dwd_icon_d2: meta(8, 6.5, 3) }) })
      const res = await ask(), body = await res.json()
      assert.deepEqual([res.status, body.state, body.runs.old], [503, 'runs too old', ['dwd_icon_d2']])
      assert.equal(seen.filter(c => c.url.startsWith('https://api.open-meteo.com/')).length, 0)
    } finally { delete process.env.OPEN_METEO_PUBLIC }
  })
})

test('our server does not answer at all: the status file is not asked for either', async t => {
  clock(t, 24)
  await withAddress(async () => {
    net({ row: WATCHED, self: () => new Response('bad gateway', { status: 502 }) })
    const body = await (await ask()).json()
    assert.deepEqual([body.state, body.runs], ['no answer', undefined])
    assert.equal(toSelf().length, 1)
  })
})

test('the row does not ask for the status file: it is not read, and nothing about runs is in the answer', async t => {
  clock(t, 25)
  await withAddress(async () => {
    net({ row: { on: true, models: ['icon_seamless', 'ecmwf_ifs025'] }, self: server(stalled()) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [200, 'ok', undefined])
    assert.deepEqual(besideTheForecast(SELF), [])
  })
})

// Seen on the real server, 2026-11-29: of the 17 models the site uses, two do not cover Vienna (AROME France HD,
// MET Nordic) and are simply not in the answer. That is the model's area, not a fault of our server.
test('a regional model that does not cover the place asked is not in the answer: no alarm, and it is named', async t => {
  clock(t, 30)
  await withAddress(async () => {
    net({ row: { on: true, models: ['icon_seamless', 'ecmwf_ifs025', 'metno_nordic'] }, self: () => json(series({ temperature_2m_icon_seamless: Array(48).fill(2), temperature_2m_ecmwf_ifs025: Array(48).fill(3) })) })
    const res = await ask(), body = await res.json()
    assert.equal(res.status, 200)
    assert.deepEqual([body.state, body.models, body.withoutValues, body.notAtProbePlace, body.hoursAhead], ['ok', 3, [], ['metno_nordic'], 23]) // at 00:20 UTC of the second day, to 23:00
  })
})

test('a model that is in the answer and has no value for the current hour is the alarm, beside one that is not in it', async t => {
  clock(t, 31)
  await withAddress(async () => {
    const ranOut = [...Array(10).fill(2), ...Array(38).fill(null)]
    net({ row: { on: true, models: ['icon_seamless', 'ecmwf_ifs025', 'metno_nordic'] }, self: () => json(series({ temperature_2m_icon_seamless: ranOut, temperature_2m_ecmwf_ifs025: Array(48).fill(3) })) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.withoutValues, body.notAtProbePlace], [503, 'models without values', ['icon_seamless'], ['metno_nordic']])
  })
})

// The address is public, and during a stall every check would ask the public service about every old folder.
// What the public service said about a folder is remembered for half an hour.
test('the public service is asked about an old folder once in half an hour, however often the health address is asked', async t => {
  clock(t, 40)
  await withAddress(async () => {
    net({ row: WATCHED, self: server(stalled()), pub: publicFiles({ dwd_icon_d2: meta(2, 0.6, 3) }) })
    const toPublic = () => seen.filter(c => c.url.startsWith('https://api.open-meteo.com/data/')).length
    assert.equal((await ask()).status, 503)
    // the route keeps its answer a minute: twenty more checks over the next twenty minutes
    for (let i = 1; i <= 20; i++) { t.mock.timers.setTime(NOW + 40 * 600_000 + i * 61_000); assert.equal((await ask()).status, 503) }
    assert.equal(toSelf().filter(c => c.url.endsWith('/sync-status.json')).length, 21, 'our own server is asked each time')
    assert.equal(toPublic(), 1)
    t.mock.timers.setTime(NOW + 40 * 600_000 + 32 * 60_000)
    assert.equal((await ask()).status, 503)
    assert.equal(toPublic(), 2, 'after half an hour it is asked again')
  })
})

// Owner, 2026-11-30: "Watch the two air-quality folders, since our server answers air quality." Its requests name
// no model, so they reach our server whatever the row's models; its two folders are watched like a row model's.
test('air quality: an old air-quality folder is the alarm like a model\'s, and a file without them names it', async t => {
  clock(t, 50)
  await withAddress(async () => {
    net({ row: WATCHED, self: server({ ...fresh(), cams_europe: meta(60, 50, 24) }), pub: publicFiles({ cams_europe: meta(13, 11, 24) }) })
    let res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.old], [503, 'runs too old', ['cams_europe']])
    t.mock.timers.setTime(NOW + 50 * 600_000 + 61_000)
    net({ row: WATCHED, self: server({ dwd_icon_d2: meta(2.7, 1.3, 3), ecmwf_ifs025: meta(12.8, 5, 6) }) })
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [503, 'run times unreadable', { file: 'ok', watched: 2, ...NOTHING, notInFile: ['air_quality'] }])
  })
})
