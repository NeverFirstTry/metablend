// Our own Open-Meteo server as the first source (lib/open-meteo.js), owner, 2026-11-29: "Our server becomes the
// first source for the models it serves ... The public API stays as automatic fallback when our server is slow,
// down, or returns empty values for a model or hour ... A switch to turn it off without a deploy, off by default
// until I say the server is ready." Slow and down are in lib/open-meteo-self.test.js; here: the switch (a row in
// the database, since a Vercel environment variable only reaches a new deployment), empty values, and the list
// of models our server holds.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
const { openMeteoFetch, resetSelf, loadSelfSetting, selfLimit, coversAPlace } = await import('./open-meteo.js')

const SELF = 'https://weather.example.net'
const KEYS = ['OPEN_METEO_SELF', 'OPEN_METEO_PUBLIC', 'OPEN_METEO_SELF_ID', 'OPEN_METEO_SELF_SECRET', 'OPEN_METEO_SELF_TIMEOUT_MS', 'OPEN_METEO_SHADOW']
const NOW = Date.parse('2026-11-29T19:20:00Z')
const clock = (t, plusMs = 0) => t.mock.timers.enable({ apis: ['Date'], now: NOW + plusMs })
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

// Runs `fn` with the settings, the switch's row and a faked network. self(url, init) and pub(url, init) answer
// our server and the public service; the database's calls are answered here (the row, the counter).
// row: the value of settings.open_meteo_self; null = no row; 'broken' = the table cannot be read. It is read
// from `net.row` at each database call, so a test can change it while running.
async function withNet({ env = {}, row = { on: true, models: [] }, self, pub }, fn) {
  const before = Object.fromEntries(KEYS.map(k => [k, process.env[k]]))
  for (const k of KEYS) delete process.env[k]
  Object.assign(process.env, { OPEN_METEO_SELF: SELF, ...env })
  const realFetch = globalThis.fetch
  const net = { asked: [], counted: [], row, reads: 0 }
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input?.url ?? input)
    if (url.includes('/rest/v1/settings')) {
      net.reads++
      return net.row === 'broken' ? json({ code: 'PGRST205', message: 'Could not find the table' }, 404) : json(net.row == null ? [] : [{ value: net.row }])
    }
    if (url.includes('/rest/v1/')) {
      if (url.includes('bump_open_meteo_calls')) net.counted.push(JSON.parse(init.body))
      return json(0)
    }
    net.asked.push({ url, host: new URL(url).host, headers: Object.fromEntries(new Headers(init.headers ?? {})) })
    return (url.startsWith(SELF) ? self : pub)(url, init)
  }
  resetSelf()
  await loadSelfSetting()
  try {
    await fn(net)
    await new Promise(r => setTimeout(r, 5)) // the counter is fire and forget
  } finally {
    globalThis.fetch = realFetch
    for (const k of KEYS) { if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k] }
    resetSelf()
  }
  return net
}

// a request for three models, two variables, a day of hours from midnight UTC of the test's day; a different
// place per request (the gate shares one in-flight request between callers of the same address)
let n = 0
const MODELS = 'ecmwf_ifs025,icon_d2,gfs_seamless'
const spot = (models = MODELS, extra = '') => `https://api.open-meteo.com/v1/forecast?latitude=${(47 + ++n * 0.01).toFixed(2)}&longitude=12.69${extra}&hourly=temperature_2m,wind_speed_10m&models=${models}&timezone=GMT`
const hours = Array.from({ length: 24 }, (_, i) => `2026-11-29T${String(i).padStart(2, '0')}:00`)
const day = v => Array(24).fill(v)
// an answer with these values per model ({ ecmwf_ifs025: 3, icon_d2: null }); `plain`: the one model's series carry no model name
const answer = (values, plain = false) => ({ utc_offset_seconds: 0, hourly: { time: hours, ...Object.fromEntries(Object.entries(values).flatMap(([m, v]) => {
  const series = Array.isArray(v) ? v : day(v)
  return ['temperature_2m', 'wind_speed_10m'].map(k => [plain ? k : `${k}_${m}`, series])
})) } })
const hosts = net => net.asked.map(a => a.host)
const kinds = net => net.counted.map(c => [c.p_kind, c.p_calls])

test('off by default: with the address set and no row, a row switched off or a table that cannot be read, the public service answers and our server is not asked', async () => {
  for (const row of [null, { on: false, models: [] }, 'broken', { on: 'yes' }, 'on']) {
    const net = await withNet({ row, self: () => json(answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 })), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async () => {
      assert.equal((await (await openMeteoFetch(spot(), { kind: 'forecast' })).json()).hourly.temperature_2m_icon_d2[0], 2)
    })
    assert.deepEqual(hosts(net), ['api.open-meteo.com'], JSON.stringify(row))
    assert.deepEqual(kinds(net), [['forecast', 1]])
  }
})

