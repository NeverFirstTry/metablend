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
    assert.deepEqual({ ...body, ms: 0 }, { ok: true, set: true, answering: true, state: 'ok', status: 200, ms: 0, models: 2, withoutValues: [], notAtProbePlace: [], hoursAhead: 28, aheadModel: 'icon_seamless', shortAtSource: [], box: null, checked: '2026-11-29T19:30:00.000Z' })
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
const NOTHING = { old: [], unreadable: [], lateAtSource: [], catchingUp: [], notInFile: [], unwatched: [] }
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
    net({ row: WATCHED, self: server(stalled()), pub: publicFiles({ dwd_icon_d2: meta(4, 2, 3) }) }) // the run our sync lacks arrived there 2 hours ago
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
    net({ row: WATCHED, self: server(stalled()), pub: publicFiles({ dwd_icon_d2: meta(4, 2, 3) }) })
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

// ── short at the source (4 December 2026) ─────────────────────────────────────────────────────
// 4 December, 03:00 to 10:40 UTC: 503 "data running out", and nothing was wrong with our server. CMA GRAPES' runs
// had become short at Open-Meteo itself (its own run file for the run of 00:00 said the data ends 24 hours on), our
// server held exactly what the public service held, and every other model reached a day or more ahead. Owner,
// 2026-12-04: "Yes to 'short at the source', with two conditions: (1) still 503 if 2 or more models are short at the
// source at the same time, since that points to the public service, not one model; (2) each 'short at the source'
// case writes one line to bot-logs (model, hours ahead), at most once per model per run. The answer names the model
// behind hoursAhead." The answer carries model, hours and run for that line; the bot writes it.
// A model that ends within 6 hours, or has no value now, is ours to answer for when one of its folders is old or
// unreadable here, or, for a model that is one folder, when Open-Meteo's run file says its data reaches further.
const SHORT_ROW = { on: true, models: ['cma_grapes_global', 'ecmwf_ifs025'], status: true }
const nowIndex = () => hours.indexOf(`${new Date(Date.now()).toISOString().slice(0, 13)}:00`)
// a series whose last value stands `h` hours after the current hour (null: the last one stood an hour ago)
const ends = h => { const n = h == null ? nowIndex() : nowIndex() + h + 1; return [...Array(n).fill(2), ...Array(48 - n).fill(null)] }
// the same moment as a run file's data_end_time: the hour after the last value
const dataEnd = h => Math.round(Date.parse(`${hours[nowIndex()]}:00Z`) / 1000) + ((h ?? -1) + 1) * 3600
const serving = (answer, runs) => call => (call.url.endsWith('/sync-status.json') ? json({ written: Math.round(Date.now() / 1000 - 120), runs }) : json(series(answer)))
const iso = m => new Date(m.last_run_initialisation_time * 1000).toISOString()

test('one model ends within hours here and at the source: 200, and the answer names it, its hours and its run', async t => {
  clock(t, 60)
  await withAddress(async () => {
    const cma = meta(10, 0.5, 6)
    net({ row: SHORT_ROW, self: serving({ temperature_2m_cma_grapes_global: ends(3), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: cma, ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: publicFiles({ cma_grapes_global: { ...meta(10, 0.6, 6), data_end_time: dataEnd(3) } }) })
    const res = await ask(), body = await res.json()
    assert.equal(res.status, 200)
    assert.deepEqual([body.ok, body.state, body.hoursAhead, body.aheadModel, body.withoutValues], [true, 'ok', 3, 'cma_grapes_global', []])
    assert.deepEqual(body.shortAtSource, [{ model: 'cma_grapes_global', hoursAhead: 3, run: iso(cma) }])
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), ['/data/cma_grapes_global/static/meta.json'], 'the one run file, asked once')
  })
})