test('switched on: our server answers first, and the public service is not asked', async t => {
  clock(t)
  const net = await withNet({ self: () => json(answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 })), pub: () => json({}) }, async () => {
    const res = await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal((await res.json()).hourly.temperature_2m_icon_d2[19], 1)
  })
  assert.deepEqual(hosts(net), ['weather.example.net'])
  assert.deepEqual(kinds(net), [['self:forecast', 0]])
})

test('switched off while running: no deploy, the row is read again after a minute and the public service answers', async t => {
  clock(t)
  await withNet({ self: () => json(answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 })), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async net => {
    await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal(net.reads, 1)
    net.row = { on: false, models: [] }
    t.mock.timers.setTime(NOW + 30_000)
    await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal(net.reads, 1, 'within the minute the row is not read again')
    assert.deepEqual(hosts(net), ['weather.example.net', 'weather.example.net'])
    t.mock.timers.setTime(NOW + 61_000)
    await openMeteoFetch(spot(), { kind: 'forecast' }) // this request starts the reading and still goes by what was known
    await new Promise(r => setTimeout(r, 5))
    await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal(net.reads, 2)
    assert.equal(hosts(net).at(-1), 'api.open-meteo.com')
    // and a database that stops answering then leaves it off: the last good reading said off
    net.row = 'broken'
    t.mock.timers.setTime(NOW + 122_000)
    await openMeteoFetch(spot(), { kind: 'forecast' })
    await new Promise(r => setTimeout(r, 5))
    await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal(hosts(net).at(-1), 'api.open-meteo.com')
  })
})

// Owner, 2026-12-13: "keep the last good reading of the switch row for up to 10 minutes; a copy that never had a
// good reading stays off."
test('the row cannot be read for a while: the last good reading holds for ten minutes, then our server is off until the row is read again', async t => {
  clock(t)
  await withNet({ self: () => json(answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 })), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async net => {
    const twice = async () => { await openMeteoFetch(spot(), { kind: 'forecast' }); await new Promise(r => setTimeout(r, 5)); await openMeteoFetch(spot(), { kind: 'forecast' }) }
    await openMeteoFetch(spot(), { kind: 'forecast' }) // the good reading is the one at NOW
    net.row = 'broken'
    t.mock.timers.setTime(NOW + 61_000)
    await twice()
    assert.equal(net.reads, 2, 'the row was asked again and could not be read')
    assert.equal(hosts(net).at(-1), 'weather.example.net', 'a minute after the last good reading: still our server')
    t.mock.timers.setTime(NOW + 9 * 60_000 + 30_000)
    await twice()
    assert.equal(net.reads, 3)
    assert.equal(hosts(net).at(-1), 'weather.example.net', 'nine and a half minutes after it: still our server')
    t.mock.timers.setTime(NOW + 10 * 60_000 + 1000)
    const before = net.reads
    await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal(net.reads, before, 'no new reading was needed to end it')
    assert.equal(hosts(net).at(-1), 'api.open-meteo.com', 'past ten minutes the kept reading is not used, from the first request on')
    // the row can be read again: on with the next reading
    net.row = { on: true, models: [] }
    t.mock.timers.setTime(NOW + 12 * 60_000)
    await twice()
    assert.equal(hosts(net).at(-1), 'weather.example.net')
  })
})

test('a kept reading is the whole row: its list of models and its box stay as they were read', async t => {
  clock(t)
  const self = () => json(answer({ ecmwf_ifs025: 1 }, true))
  await withNet({ row: { on: true, models: ['ecmwf_ifs025'], box: [40, 0, 55, 20] }, self, pub: u => json(answer(Object.fromEntries(new URL(u).searchParams.get('models').split(',').map(m => [m, 2])))) }, async net => {
    net.row = 'broken'
    t.mock.timers.setTime(NOW + 61_000)
    await openMeteoFetch(spot(), { kind: 'forecast' })
    await new Promise(r => setTimeout(r, 5))
    net.asked.length = 0
    await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.deepEqual(net.asked.map(a => [a.host, new URL(a.url).searchParams.get('models')]), [['weather.example.net', 'ecmwf_ifs025'], ['api.open-meteo.com', 'icon_d2,gfs_seamless']], 'our server is asked for the one model it holds')
    net.asked.length = 0
    await openMeteoFetch(spot().replace(/latitude=[\d.]+/, 'latitude=40.71').replace('longitude=12.69', 'longitude=-74.01'), { kind: 'forecast' })
    assert.deepEqual(hosts(net), ['api.open-meteo.com'], 'a place outside the box still goes straight to the public service')
  })
})

test('a copy that never read the row stays off however long the row cannot be read, and is on with its first good reading', async t => {
  clock(t)
  await withNet({ row: 'broken', self: () => json(answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 })), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async net => {
    for (const minute of [0, 2, 5, 12]) {
      t.mock.timers.setTime(NOW + minute * 60_000 + 1000)
      await openMeteoFetch(spot(), { kind: 'forecast' })
      await new Promise(r => setTimeout(r, 5))
    }
    assert.deepEqual([...new Set(hosts(net))], ['api.open-meteo.com'])
    net.row = { on: true, models: [] }
    t.mock.timers.setTime(NOW + 14 * 60_000)
    await openMeteoFetch(spot(), { kind: 'forecast' })
    await new Promise(r => setTimeout(r, 5))
    await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal(hosts(net).at(-1), 'weather.example.net')
  })
})

test('a model our server has no values for is asked from the public service alone, without the token, and put into the answer', async t => {
  clock(t)
  const url = spot()
  const net = await withNet({
    env: { OPEN_METEO_SELF_ID: 'id.access', OPEN_METEO_SELF_SECRET: 'secret' },
    self: () => json(answer({ ecmwf_ifs025: 3, icon_d2: null, gfs_seamless: 4 })),
    pub: () => json(answer({ icon_d2: 7 }, true)), // asked for one model: plain names
  }, async () => {
    const res = await openMeteoFetch(url, { kind: 'forecast' })
    assert.equal(res.status, 200)
    const h = (await res.json()).hourly
    assert.deepEqual([h.temperature_2m_ecmwf_ifs025[19], h.temperature_2m_icon_d2[19], h.wind_speed_10m_icon_d2[0], h.temperature_2m_gfs_seamless[19]], [3, 7, 7, 4])
    assert.equal(h.temperature_2m, undefined, 'no plain series left in an answer for several models')
  })
  assert.deepEqual(net.asked.map(a => a.url), [url.replace('https://api.open-meteo.com', SELF), url.replace(MODELS, 'icon_d2')])
  assert.equal(net.asked[0].headers['cf-access-client-id'], 'id.access')
  assert.equal(net.asked[1].headers['cf-access-client-id'], undefined)
  assert.equal(net.asked[1].headers['cf-access-client-secret'], undefined)
  // our server's request costs the public service nothing; the one model asked there is counted as what it is
  assert.deepEqual(kinds(net).sort(), [['forecast', 1], ['self-fill:forecast', 0], ['self:forecast', 0]])
})

test('values earlier in the day and none for the current hour: that model comes from the public service', async t => {
  clock(t)
  const ranOut = [...Array(19).fill(5), ...Array(5).fill(null)] // it is 19:20
  const net = await withNet({ self: () => json(answer({ ecmwf_ifs025: 3, icon_d2: ranOut, gfs_seamless: 4 })), pub: () => json(answer({ icon_d2: 7 }, true)) }, async () => {
    assert.equal((await (await openMeteoFetch(spot(), { kind: 'summit' })).json()).hourly.temperature_2m_icon_d2[19], 7)
  })
  assert.deepEqual(hosts(net), ['weather.example.net', 'api.open-meteo.com'])
})