test('the source has a day more of that model than our server: the gap is ours, 503 as before', async t => {
  clock(t, 61)
  await withAddress(async () => {
    net({ row: SHORT_ROW, self: serving({ temperature_2m_cma_grapes_global: ends(3), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: meta(10, 0.5, 6), ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: publicFiles({ cma_grapes_global: { ...meta(10, 0.6, 6), data_end_time: dataEnd(27) } }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.hoursAhead, body.aheadModel, body.shortAtSource], [503, 'data running out', 3, 'cma_grapes_global', []])
  })
})

test('no value for the current hour, here and at the source: 200, the model is listed without values and named as short at the source', async t => {
  clock(t, 62)
  await withAddress(async () => {
    const cma = meta(20, 10, 6)
    net({ row: SHORT_ROW, self: serving({ temperature_2m_cma_grapes_global: ends(null), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: cma, ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: publicFiles({ cma_grapes_global: { ...meta(20, 10.1, 6), data_end_time: dataEnd(null) } }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.withoutValues, body.hoursAhead, body.aheadModel], [200, 'ok', ['cma_grapes_global'], null, 'cma_grapes_global'])
    assert.deepEqual(body.shortAtSource, [{ model: 'cma_grapes_global', hoursAhead: null, run: iso(cma) }])
  })
})

test('two models short at the source at once: 503, that points to the public service and not to one model', async t => {
  clock(t, 63)
  await withAddress(async () => {
    const row = { ...SHORT_ROW, models: ['cma_grapes_global', 'jma_seamless', 'ecmwf_ifs025'] }
    net({ row, self: serving({ temperature_2m_cma_grapes_global: ends(3), temperature_2m_jma_seamless: ends(4), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: meta(10, 0.5, 6), jma_gsm: meta(9, 2, 6), ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: publicFiles({ cma_grapes_global: { ...meta(10, 0.6, 6), data_end_time: dataEnd(3) }, jma_gsm: { ...meta(9, 2.1, 6), data_end_time: dataEnd(4) } }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.ok, body.state], [503, false, 'models short at the source'])
    assert.deepEqual(body.shortAtSource.map(s => [s.model, s.hoursAhead]), [['cma_grapes_global', 3], ['jma_seamless', 4]])
  })
})

test('the model\'s folder is old on our server and the source has a newer run: ours, 503 "runs too old", nothing excused', async t => {
  clock(t, 64)
  await withAddress(async () => {
    net({ row: SHORT_ROW, self: serving({ temperature_2m_cma_grapes_global: ends(3), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: meta(30, 20, 6), ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: publicFiles({ cma_grapes_global: { ...meta(10, 3, 6), data_end_time: dataEnd(60) } }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.old, body.shortAtSource], [503, 'runs too old', ['cma_grapes_global'], []])
  })
})

test('late at its source and short there too (the night of 4 December): 200, both said', async t => {
  clock(t, 65)
  await withAddress(async () => {
    const cma = meta(30, 20, 6)
    net({ row: SHORT_ROW, self: serving({ temperature_2m_cma_grapes_global: ends(2), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: cma, ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: publicFiles({ cma_grapes_global: { ...cma, data_end_time: dataEnd(2) } }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.lateAtSource, body.shortAtSource], [200, 'ok', ['cma_grapes_global'], [{ model: 'cma_grapes_global', hoursAhead: 2, run: iso(cma) }]])
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), ['/data/cma_grapes_global/static/meta.json'], 'one read serves both questions')
  })
})

test('the source\'s run file cannot be read: a short model is not excused by silence, 503', async t => {
  clock(t, 66)
  await withAddress(async () => {
    net({ row: SHORT_ROW, self: serving({ temperature_2m_cma_grapes_global: ends(3), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: meta(10, 0.5, 6), ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: () => new Response('busy', { status: 503 }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.shortAtSource], [503, 'data running out', []])
  })
})

test('a model of several folders, all fresh here, that ends within hours: short at the source by its run times, the public service not asked', async t => {
  clock(t, 67)
  await withAddress(async () => {
    const row = { ...SHORT_ROW, models: ['gfs_seamless', 'ecmwf_ifs025'] }
    const gfs = { ncep_gfs013: meta(8, 4, 6), ncep_gfs025: meta(8, 4.2, 6), ncep_gefs05: meta(9, 3, 6), ncep_gefs025: meta(9, 3.5, 6) }
    net({ row, self: serving({ temperature_2m_gfs_seamless: ends(5), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), ...gfs, ecmwf_ifs025: meta(12.8, 5, 6) }), pub: publicFiles({}) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.shortAtSource.map(s => [s.model, s.hoursAhead, s.run])], [200, 'ok', [['gfs_seamless', 5, iso(gfs.ncep_gfs013)]]])
    assert.deepEqual(besideTheForecast('https://api.open-meteo.com'), [])
  })
})

// ── catching up (owner, 2026-12-03) ───────────────────────────────────────────────────────────
// When a long stall at the source ends, the public service has the new run a few minutes before our sync (3 December:
// 17:47 UTC there, 17:52 here). In that window the part is old here and newer at the source, and the check answered
// 503 "runs too old" until our copy arrived. "Yes to the 'catching up' rule (90 minutes)."
test('the source got its new run less than 90 minutes ago: our sync is on its way, 200 and named; after 90 minutes it is the alarm', async t => {
  clock(t, 70)
  await withAddress(async () => {
    net({ row: WATCHED, self: server(stalled()), pub: publicFiles({ dwd_icon_d2: meta(2, 0.33, 3) }) })
    let res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs], [200, 'ok', { file: 'ok', watched: 4, ...NOTHING, catchingUp: ['dwd_icon_d2'] }])
    t.mock.timers.setTime(NOW + 70 * 600_000 + 75 * 60_000) // 95 minutes after it arrived there
    res = await ask(); body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.old, body.runs.catchingUp], [503, 'runs too old', ['dwd_icon_d2'], []])
  })
})

// The morning of a short model: its new, longer run reaches the public service a few minutes before our server.
test('the new run is at the source and on its way to us: a model still short here is not the alarm during the catching-up time', async t => {
  clock(t, 80) // after every test above: the route keeps an answer a minute and the clock must not run back
  await withAddress(async () => {
    net({ row: SHORT_ROW, self: serving({ temperature_2m_cma_grapes_global: ends(2), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), cma_grapes_global: meta(30, 20, 6), ecmwf_ifs025: meta(12.8, 5, 6) }),
      pub: publicFiles({ cma_grapes_global: { ...meta(11, 0.1, 6), data_end_time: dataEnd(60) } }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.catchingUp, body.shortAtSource.map(s => s.model)], [200, 'ok', ['cma_grapes_global'], ['cma_grapes_global']])
  })
})

test('a model of several folders with one of them old on our server: the gap is ours, and it is not named as short at the source', async t => {
  clock(t, 81)
  await withAddress(async () => {
    const row = { ...SHORT_ROW, models: ['gfs_seamless', 'ecmwf_ifs025'] }
    const gfs = { ncep_gfs013: meta(30, 20, 6), ncep_gfs025: meta(8, 4.2, 6), ncep_gefs05: meta(9, 3, 6), ncep_gefs025: meta(9, 3.5, 6) }
    net({ row, self: serving({ temperature_2m_gfs_seamless: ends(5), temperature_2m_ecmwf_ifs025: Array(48).fill(3) }, { ...air(), ...gfs, ecmwf_ifs025: meta(12.8, 5, 6) }), pub: publicFiles({ ncep_gfs013: meta(8, 3, 6) }) })
    const res = await ask(), body = await res.json()
    assert.deepEqual([res.status, body.state, body.runs.old, body.shortAtSource], [503, 'runs too old', ['ncep_gfs013'], []])
  })
})

// ── the reason, readable afterwards (13 December 2026) ────────────────────────────────────────
// 12 December 2026, 17:48:57 UTC: one check answered 503 and the answer was kept for a minute; nothing recorded why.
// Our server had answered both requests within 0.13 s, so it was a state of its data, and the state word stood only
// in the answers the monitors received. Owner, 2026-12-13: "the log line for a non-ok health state". One line per
// failed check, holding the answer the address gives and nothing more: no address, no error text from the network.
test('a failed check writes its answer to the log, once per check; a check that is fine writes nothing', async t => {
  clock(t, 90) // after every test above: the route keeps an answer a minute and the clock must not run back
  const warn = t.mock.method(console, 'warn', () => {})
  const lines = () => warn.mock.calls.map(c => c.arguments.join(' '))
  await withAddress(async () => {
    net({ self: () => json(series({ temperature_2m_icon_seamless: Array(48).fill(2), temperature_2m_ecmwf_ifs025: Array(48).fill(3) })) })
    assert.equal((await ask()).status, 200)
    assert.deepEqual(lines(), [], 'nothing to say while all is well')
    t.mock.timers.setTime(NOW + 90 * 600_000 + 61_000)
    net({ self: () => json(series({ temperature_2m_icon_seamless: Array(48).fill(2), temperature_2m_ecmwf_ifs025: Array(48).fill(null) })) })
    const res = await ask(), body = await res.json()
    assert.equal(res.status, 503)
    assert.equal(lines().length, 1)
    assert.ok(lines()[0].startsWith('[health meteo] '), lines()[0])
    assert.deepEqual(JSON.parse(lines()[0].slice('[health meteo] '.length)), body, 'the line is the answer, word for word')
    assert.equal(body.state, 'models without values')
    await ask(); await ask()
    assert.equal(lines().length, 1, 'the answer kept for a minute is not logged again')
    t.mock.timers.setTime(NOW + 90 * 600_000 + 2 * 61_000)
    net({ self: () => { throw new TypeError('fetch failed: getaddrinfo ENOTFOUND weather.example.net') } })
    assert.equal((await ask()).status, 503)
    assert.equal(lines().length, 2)
    assert.match(lines()[1], /"state":"no answer"/)
    assert.doesNotMatch(lines().join('\n'), /example|ENOTFOUND/, 'nothing about where the server is')
  })
})