test('nothing but empty values (a place outside the box): the whole request goes to the public service', async t => {
  clock(t)
  const url = spot()
  const net = await withNet({ self: () => json(answer({ ecmwf_ifs025: null, icon_d2: null, gfs_seamless: null })), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async () => {
    assert.equal((await (await openMeteoFetch(url, { kind: 'forecast' })).json()).hourly.temperature_2m_ecmwf_ifs025[0], 2)
  })
  assert.deepEqual(net.asked.map(a => a.url), [url.replace('https://api.open-meteo.com', SELF), url])
  // counted as the public service standing in for our server (fallback:<kind>, lib/open-meteo-fallback.test.js)
  assert.deepEqual(kinds(net).sort(), [['fallback:forecast', 1], ['self-empty:forecast', 0], ['self:forecast', 0]])
  // the same for a request that names no model, and for an answer that is no JSON
  const current = 'https://api.open-meteo.com/v1/forecast?latitude=35.01&longitude=139.7&current=temperature_2m,windspeed_10m&timezone=auto'
  const blank = await withNet({ self: () => json({ current: { time: '2026-11-29T19:15', interval: 900, temperature_2m: null, windspeed_10m: null } }), pub: () => json({ current: { temperature_2m: 9, windspeed_10m: 3 } }) }, async () => {
    assert.equal((await (await openMeteoFetch(current, { kind: 'forecast' })).json()).current.temperature_2m, 9)
  })
  assert.deepEqual(hosts(blank), ['weather.example.net', 'api.open-meteo.com'])
  const html = await withNet({ self: () => new Response('<html>tunnel</html>', { status: 200 }), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async () => {
    assert.equal((await (await openMeteoFetch(spot(), { kind: 'forecast' })).json()).hourly.temperature_2m_icon_d2[0], 2)
  })
  assert.deepEqual(hosts(html), ['weather.example.net', 'api.open-meteo.com'])
})

test('the models our server holds: only those are asked from it, the others from the public service, one answer', async t => {
  clock(t)
  // two of three held
  let url = spot()
  let net = await withNet({ row: { on: true, models: ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless'] },
    self: () => json(answer({ ecmwf_ifs025: 3, gfs_seamless: 4 })), pub: () => json(answer({ icon_d2: 7 }, true)) }, async () => {
    const h = (await (await openMeteoFetch(url, { kind: 'outlook' })).json()).hourly
    assert.deepEqual([h.temperature_2m_ecmwf_ifs025[0], h.temperature_2m_icon_d2[0], h.temperature_2m_gfs_seamless[0]], [3, 7, 4])
  })
  assert.deepEqual(net.asked.map(a => a.url), [url.replace('https://api.open-meteo.com', SELF).replace(MODELS, 'ecmwf_ifs025,gfs_seamless'), url.replace(MODELS, 'icon_d2')])
  // one of three held: its answer has plain names, which get the model's name
  url = spot()
  net = await withNet({ row: { on: true, models: ['icon_d2'] },
    self: () => json(answer({ icon_d2: 5 }, true)), pub: () => json(answer({ ecmwf_ifs025: 1, gfs_seamless: 2 })) }, async () => {
    const h = (await (await openMeteoFetch(url, { kind: 'outlook' })).json()).hourly
    assert.deepEqual([h.temperature_2m_ecmwf_ifs025[0], h.temperature_2m_icon_d2[0], h.temperature_2m_gfs_seamless[0], h.temperature_2m], [1, 5, 2, undefined])
  })
  assert.deepEqual(net.asked.map(a => a.url), [url.replace('https://api.open-meteo.com', SELF).replace(MODELS, 'icon_d2'), url.replace(MODELS, 'ecmwf_ifs025,gfs_seamless')])
  // none held: our server is not asked at all
  net = await withNet({ row: { on: true, models: ['icon_seamless'] }, self: () => json({}), pub: () => json(answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 2 })) }, async () => {
    assert.equal((await openMeteoFetch(spot(), { kind: 'outlook' })).status, 200)
  })
  assert.deepEqual(hosts(net), ['api.open-meteo.com'])
  assert.deepEqual(kinds(net), [['outlook', 1]])
  // a held model that comes back empty is asked from the public service together with the ones not held
  url = spot()
  net = await withNet({ row: { on: true, models: ['ecmwf_ifs025', 'gfs_seamless'] },
    self: () => json(answer({ ecmwf_ifs025: 3, gfs_seamless: null })), pub: () => json(answer({ icon_d2: 7, gfs_seamless: 8 })) }, async () => {
    const h = (await (await openMeteoFetch(url, { kind: 'outlook' })).json()).hourly
    assert.deepEqual([h.temperature_2m_ecmwf_ifs025[0], h.temperature_2m_icon_d2[0], h.temperature_2m_gfs_seamless[0]], [3, 7, 8])
  })
  assert.equal(net.asked[1].url, url.replace(MODELS, 'icon_d2,gfs_seamless'))
  // a request that names no model is not narrowed by the list
  net = await withNet({ row: { on: true, models: ['icon_d2'] }, self: () => json({ current: { temperature_2m: 4 } }), pub: () => json({}) }, async () => {
    assert.equal((await (await openMeteoFetch('https://api.open-meteo.com/v1/forecast?latitude=46.01&longitude=11&current=temperature_2m', { kind: 'forecast' })).json()).current.temperature_2m, 4)
  })
  assert.deepEqual(hosts(net), ['weather.example.net'])
})

test('the public service does not give its part: our server\'s models are served, the others stay without values', async t => {
  clock(t)
  const net = await withNet({ self: () => json(answer({ ecmwf_ifs025: 3, icon_d2: null, gfs_seamless: 4 })), pub: () => json({ error: true, reason: 'Too many concurrent requests' }, 429) }, async () => {
    const res = await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal(res.status, 200)
    const h = (await res.json()).hourly
    assert.deepEqual([h.temperature_2m_ecmwf_ifs025[0], h.temperature_2m_icon_d2[0]], [3, null])
  })
  assert.deepEqual(hosts(net), ['weather.example.net', 'api.open-meteo.com'])
})

test('other hours from the public service than from ours: nothing is mixed, the public service answers the whole request', async t => {
  clock(t)
  const url = spot()
  const shifted = { utc_offset_seconds: 0, hourly: { time: hours.slice(1), temperature_2m: Array(23).fill(7), wind_speed_10m: Array(23).fill(7) } }
  const net = await withNet({ self: () => json(answer({ ecmwf_ifs025: 3, icon_d2: null, gfs_seamless: 4 })),
    pub: u => json(u.includes(`models=${MODELS}`) ? answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 }) : shifted) }, async () => {
    assert.equal((await (await openMeteoFetch(url, { kind: 'forecast' })).json()).hourly.temperature_2m_ecmwf_ifs025[0], 2)
  })
  assert.deepEqual(net.asked.map(a => a.url).slice(1), [url.replace(MODELS, 'icon_d2'), url])
})

test('"current" is asked from the public service only with the whole request: a part for some models leaves it out', async t => {
  clock(t)
  const url = spot(MODELS, '&current=temperature_2m')
  const net = await withNet({ self: () => json({ ...answer({ ecmwf_ifs025: 3, icon_d2: null, gfs_seamless: 4 }), current: { temperature_2m: 3.3 } }), pub: () => json(answer({ icon_d2: 7 }, true)) }, async () => {
    const body = await (await openMeteoFetch(url, { kind: 'forecast' })).json()
    assert.equal(body.current.temperature_2m, 3.3)
    assert.equal(body.hourly.temperature_2m_icon_d2[0], 7)
  })
  assert.equal(net.asked[1].url, url.replace(MODELS, 'icon_d2').replace('&current=temperature_2m', ''))
})

test('with the public service switched off the row is not needed and nothing is filled: our server is all there is', async t => {
  clock(t)
  const net = await withNet({ env: { OPEN_METEO_PUBLIC: 'off' }, row: { on: false, models: ['ecmwf_ifs025'] },
    self: () => json(answer({ ecmwf_ifs025: 3, icon_d2: null, gfs_seamless: 4 })), pub: () => json({}) }, async () => {
    const res = await openMeteoFetch(spot(), { kind: 'forecast' })
    assert.equal((await res.json()).hourly.temperature_2m_icon_d2[0], null)
  })
  assert.deepEqual(hosts(net), ['weather.example.net'])
  assert.match(net.asked[0].url, new RegExp(`models=${MODELS}`), 'not narrowed either')
})

test('the comparison run does not need the switch: the public service answers, our server is compared', async t => {
  clock(t)
  const net = await withNet({ env: { OPEN_METEO_SHADOW: '1' }, row: { on: false, models: [] },
    self: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async () => {
    await openMeteoFetch(spot(), { kind: 'forecast' })
    await new Promise(r => setTimeout(r, 20))
  })
  assert.deepEqual(hosts(net), ['api.open-meteo.com', 'weather.example.net'])
})

// Owner, 2026-11-29, after New York's forecast took 5.6 s on dev and our server was then left out for a minute:
// "use the box as given and send everything outside straight to the public service without counting failures."
test('a place outside the box the sync covers goes straight to the public service: our server is not asked, and nothing counts as its failure', async t => {
  clock(t)
  const BOX = [34, -25, 72, 45]
  const at = (lat, lon) => `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,wind_speed_10m&models=${MODELS}&timezone=GMT`
  const values = () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 }))
  // our server would fail every request here: three failures in a row are the pause
  const net = await withNet({ row: { on: true, models: [], box: BOX }, self: () => { throw new TypeError('fetch failed') }, pub: values }, async net => {
    for (let i = 0; i < 5; i++) assert.equal((await openMeteoFetch(at(40.7 + i / 100, -74.01), { kind: 'forecast' })).status, 200)
    assert.deepEqual(hosts(net), Array(5).fill('api.open-meteo.com'), 'New York, five times')
    await openMeteoFetch(at('47.1,33.2', '12.6,12.7'), { kind: 'route' })
    assert.equal(hosts(net).at(-1), 'api.open-meteo.com', 'a route with one point outside')
    assert.equal(net.asked.filter(a => a.host === 'weather.example.net').length, 0)
    // Vienna right after: our server is asked, so the six before did not count against it
    await openMeteoFetch(at(48.21, 16.37), { kind: 'forecast' })
    assert.deepEqual(hosts(net).slice(-2), ['weather.example.net', 'api.open-meteo.com'])
  })
  assert.deepEqual(kinds(net).slice(0, 5), Array(5).fill(['forecast', 1]), 'counted as what they are, nothing for our server')
})

test('the box: its edge is inside; no box, or the public service switched off: every place is tried on our server', async t => {
  clock(t)
  const at = (lat, lon) => `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,wind_speed_10m&models=${MODELS}&timezone=GMT`
  const values = () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 }))
  let net = await withNet({ row: { on: true, models: [], box: [34, -25, 72, 45] }, self: values, pub: values }, async () => { await openMeteoFetch(at(34, 45), { kind: 'forecast' }) })
  assert.deepEqual(hosts(net), ['weather.example.net'])
  net = await withNet({ row: { on: true, models: [] }, self: values, pub: values }, async () => { await openMeteoFetch(at(40.71, -74.01), { kind: 'forecast' }) })
  assert.deepEqual(hosts(net), ['weather.example.net'])
  net = await withNet({ env: { OPEN_METEO_PUBLIC: 'off' }, row: { on: true, models: [], box: [34, -25, 72, 45] }, self: values, pub: values }, async () => { await openMeteoFetch(at(40.72, -74.01), { kind: 'forecast' }) })
  assert.deepEqual(hosts(net), ['weather.example.net'])
  // a box that is no box (three numbers, corners the wrong way round, words) is none
  for (const box of [[34, -25, 72], [72, -25, 34, 45], ['a', 'b', 'c', 'd'], 'europe']) {
    net = await withNet({ row: { on: true, models: [], box }, self: values, pub: values }, async () => { await openMeteoFetch(at(40.73 + Math.random() / 100, -74.01), { kind: 'forecast' }) })
    assert.deepEqual(hosts(net), ['weather.example.net'], JSON.stringify(box))
  }
})

// Owner, 2026-11-30, after the production report (59 requests in 15 hours waited the full 4 s for our server and
// went to the public service whole; the 7-day outlook, the heaviest question, the most often):
// "Outlook requests to our server: longer limit, up to what their callers already wait (8 s); keep 4 s for everything else."
// Owner, 2026-12-02, after the tunnel's bad ten minutes of every hour: "1.5 s limit for page requests", the questions a
// visitor waits for (the forecast, a summit). A healthy answer takes 0.1 to 0.3 seconds.
test('how long our server may take: the outlook up to its caller\'s own wait (at most 8 s), the pages a visitor waits for 1.5 s, everything else 4 s', () => {
  assert.equal(selfLimit('outlook', 8000, {}), 8000, 'the outlook\'s full request waits 8 s')
  assert.equal(selfLimit('outlook', 7000, {}), 7000, 'its three-model fallback waits 7 s')
  assert.equal(selfLimit('outlook', 20000, {}), 8000)
  assert.equal(selfLimit('outlook', undefined, {}), 8000)
  for (const kind of ['forecast', 'summit', 'summit-page']) assert.equal(selfLimit(kind, 8000, {}), 1500, kind)
  for (const kind of ['nowcast', 'route', 'heights', 'planner', undefined]) assert.equal(selfLimit(kind, 8000, {}), 4000, String(kind))
  assert.equal(selfLimit('forecast', 1000, {}), 1000, 'never longer than the caller waits')
  assert.equal(selfLimit('nowcast', 3000, {}), 3000)
  assert.equal(selfLimit('nowcast', 8000, { OPEN_METEO_SELF_TIMEOUT_MS: '6000' }), 6000, 'the setting still sets the others')
  assert.equal(selfLimit('forecast', 8000, { OPEN_METEO_SELF_TIMEOUT_MS: '6000' }), 1500, 'and does not lengthen a page\'s wait')
  assert.equal(selfLimit('forecast', 8000, { OPEN_METEO_SELF_TIMEOUT_MS: '30' }), 30, 'a shorter setting holds for the pages too')
  assert.equal(selfLimit('outlook', 8000, { OPEN_METEO_SELF_TIMEOUT_MS: '10000' }), 8000, 'and the outlook never waits longer than its caller')
})

// Owner, 2026-12-06: "The guard so a background job can never pause our server (own timeout budget, never counts
// toward the visitor skip)." The second half is lib/open-meteo-self.test.js; this is the budget.
test('a background job has its own time limit for our server: the visitors\' setting does not move it', () => {
  assert.equal(selfLimit('shadow', 8000, {}), 4000)
  assert.equal(selfLimit('shadow', 8000, { OPEN_METEO_SELF_TIMEOUT_MS: '6000' }), 4000, 'a longer wait set for visitors does not lengthen the job\'s')
  assert.equal(selfLimit('shadow', 8000, { OPEN_METEO_SELF_TIMEOUT_MS: '1000' }), 4000, 'and a shorter one does not send the job to the public service early')
  assert.equal(selfLimit('shadow', 3000, {}), 3000, 'never longer than the job itself waits')
  assert.equal(selfLimit('nowcast', 8000, { OPEN_METEO_SELF_TIMEOUT_MS: '1000' }), 1000, 'a visitor\'s request still follows the setting')
})

test('a slow answer: the outlook waits for it, a forecast goes to the public service', async t => {
  clock(t)
  const slow = (u, init) => (u.startsWith(SELF)
    ? new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve(json(answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 }))), 80)
      init.signal?.addEventListener('abort', () => { clearTimeout(timer); reject(init.signal.reason) })
    })
    : json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })))
  t.mock.timers.reset()
  // our server's 4 s made 30 ms by the setting, the callers' own waits 300 ms: the outlook waits up to 300 ms
  const outlook = await withNet({ env: { OPEN_METEO_SELF_TIMEOUT_MS: '30' }, self: slow, pub: slow }, async () => {
    assert.equal((await (await openMeteoFetch(spot(), { kind: 'outlook', timeoutMs: 300 })).json()).hourly.temperature_2m_icon_d2[0], 1)
  })
  assert.deepEqual(hosts(outlook), ['weather.example.net'])
  const forecast = await withNet({ env: { OPEN_METEO_SELF_TIMEOUT_MS: '30' }, self: slow, pub: slow }, async () => {
    assert.equal((await (await openMeteoFetch(spot(), { kind: 'forecast', timeoutMs: 300 })).json()).hourly.temperature_2m_icon_d2[0], 2)
  })
  assert.deepEqual(hosts(forecast), ['weather.example.net', 'api.open-meteo.com'])
})

// Owner, 2026-11-30: "No fill for a model whose area excludes the place (ends the 400s)." 127 requests to the public
// service that morning asked it only for models that have nothing at the place, and each was answered 400.
const NOWCAST = 'best_match,icon_d2,meteofrance_arome_france_hd,knmi_harmonie_arome_europe,dmi_harmonie_arome_europe,metno_nordic,ncep_rrfs_conus'
const HELD = { on: true, models: NOWCAST.split(',').filter(m => m !== 'ncep_rrfs_conus') }
const rain = (lat, lon) => `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&minutely_15=precipitation&forecast_minutely_15=10&past_minutely_15=1&timezone=GMT&models=${NOWCAST}`
const quarters = Array.from({ length: 11 }, (_, i) => new Date(Date.parse('2026-11-29T19:15:00Z') + i * 900_000).toISOString().slice(0, 16))
const rainAnswer = models => ({ utc_offset_seconds: 0, minutely_15: { time: quarters, ...Object.fromEntries(models.map(m => [`precipitation_${m}`, Array(11).fill(0)])) } })

test('the two-hour rain in Vienna: the models with nothing there (AROME France, MET Nordic, the US model) are not asked from the public service', async t => {
  clock(t)
  const net = await withNet({ row: HELD, self: () => json(rainAnswer(['best_match', 'icon_d2', 'knmi_harmonie_arome_europe', 'dmi_harmonie_arome_europe'])), pub: () => json({ error: true, reason: 'No data is available for this location' }, 400) }, async () => {
    const res = await openMeteoFetch(rain(48.21, 16.37), { kind: 'nowcast' })
    assert.equal((await res.json()).minutely_15.precipitation_icon_d2[0], 0)
  })
  assert.deepEqual(hosts(net), ['weather.example.net'])
  assert.deepEqual(kinds(net), [['self:nowcast', 0]])
})

test('in Paris AROME France is filled from the public service when ours has nothing, and the US model still is not asked', async t => {
  clock(t)
  const url = rain(48.86, 2.35)
  const net = await withNet({ row: HELD, self: () => json(rainAnswer(['best_match', 'icon_d2', 'knmi_harmonie_arome_europe', 'dmi_harmonie_arome_europe'])),
    pub: () => json({ utc_offset_seconds: 0, minutely_15: { time: quarters, precipitation: Array(11).fill(0.3) } }) }, async () => {
    const m = (await (await openMeteoFetch(url, { kind: 'nowcast' })).json()).minutely_15
    assert.deepEqual([m.precipitation_meteofrance_arome_france_hd[0], m.precipitation_icon_d2[0]], [0.3, 0])
  })
  assert.deepEqual(net.asked.map(a => a.url).slice(1), [url.replace(NOWCAST, 'meteofrance_arome_france_hd')])
})

// Owner, 2026-11-30: "A counter entry for each pause after 3 failures." The report could only estimate them.
test('a pause after three failures in a row is counted once, as self-pause:<kind>; requests during it are not', async t => {
  clock(t)
  const net = await withNet({ self: () => new Response('boom', { status: 503 }), pub: () => json(answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })) }, async net => {
    for (let i = 0; i < 3; i++) await openMeteoFetch(spot(), { kind: 'forecast' })
    await new Promise(r => setTimeout(r, 5))
    assert.deepEqual(net.counted.filter(c => c.p_kind.startsWith('self-pause')).map(c => [c.p_kind, c.p_calls]), [['self-pause:forecast', 0]])
    for (let i = 0; i < 4; i++) await openMeteoFetch(spot(), { kind: 'outlook' })
    t.mock.timers.setTime(NOW + 61_000)
    for (let i = 0; i < 3; i++) await openMeteoFetch(spot(), { kind: 'summit' })
  })
  assert.deepEqual(net.counted.filter(c => c.p_kind.startsWith('self-pause')).map(c => c.p_kind), ['self-pause:forecast', 'self-pause:summit'])
})

test('several places in one request (a route): a model is filled when it covers one of them, not when it covers none', () => {
  const at = (lats, lons) => `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&hourly=temperature_2m&models=meteofrance_arome_france_hd`
  assert.equal(coversAPlace('meteofrance_arome_france_hd', at('48.21,48.86', '16.37,2.35')), true, 'Vienna and Paris: Paris is enough')
  assert.equal(coversAPlace('meteofrance_arome_france_hd', at('48.21,48.15', '16.37,17.11')), false, 'Vienna and Bratislava, both east of the grid (16 E): neither')
  assert.equal(coversAPlace('ecmwf_ifs025', at('-31.95', '115.86')), true, 'a model without a box: everywhere')
  assert.equal(coversAPlace('icon_d2', 'https://api.open-meteo.com/v1/forecast?current=temperature_2m'), true, 'no place: nothing to judge, asked')
})

// Owner, 2026-11-30: "a list answer for several places is not empty". The weather along a route asks for several
// places in one request and gets a list, one answer per place.
const route = (lat, models = MODELS) => `https://api.open-meteo.com/v1/forecast?latitude=${lat},${lat + 0.01}&longitude=12.69,12.70&hourly=temperature_2m,wind_speed_10m&models=${models}&timezone=GMT`

test('a route over several places: a full list from our server is our answer, and the public service is not asked', async t => {
  clock(t)
  const net = await withNet({ self: () => json([answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 }), answer({ ecmwf_ifs025: 2, icon_d2: 2, gfs_seamless: 2 })]), pub: () => json({}) }, async () => {
    const list = await (await openMeteoFetch(route(47.31), { kind: 'route' })).json()
    assert.deepEqual(list.map(a => a.hourly.temperature_2m_gfs_seamless[0]), [1, 2])
  })
  assert.deepEqual(hosts(net), ['weather.example.net'])
  assert.deepEqual(kinds(net), [['self:route', 0]])
})

test('a route where one place lacks a model: the public service answers the whole list, without a fill request first', async t => {
  clock(t)
  const url = route(47.41)
  const net = await withNet({ self: () => json([answer({ ecmwf_ifs025: 1, icon_d2: 1, gfs_seamless: 1 }), answer({ ecmwf_ifs025: 2, icon_d2: null, gfs_seamless: 2 })]),
    pub: () => json([answer({ ecmwf_ifs025: 5, icon_d2: 5, gfs_seamless: 5 }), answer({ ecmwf_ifs025: 6, icon_d2: 6, gfs_seamless: 6 })]) }, async () => {
    const list = await (await openMeteoFetch(url, { kind: 'route' })).json()
    assert.deepEqual(list.map(a => a.hourly.temperature_2m_icon_d2[0]), [5, 6])
  })
  assert.deepEqual(net.asked.map(a => a.url), [url.replace('https://api.open-meteo.com', SELF), url])
})

test('a route asking a model our server does not hold: the public service answers the whole list, without a fill request first', async t => {
  clock(t)
  const url = route(47.51)
  const net = await withNet({ row: { on: true, models: ['ecmwf_ifs025', 'gfs_seamless'] },
    self: () => json([answer({ ecmwf_ifs025: 1, gfs_seamless: 1 }), answer({ ecmwf_ifs025: 2, gfs_seamless: 2 })]),
    pub: () => json([answer({ ecmwf_ifs025: 5, icon_d2: 5, gfs_seamless: 5 }), answer({ ecmwf_ifs025: 6, icon_d2: 6, gfs_seamless: 6 })]) }, async () => {
    const list = await (await openMeteoFetch(url, { kind: 'route' })).json()
    assert.deepEqual(list.map(a => a.hourly.temperature_2m_icon_d2[0]), [5, 6])
  })
  assert.deepEqual(net.asked.map(a => a.url), [url.replace('https://api.open-meteo.com', SELF).replace(MODELS, 'ecmwf_ifs025,gfs_seamless'), url])
})
