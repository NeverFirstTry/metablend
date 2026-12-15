// Every request to Open-Meteo goes through the gate here (lib/weather.js tfetch, lib/outlook/http.js
// getJson, the two direct calls): one gate and one note of what was refused. It also notices
// the one answer that changes how we cache: a 429 whose reason says the daily limit is used up. That
// limit resets at midnight UTC and is per IP, so until then no Open-Meteo source comes back and a blend
// missing them is kept its full 15 minutes (lib/forecast-cache.js) instead of being refetched every 2
// minutes against a wall.
import { supabase } from './supabase.js'
import { logError } from './log.js'
import { makeGate } from './hike/gate.js'
import { modelCovers } from './outlook/models.js'
import { askedModels, withModels, withoutParam, blankModels, nameSeries, mergeModels, hoursAhead, reachByModel, runState, insideBox, watchedParts, AIR_QUALITY, MODEL_FOLDERS } from './open-meteo-own.js'

// the public service's hosts: open-meteo.com and its subdomains, nothing that merely ends in those letters
export const isOpenMeteo = url => { try { const h = new URL(url).hostname; return h === 'open-meteo.com' || h.endsWith('.open-meteo.com') } catch { return false } }

let limitedUntil = 0 // ms; the next midnight UTC after a daily-limit answer

export const nextUtcMidnight = now => { const d = new Date(now); d.setUTCHours(24, 0, 0, 0); return d.getTime() }

// what an Open-Meteo answer said: a 429 with "daily" in its reason marks the limit as reached
export function noteAnswer(url, status, reason = '', now = Date.now()) {
  if (status === 429 && /daily/i.test(String(reason)) && isOpenMeteo(url)) limitedUntil = Math.max(limitedUntil, nextUtcMidnight(now))
}

export const dailyLimited = (now = Date.now()) => now < limitedUntil

// for tests: forget a noted limit
export const resetLimit = () => { limitedUntil = 0 }

// ── counting ──────────────────────────────────────────────────────────────────────────────────
// Open-Meteo's own rule (their pricing FAQ): one API call per request; more than 10 weather variables
// or more than two weeks for one location count fractionally, 15 variables over 2 weeks = 1.5 calls,
// over 4 weeks = 3.0. Several locations in one request and several models are not covered there, so
// every location, and every model's set of variables, counts as its own here (the conservative reading).
export function callWeight(url) {
  let u
  try { u = new URL(url) } catch { return 1 }
  const p = u.searchParams
  const list = k => (p.get(k) ?? '').split(',').filter(Boolean)
  const locations = Math.max(1, list('latitude').length)
  if (u.pathname.includes('/elevation')) return locations
  const variables = ['hourly', 'daily', 'current', 'minutely_15', 'current_weather'].reduce((n, k) => n + list(k).length, 0) || 1
  const models = Math.max(1, list('models').length)
  let days = Number(p.get('forecast_days')) || 7
  if (p.get('start_date') && p.get('end_date')) days = Math.max(1, Math.round((Date.parse(p.get('end_date')) - Date.parse(p.get('start_date'))) / 86_400_000) + 1)
  // per place at least one call; the long span multiplies before that floor, as their calculator does
  // (open-meteo.com/en/pricing, checked 2026-11-11: 2 daily values over 10 years are 52.2 calls, not 261)
  return Math.round(locations * Math.max(1, variables * models / 10 * Math.max(1, days / 14)) * 100) / 100
}

export const DAILY_LIMIT = 10000
const ALERT_AT = [0.7, 0.9]
let alerted = { day: '', levels: new Set() }
export const resetAlerts = () => { alerted = { day: '', levels: new Set() } }

// the message for a threshold crossed for the first time this UTC day (90 covers 70), else null
export function quotaAlert(dayTotal, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10)
  if (alerted.day !== day) alerted = { day, levels: new Set() }
  for (const level of [...ALERT_AT].reverse()) {
    if (dayTotal >= DAILY_LIMIT * level && !alerted.levels.has(level)) {
      ALERT_AT.filter(l => l <= level).forEach(l => alerted.levels.add(l))
      return `Open-Meteo: ${Math.round(dayTotal)} of ${DAILY_LIMIT} daily calls used (${Math.round(level * 100)} %) by ${new Date(now).toISOString().slice(11, 16)} UTC`
    }
  }
  return null
}

// one bump per request in its UTC hour and of its kind (open_meteo_calls, supabase/open-meteo-calls.sql),
// fire and forget: never in the request's way, a missing table or function is ignored. The kind is
// who asked: forecast, geocoding, outlook, summit, summit-page (the summit pages' stored copy), nowcast,
// route, heights, planner, shadow, climate.
export function countRequest(url, { kind = 'other', calls = callWeight(url), db = supabase, now = Date.now(), log = logError } = {}) {
  const d = new Date(now)
  return Promise.resolve()
    .then(() => db.rpc('bump_open_meteo_calls', { p_day: d.toISOString().slice(0, 10), p_hour: d.getUTCHours(), p_calls: calls, p_kind: kind }))
    .then(({ data, error }) => {
      if (error) { if (!['PGRST202', 'PGRST205'].includes(error.code)) console.error('[open-meteo count]', error.message); return }
      const msg = quotaAlert(Number(data), now)
      if (msg) return log('open-meteo.quota', new Error(msg), { day: d.toISOString().slice(0, 10), calls: Number(data) })
    })
    .catch(e => console.error('[open-meteo count]', e?.message ?? e))
}

// ── the gate ──────────────────────────────────────────────────────────────────────────────────
// At most four requests to Open-Meteo in flight per instance, the rest wait their turn; callers asking
// the same URL while it is in flight share that one request, each with its own copy of the answer.
// Open-Meteo refuses bursts with 429 "Too many concurrent requests", per IP, and Vercel's addresses are
// shared with others: a forecast miss asked eight at once and lost its ten-model request (Vienna,
// 2026-11-10), twenty cities at once lost sixteen blends. The summit path had this gate to itself
// (2026-11-09) and its refusals went from 47 a day to none.
// A caller's time limit (timeoutMs) starts when its request leaves the queue, not while it waits its
// turn: in a burst the last in line would spend its seconds waiting and give up without having asked.
// The wait has its own limit, 10 s: a request still without a turn then fails (GateWaitError, in the
// thin-blend log like any other failure), so a flood of places cannot hold requests open without end.
// Twenty places at once wait about 3 s at Open-Meteo's usual speed.
// Our own server has a gate of its own, eight in flight per instance (owner, 2026-12-13, after the load test's stage
// at 100 visits a minute; the home-server session's figure for the server and the home line). The four above are the
// public service's rule against bursts from one address and stay its own. Apart, a slow answer of the one no longer
// holds a place the other needs: until then a 1 to 3 s read on our server kept a place from the public service's
// requests too. The wait for a turn is 10 s at both.
const send = (url, { timeoutMs, ...init } = {}) => fetch(url, timeoutMs ? { ...init, signal: AbortSignal.timeout(timeoutMs) } : init)
const gate = makeGate(send, 4, 10_000)
const selfGate = makeGate(send, 8, 10_000)

// why a request gave nothing, for the log that has to say so (forecast.partial): the last 60
const failures = []
const said = body => { try { return JSON.parse(body).reason ?? body } catch { return body } }
function noteFailure(url, status, reason) {
  failures.push({ at: Date.now(), url: String(url), status, reason: String(reason).slice(0, 120) })
  if (failures.length > 60) failures.shift()
}
// the failed requests since a moment whose URL holds `part` (a spot's "latitude=…&longitude=…"): status
// (0: no answer), the reason given, and which request it was (its models, else what it asked)
export function failuresSince(since, part = '') {
  return failures.filter(f => f.at >= since && f.url.includes(part)).map(({ url, status, reason }) => {
    const p = new URL(url).searchParams
    const asked = p.get('models') ?? ['current', 'hourly', 'minutely_15', 'daily'].map(k => p.get(k)).find(Boolean) ?? new URL(url).pathname
    return { status, reason, request: asked.length > 60 ? `${asked.slice(0, 57)}...` : asked }
  })
}

// fetch through the gate, a refusal or failure noted; the body of a refusal is read from a copy so the
// caller still gets it
export async function gatedFetch(url, init, through = gate) {
  let res
  try {
    res = (await through(String(url), init)).clone()
  } catch (e) {
    noteFailure(url, 0, e?.name ?? 'Error')
    throw e
  }
  if (!res.ok) {
    const reason = said(await res.clone().text().catch(() => ''))
    if (res.status === 429) noteAnswer(url, 429, reason)
    noteFailure(url, res.status, reason)
  }
  return res
}

// the same, counted (open_meteo_calls): the forecast's sources, the station calibration and everything
// getJson asks any Open-Meteo host (outlook, nowcast, summits, route weather, heights, the peak search's
// geocoding, and since 2026-11-11 the archive host for a place's climate table). Counted when asked, so
// the figure is an upper bound: a request Next answers from its own cache (route weather 15 min, heights
// a day) or that shares another's answer in the gate is counted as well.
export function openMeteoFetch(url, { kind, ...init } = {}) {
  const self = selfUrl(url)
  const share = self ? shadowShare() : 0
  const ours = Boolean(self) && !share && answersFirst(url) // a request our own server answers first
  if (ours && !selfPaused()) return viaSelf(url, self, kind, init)
  if (publicOff()) return refuse(url, self ? 'SelfPaused' : 'PublicOff')
  if (ours) return inPlaceOfSelf(url, kind, init) // our server is left out for now: the public service stands in
  void countRequest(url, { kind })
  const answer = gatedFetch(url, init)
  // the comparison run: the caller gets the public answer as always; a copy of it goes to the comparison
  if (share && Math.random() < share) answer.then(res => { if (res.ok) keepAlive(mirror(url, self, kind, res.clone())) }).catch(() => {})
  return answer
}

// ── our own server ────────────────────────────────────────────────────────────────────────────
// OPEN_METEO_SELF (https://host, no path): our own Open-Meteo server. Set, and switched on (the switch,
//   below), a request to one of the hosts in ON_SELF goes there first, same path and question. Unset,
//   nothing changes.
// OPEN_METEO_PUBLIC=off: the public service is never asked (its free tier is for non-commercial use;
//   set for good at launch). What our server cannot answer then fails, like any failed source.
// OPEN_METEO_SELF_ID, OPEN_METEO_SELF_SECRET: the Cloudflare Access service token of the tunnel in
//   front of our server (headers CF-Access-Client-Id and CF-Access-Client-Secret). They go to that
//   address only, and a redirect is refused, so they cannot follow one to another address.
// OPEN_METEO_SELF_TIMEOUT_MS: how long our server may take while the public service stands behind
//   it (4000). With the public service off it gets the caller's own limit.
// A failure (no answer, a redirect, 401, 403, 5xx) sends the same request to the public service while
// that is allowed. After SELF_FAILS failures in a row our server is left out for a minute, so an
// outage does not add its time limit to every request. 400, 404 and 429 are answers, not an outage:
// they do not count towards the pause (a 404 is a path our server does not serve).
// Two requests in a row that run into their time limit leave our server out for ten minutes: one alone
// is mostly a slow answer (at the 1.5 s a page waits, 5 to 10 % of a normal day's forecast requests),
// two back to back are a stall (owner, 2026-12-04). An answer in between starts the row again, and one
// alone still counts as one of the three failures. The ten minutes come from the stall they are for (owner,
// 2026-12-02: the tunnel dropped requests for about ten minutes after each full hour, each waited its
// full limit, and at a few requests a minute three failures in a row never came). Only while the
// public service stands behind: alone, a pause would leave nothing to ask.
// An answer without values is no answer (lib/open-meteo-own.js): the models our server left empty are
// asked from the public service and put into its answer; an answer that is empty altogether sends the
// whole request there.
// Counted as self:<kind> with requests only (weight 0): weighted calls are the public service's bill.
// self-fill:<kind>: an answer of ours that got models from the public service (those are counted under
// the kind itself, with their own weight); self-empty:<kind>: an answer of ours without any value.
const ON_SELF = new Set(['api.open-meteo.com', 'air-quality-api.open-meteo.com'])
const SELF_FAILS = 3
const SELF_PAUSE_MS = 60_000
const SELF_TIMEOUTS = 2
const SELF_TIMEOUT_PAUSE_MS = 10 * 60_000
// A background job's request is not judged at all: its time limits and failures start no pause, and its answers do
// not start a visitor's row again. Only a request a visitor waits for says whether our server is to be left out
// (owner, 2026-12-05, after the hourly station comparison's requests sent every visitor to the public service for
// ten minutes). The kinds no visitor waits for: the station comparison's summit requests.
const BACKGROUND_KINDS = new Set(['shadow'])
let selfFails = 0, selfTimeouts = 0, selfPausedUntil = 0
export const resetSelf = () => { selfFails = 0; selfTimeouts = 0; selfPausedUntil = 0; setting = { ...OFF, at: 0 }; settingLoad = null; atSource.clear(); fallback = { ...NO_FALLBACK } }

// The switch. Our server answers first only while the row open_meteo_self of the table settings says so
// (supabase/settings.sql): {"on": true, "models": ["icon_seamless", "ecmwf_ifs025"]}. A row in the database
// and not an environment variable, because a variable only reaches a new deployment, and a deployment
// empties every stored page: the switch has to work in the minute our server misbehaves. Read at most once
// a minute per server and in the background: no request waits for it, and until a first reading is in (a
// new server) the answer is "off". No row, a row without "on": true: off.
// A table that cannot be read (owner, 2026-12-13: "keep the last good reading of the switch row for up to 10
// minutes; a copy that never had a good reading stays off"): the row as last read stays in use for SETTING_KEEP_MS
// from that reading, so a database that does not answer for a moment does not send every request to the public
// service. Past that, and on a server that never read the row, the answer is "off".
// With the public service switched off (OPEN_METEO_PUBLIC) the row is not asked: our server is all there is.
// models: the model ids our server holds. A request's other models are asked from the public service and
// put into the same answer; a request that names no model is not narrowed. No list: every model is tried.
// box: [lat1, lon1, lat2, lon2], the box our server's sync covers, in the order of the sync's own
// --bounding-box. A request with a place outside it goes straight to the public service: our server is not
// asked, so nothing can count as its failure (owner, 2026-11-29; on dev New York's forecast took 5.6 s on
// first contact and our server was then left out for a minute). No box, or one that is no box: every place
// is tried on our server.
// status: true makes the health check read the server's status file ("is our server well").
const SETTING_MS = 60_000
const SETTING_KEEP_MS = 10 * 60_000
// at: when the row was last asked for; goodAt: when it was last read; kept: the last asking did not read it
const OFF = { on: false, models: null, box: null, status: false, goodAt: 0, kept: false }
let setting = { ...OFF, at: 0 }, settingLoad = null
// our server answers this request first: switched on, and every place asked lies inside its box
const answersFirst = url => { if (publicOff()) return true; const s = selfSetting(); return s.on && insideBox(url, s.box) }
export function loadSelfSetting(db = supabase) {
  settingLoad ??= Promise.resolve()
    .then(() => db.from('settings').select('value').eq('name', 'open_meteo_self').limit(1))
    // the row's value; null: read, and there is no row; undefined: the table could not be read
    .then(({ data }) => (Array.isArray(data) ? data[0]?.value ?? null : undefined), () => undefined)
    .then(value => {
      const now = Date.now()
      settingLoad = null
      if (value === undefined) return (setting = setting.goodAt && now - setting.goodAt <= SETTING_KEEP_MS ? { ...setting, at: now, kept: true } : { ...OFF, at: now })
      const models = Array.isArray(value?.models) ? value.models.filter(m => typeof m === 'string' && m) : []
      const b = value?.box
      const box = Array.isArray(b) && b.length === 4 && b.every(n => typeof n === 'number' && Number.isFinite(n)) && b[0] < b[2] && b[1] < b[3] ? b : null
      setting = { on: value?.on === true, models: models.length ? new Set(models) : null, box, status: value?.status === true, at: now, goodAt: now, kept: false }
      return setting
    })
  return settingLoad
}
function selfSetting(now = Date.now()) {
  if (now - setting.at >= SETTING_MS) void loadSelfSetting()
  // a kept reading ends at its ten minutes, not at the next asking
  if (setting.kept && now - setting.goodAt > SETTING_KEEP_MS) setting = { ...OFF, at: setting.at }
  return setting
}
const selfPaused = (now = Date.now()) => now < selfPausedUntil
export const publicOff = (env = process.env) => env.OPEN_METEO_PUBLIC === 'off'

// where our server answers this request, or null: unset, an address that is not https (the token must
// not travel in the clear; localhost is allowed for a rehearsal), or a host our server does not replace
export function selfUrl(url, env = process.env) {
  if (!env.OPEN_METEO_SELF) return null
  try {
    const u = new URL(url), base = new URL(env.OPEN_METEO_SELF)
    if (!ON_SELF.has(u.hostname)) return null
    if (base.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(base.hostname)) return null
    return `${base.origin}${u.pathname}${u.search}`
  } catch {
    return null
  }
}

// true when this failure starts a pause: the third in a row for a minute, the second time limit in a row for ten
function noteSelf(ok, timedOut = false, now = Date.now()) {
  selfTimeouts = timedOut ? selfTimeouts + 1 : 0
  if (ok) { selfFails = 0; return false }
  const stalled = selfTimeouts >= SELF_TIMEOUTS
  if (!stalled && ++selfFails < SELF_FAILS) return false
  selfFails = selfTimeouts = 0; selfPausedUntil = now + (stalled ? SELF_TIMEOUT_PAUSE_MS : SELF_PAUSE_MS)
  return true
}

// a request that is not sent: noted like a failed one, so the thin-blend log says why
function refuse(url, name) {
  noteFailure(url, 0, name)
  return Promise.reject(Object.assign(new Error(`Open-Meteo request not sent: ${name}`), { name }))
}

const selfToken = (env = process.env) => (env.OPEN_METEO_SELF_ID && env.OPEN_METEO_SELF_SECRET
  ? { 'CF-Access-Client-Id': env.OPEN_METEO_SELF_ID, 'CF-Access-Client-Secret': env.OPEN_METEO_SELF_SECRET }
  : {})

// How long our server may take while the public service stands behind it. 4 s (OPEN_METEO_SELF_TIMEOUT_MS), and
// never longer than the caller waits. The outlook, the heaviest question (eight days of ten models), up to its
// caller's own wait, at most 8 s (owner, 2026-11-30: in the first fifteen hours 18 outlooks waited the full 4 s
// and went to the public service whole, at about 8.6 weighted calls each). The questions a visitor waits for on a
// page (the forecast, a summit) get 1.5 s: a healthy answer takes 0.1 to 0.3 s (owner, 2026-12-02).
const OUTLOOK_SELF_MS = 8000
// A background job's own budget (owner, 2026-12-06: "own timeout budget, never counts toward the visitor skip"):
// its wait for our server is not the visitors' setting, so tuning that one never moves the job's, and its time
// limits are not judged (BACKGROUND_KINDS). A request a visitor waits for keeps its page limit even when it is
// not judged.
const BACKGROUND_SELF_MS = 4000
const PAGE_SELF_MS = 1500, PAGE_KINDS = new Set(['forecast', 'summit', 'summit-page'])
export function selfLimit(kind, callerMs, env = process.env) {
  const base = Number(env.OPEN_METEO_SELF_TIMEOUT_MS) || 4000
  const limit = kind === 'outlook' ? OUTLOOK_SELF_MS : PAGE_KINDS.has(kind) ? Math.min(PAGE_SELF_MS, base) : BACKGROUND_KINDS.has(kind) ? BACKGROUND_SELF_MS : base
  return Math.min(callerMs ?? limit, limit)
}

// does a model have data at one of the places a request asks about (MODEL_BOXES; a model without a box: everywhere)
export function coversAPlace(model, url) {
  const p = new URL(url).searchParams
  const lats = (p.get('latitude') ?? '').split(',').filter(Boolean).map(Number), lons = (p.get('longitude') ?? '').split(',').filter(Boolean).map(Number)
  if (!lats.length || lats.length !== lons.length || lats.some(Number.isNaN) || lons.some(Number.isNaN)) return true
  return lats.some((lat, i) => modelCovers(model, lat, lons[i]))
}

async function viaSelf(url, self, kind, init, env = process.env) {
  const alone = publicOff(env)
  const token = selfToken(env)
  // the models our server holds (the switch's row): only those are asked from it
  const asked = askedModels(url), held = alone ? null : setting.models
  const mine = held && asked.length ? asked.filter(m => held.has(m)) : asked
  if (held && asked.length && !mine.length) { void countRequest(url, { kind }); return gatedFetch(url, init) }
  const narrowed = mine.length < asked.length
  void countRequest(url, { kind: `self:${kind ?? 'other'}`, calls: 0 })
  let res, failed
  try {
    res = await gatedFetch(narrowed ? withModels(self, mine) : self, {
      ...init, headers: { ...Object.fromEntries(new Headers(init.headers ?? {})), ...token }, redirect: 'error',
      timeoutMs: alone ? init.timeoutMs ?? (Number(env.OPEN_METEO_SELF_TIMEOUT_MS) || 4000) : selfLimit(kind, init.timeoutMs, env),
    }, selfGate)
  } catch (e) {
    failed = e
  }
  const down = failed || res.status >= 500 || res.status === 401 || res.status === 403
  // the public service takes this request in place of our server, within the hour's cap: our server failed, or its
  // answer is not ok. Two answers are about the question and not about our server, and stay the public service's own
  // work: 400 (a question it does not take) and 404 (a path it does not serve). A 429 is no outage (no pause) but
  // says too many requests, and that is load
  let standIn = Boolean(down) || (!res.ok && res.status !== 400 && res.status !== 404)
  // a pause is counted once, when it starts (owner, 2026-11-30: "a counter entry for each pause after 3 failures")
  if (!BACKGROUND_KINDS.has(kind) && (down || res.ok) && noteSelf(!down, !alone && failed?.name === 'TimeoutError')) void countRequest(url, { kind: `self-pause:${kind ?? 'other'}`, calls: 0 })
  if (alone) { if (failed) throw failed; return res }
  if (res?.ok) {
    const own = await res.clone().json().catch(() => null)
    const part = narrowed ? withModels(url, mine) : url // what our server was asked, as the public service's address
    const blank = blankModels(part, own)
    if (blank !== 'all') {
      // a model whose area excludes every place asked has nothing there at the public service either: not asked
      // (owner, 2026-11-30; it answered 400 to 127 such requests in the morning)
      const missing = [...asked.filter(m => !mine.includes(m)), ...blank].filter(m => coversAPlace(m, url))
      if (!missing.length) return res
      // a list (several places) is not filled place by place: the public service answers it whole, below
      if (!Array.isArray(own)) {
        if (narrowed && mine.length === 1) nameSeries(part, own, mine[0])
        const filled = await fillFromPublic(url, own, missing, kind, init)
        if (filled) return filled
      }
    } else { standIn = true; void countRequest(url, { kind: `self-empty:${kind ?? 'other'}`, calls: 0 }) }
  }
  if (standIn) return inPlaceOfSelf(url, kind, init)
  void countRequest(url, { kind })
  return gatedFetch(url, init)
}

// ── the public service in place of our own server: a cap an hour ─────────────────────────────
// When our server fails, gives an answer without any value, or is left out after failures, the same request goes
// to the public service. A visit to a new place is about 9 requests or 16 to 17 weighted calls, so a busy hour
// without our server would use up the public service's 10,000 calls a day within minutes. Owner, 2026-12-13: "past
// a set number of public calls per hour ..., serve the last full forecast or a thin one instead of falling back";
// "the 150-an-hour public fallback cap, behind an env switch that is ON by default".
// - FALLBACK_AN_HOUR weighted calls an hour, all server copies together: such a request is counted under
//   fallback:<kind> in place of <kind>, and what this copy let through itself counts at once. The counter's rows of
//   the hour are read once a minute, and again as soon as this copy has let a tenth of the cap through since its
//   last reading: a copy is never more than that tenth ahead of what the others wrote. A reading only ever raises
//   what a copy knows (its own latest requests may not be in the counter yet). 150 an hour is at most 3,600 a day
//   beside the 3,900 to 5,000 a normal day uses.
// - A reading that fails, or takes longer than FALLBACK_READ_MS (the database client would try a 503 again for
//   seven seconds), is given up: the copy goes on with what it knows and asks again in the next minute. No request
//   waits longer for the counter than that second.
// - Past the cap the request is not sent and fails as FallbackCap, like any failed source: the forecast is then the
//   last full one or a thin one (app/api/forecast/route.js); outlook, nowcast and summit have no other source.
// - Checked and counted in one step, with nothing waited for in between, so requests at the same moment cannot
//   pass together; a request that was sent counts whether or not the public service answers.
// - Not capped: what the public service does in its own right (a place outside our server's area, models our
//   server does not hold or has lost, the place search, the archive), a 400 or 404 of our server (an answer about
//   the question, not a failure; every other answer that is not ok is capped, a 429 among them),
//   and the height lookups, which have a day's budget each and keep their kind for it (lib/route/height-store.js).
// - OPEN_METEO_FALLBACK_CAP=off takes the cap away, a number sets another one (0: nothing goes to the public service
//   in place of our server): a variable, so the same build can be redeployed without it.
export const FALLBACK_AN_HOUR = 150
const FALLBACK_READ_MS = 1000
const OWN_BUDGET = new Set(['route-heights', 'saved-heights', 'weather-heights'])
function fallbackCap(env = process.env) {
  const set = env.OPEN_METEO_FALLBACK_CAP?.trim(), n = Number(set) // typed by hand in Vercel: spaces around it do not count
  return set === 'off' ? Infinity : set && Number.isFinite(n) && n >= 0 ? n : FALLBACK_AN_HOUR
}
// used: the hour's calls as far as this copy knows; since: what it let through since its last reading; read: that reading worked
const NO_FALLBACK = { hour: '', used: 0, since: 0, readAt: 0, read: false, reading: null }
let fallback = { ...NO_FALLBACK }
async function inPlaceOfSelf(url, kind, init, { db = supabase, env = process.env } = {}) {
  const cap = fallbackCap(env)
  if (cap === Infinity || OWN_BUDGET.has(kind)) { void countRequest(url, { kind }); return gatedFetch(url, init) }
  const hour = new Date().toISOString().slice(0, 13)
  if (fallback.hour !== hour) fallback = { ...NO_FALLBACK, hour }
  const tally = fallback
  // asked again after each wait: those who waited together go on one by one, and the tenth may be used up again
  // before the last of them has its turn. After a reading that did not work the copy does not ask before the minute is over.
  while (Date.now() - tally.readAt > 60_000 || (tally.read && tally.since >= Math.max(1, cap / 10))) {
    // one reading for everyone who arrives while it is under way
    tally.reading ??= Promise.resolve()
      .then(() => db.from('open_meteo_calls').select('calls').eq('day', hour.slice(0, 10)).eq('hour', Number(hour.slice(11))).like('kind', 'fallback:%').abortSignal(AbortSignal.timeout(FALLBACK_READ_MS)))
      .then(({ data }) => { tally.read = Array.isArray(data); if (tally.read) tally.used = Math.max(tally.used, data.reduce((sum, r) => sum + Number(r.calls || 0), 0)) }, () => { tally.read = false })
      .finally(() => { tally.readAt = Date.now(); tally.since = 0; tally.reading = null })
    await tally.reading
  }
  const calls = callWeight(url)
  if (tally.used + calls > cap) return refuse(url, 'FallbackCap')
  tally.used += calls
  tally.since += calls
  void countRequest(url, { kind: `fallback:${kind ?? 'other'}`, calls })
  return gatedFetch(url, init)
}

// The models our server did not answer (or does not hold), asked from the public service and put into our
// server's answer. Without the public service's part the answer goes out as it is: those models have no
// values, which every reader skips. null when the two answers are about different hours: the caller then
// asks the public service the whole request. "current" is not split by model and stays ours.
async function fillFromPublic(url, own, models, kind, init) {
  const part = withoutParam(withModels(url, models), 'current')
  void countRequest(part, { kind })
  void countRequest(url, { kind: `self-fill:${kind ?? 'other'}`, calls: 0 })
  let pub = null
  try {
    const res = await gatedFetch(part, init)
    if (res.ok) pub = await res.json()
  } catch { /* noted by the gate */ }
  if (pub && !mergeModels(url, own, pub, models)) return null
  return Response.json(own)
}

// ── is our server well (GET /api/health/meteo) ───────────────────────────────────────────────
// One small question, outside the gate and not counted: today's and tomorrow's hours for Vienna (inside any box the
// server syncs), the temperature from every model it is meant to hold (the switch's row). Well means: an
// answer in time, a value for the current hour from each of those models, and data that reaches AHEAD_MIN
// hours on. That last one is how a sync that stopped shows before the data runs out; with a model whose
// forecast is 48 hours long it shows about 42 hours after the last good run, so it is a late alarm, and
// the comparison run stays the early one. Whether the server is switched on ("answering") is reported and
// does not decide: it can be watched before it is trusted. Nothing in the result says where the server is.
//
// The early alarm for a sync that stopped (owner, 2026-11-29: "within hours, not ~42"). The server's image
// does not serve its run files, and its raw data route stays closed, so the server writes a small status
// file by cron and serves it read-only through the same tunnel and token (owner, the same evening):
//   GET /sync-status.json
//   { "written": <unix seconds>,
//     "runs": { "<data folder>": { "last_run_initialisation_time": s, "last_run_availability_time": s,
//                                  "update_interval_seconds": s }, ... } }
// that is, when the file was written and, per folder, the three numbers of the folder's own
// data/<folder>/static/meta.json, which the sync brings with every run. Read only while the row says
// "status": true. Only the folders of the row's models are looked at (owner, 2026-11-30: "a model that is
// not in the row must never raise an alarm"); which folders a model reads, and which of them are the same grid
// stored two ways, is lib/open-meteo-own.js MODEL_FOLDERS. A part is too old when no newer run has arrived for
// twice the model's own interval in the fresher of its folders (runState). Before a part is called old, the
// public service's run file for that folder is read: when that has no newer run either, the model is late at
// its source and our sync is not the cause ("lateAtSource", no alarm; not asked while the public service is
// switched off). "run times unreadable", an alarm: a file that is not there, lists nothing, or was written more
// than STATUS_OLD_MS ago (the cron has stopped); a row model's folder without its times ("unreadable"); a row
// model with no folder in the file at all ("notInFile"). A check that cannot see says so. A row model the
// table does not know is named ("unwatched") and raises no alarm by itself.
const STATUS_PATH = '/sync-status.json'
const STATUS_OLD_MS = 30 * 60_000
const SOURCE_MS = 30 * 60_000
// The source has a newer run than ours: for this long after it arrived there, our sync is on its way and not
// stalled (owner, 2026-12-03: "Yes to the 'catching up' rule (90 minutes)"; that day the new run of a model that
// had been stuck for a day and a half was at the public service at 17:47 UTC and on our server at 17:52).
const CATCH_UP_MS = 90 * 60_000
const atSource = new Map() // folder -> { at, began, arrived, end }: the public service's newest run, as last asked
const readJson = async (url, headers, env) => {
  try {
    const res = await fetch(url, { headers, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(Number(env.OPEN_METEO_SELF_TIMEOUT_MS) || 4000) })
    return res.ok ? await res.json() : null
  } catch { return null }
}
// What the public service's own run file says about a folder (also that it said nothing), remembered for half an
// hour: the health address is public, and in a stall every check would ask it about every old folder
async function sourceRun(folder, env, now) {
  let source = atSource.get(folder)
  if (!source || now - source.at >= SOURCE_MS) {
    const url = `https://api.open-meteo.com/data/${folder}/static/meta.json`
    void countRequest(url, { kind: 'health' })
    const theirs = await readJson(url, {}, env) // the public service: never the token
    const time = v => (Number(v) > 0 ? Number(v) : null)
    if (atSource.size >= 200) atSource.clear()
    atSource.set(folder, source = { at: now, began: theirs ? Number(theirs.last_run_initialisation_time) : null, arrived: time(theirs?.last_run_availability_time), end: time(theirs?.data_end_time) })
  }
  return source
}
// answers [what the check says about the runs, the status file's folders]
async function runTimes(origin, models, env, now) {
  const file = await readJson(`${origin}${STATUS_PATH}`, selfToken(env), env)
  const runs = file?.runs && typeof file.runs === 'object' && !Array.isArray(file.runs) ? file.runs : {}
  const written = Number(file?.written) * 1000
  const fileState = !file ? 'not readable' : !(written > 0) || now - written > STATUS_OLD_MS ? 'old' : Object.keys(runs).length ? 'ok' : 'empty'
  const out = { file: fileState, watched: 0, old: [], unreadable: [], lateAtSource: [], catchingUp: [], notInFile: [], unwatched: [] }
  if (fileState !== 'ok') return [out, {}]
  const { parts, unwatched, notInFile } = watchedParts([...models, AIR_QUALITY], runs)
  Object.assign(out, { watched: parts.length, unwatched, notInFile })
  await Promise.all(parts.map(async part => {
    const present = part.filter(f => Object.hasOwn(runs, f))
    const judged = present.map(f => ({ folder: f, ours: runs[f], state: runState(runs[f], now) })).filter(x => x.state)
    if (!judged.length) { out.unreadable.push(present[0]); return }
    const { folder, ours, state } = judged.reduce((a, b) => (b.state.hours < a.state.hours ? b : a))
    if (!state.old) return
    if (!publicOff(env)) {
      const source = await sourceRun(folder, env, now)
      if (source.began != null && !(source.began > Number(ours.last_run_initialisation_time))) { out.lateAtSource.push(folder); return }
      if (source.began != null && source.arrived != null && now - source.arrived * 1000 < CATCH_UP_MS) { out.catchingUp.push(folder); return }
    }
    out.old.push(folder)
  }))
  for (const k of ['old', 'unreadable', 'lateAtSource', 'catchingUp']) out[k].sort()
  return [out, runs]
}

// A model whose data ends within AHEAD_MIN hours, or that has no value for the current hour: whose gap is it?
// "Short at the source", and no alarm, when the status file shows none of its folders old or unreadable on our
// server (we hold the source's newest run, or are within the catching-up time), and, for a model that is one
// folder, the public service's own run file does not reach further than our data (a run that arrived here in
// part would). Otherwise, also when the check cannot see (no status file, a run file that cannot be read), the
// gap counts as ours. Answers what the bot's log line needs (model, hours, run), or null.
// 4 December 2026, 03:00 to 10:40 UTC: 503 "data running out" for CMA GRAPES, whose runs had become short at
// Open-Meteo itself (24 hours of data); our server held exactly what the public service held.
const SOURCE_SLACK_MS = 3 * 3_600_000 // one coarse step of a 3-hourly model
async function shortAtSource({ model, hours, lastMs }, runs, folders, firstMs, env, now) {
  if (!runs || runs.file !== 'ok') return null
  const parts = (Object.hasOwn(MODEL_FOLDERS, model) ? MODEL_FOLDERS[model] : []).map(p => p.filter(f => Object.hasOwn(folders, f))).filter(p => p.length)
  if (!parts.length) return null
  const mine = new Set([...runs.old, ...runs.unreadable])
  if (parts.flat().some(f => mine.has(f))) return null
  const catching = parts.flat().some(f => runs.catchingUp.includes(f))
  if (!catching && parts.length === 1 && parts[0].length === 1 && !publicOff(env)) {
    const source = await sourceRun(parts[0][0], env, now)
    if (source.end == null || source.end * 1000 - (lastMs ?? firstMs) > SOURCE_SLACK_MS) return null
  }
  const run = Math.max(...parts.flat().map(f => Number(folders[f]?.last_run_initialisation_time)).filter(n => n > 0))
  return { model, hoursAhead: hours, run: Number.isFinite(run) ? new Date(run * 1000).toISOString() : null }
}
const PROBE = 'https://api.open-meteo.com/v1/forecast?latitude=48.21&longitude=16.37&hourly=temperature_2m&forecast_days=2&timezone=GMT'
export const AHEAD_MIN = 6
export async function selfHealth(env = process.env, now = Date.now()) {
  const { on, models, box, status: readsStatusFile } = await loadSelfSetting()
  const url = models ? `${PROBE}&models=${[...models].join(',')}` : PROBE
  const self = selfUrl(url, env)
  if (!self) return { ok: true, set: false, answering: false }
  const started = Date.now()
  let json = null, status = 0
  try {
    const res = await fetch(self, { headers: selfToken(env), redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(Number(env.OPEN_METEO_SELF_TIMEOUT_MS) || 4000) })
    status = res.status
    if (res.ok) json = await res.json()
  } catch { /* no answer: status 0, and no word of the error, which can name the address */ }
  // a regional model that does not cover Vienna is not in the answer at all (seen on the real server,
  // 2026-11-29: AROME France HD, MET Nordic): the model's area, no fault, and reported as such
  const asked = models && models.size > 1 ? [...models] : []
  const absent = json ? asked.filter(m => !Array.isArray(json.hourly?.[`temperature_2m_${m}`])) : []
  const judged = json ? blankModels(url, json, now) : 'all'
  const blank = judged === 'all' ? 'all' : judged.filter(m => !absent.includes(m))
  const present = asked.filter(m => !absent.includes(m))
  const ahead = json ? hoursAhead(url, json, now, asked.length ? present : null) : null
  // each model's own reach, and the model behind the hours (the first that ends soonest)
  const reach = json && present.length ? reachByModel(url, json, now, present) : []
  const shortest = reach.length ? reach.reduce((a, b) => ((b.hours ?? -1) < (a.hours ?? -1) ? b : a)) : null
  const [runs, folders] = json && readsStatusFile ? await runTimes(new URL(self).origin, models ? [...models] : [], env, now) : [null, null]
  // the models that end within AHEAD_MIN hours or have no value now, and those of them that are short at the source
  const soon = r => r.hours == null || r.hours < AHEAD_MIN || (blank !== 'all' && blank.includes(r.model))
  const firstMs = json?.hourly?.time?.[0] ? Date.parse(`${json.hourly.time[0]}:00Z`) : now
  const excused = []
  if (blank !== 'all') for (const r of reach.filter(soon)) { const s = await shortAtSource(r, runs, folders, firstMs, env, now); if (s) excused.push(s) }
  const atSource = new Set(excused.map(s => s.model))
  const blankOurs = blank === 'all' ? blank : blank.filter(m => !atSource.has(m))
  const runningOut = reach.length ? reach.some(r => !atSource.has(r.model) && soon(r)) : ahead == null || ahead < AHEAD_MIN
  // two models short at the source at once point to the public service, not to one model (owner, 2026-12-04): the alarm
  const state = !json ? 'no answer' : blank === 'all' ? 'no values' : blankOurs.length ? 'models without values'
    : runs && (runs.file !== 'ok' || runs.unreadable.length || runs.notInFile.length) ? 'run times unreadable' : runs?.old.length ? 'runs too old'
    : runningOut ? 'data running out' : excused.length >= 2 ? 'models short at the source' : 'ok'
  return {
    ok: state === 'ok', set: true, answering: publicOff(env) || (on && !shadowShare(env)), state, status, ms: Date.now() - started,
    models: models ? models.size : null, withoutValues: blank === 'all' ? null : blank, notAtProbePlace: absent, hoursAhead: ahead,
    aheadModel: shortest?.model ?? null, shortAtSource: excused, box, ...(runs ? { runs } : {}),
  }
}

// ── the comparison run (shadow mode) ─────────────────────────────────────────────────────────
// OPEN_METEO_SHADOW (a share: 0.2 is one request in five) together with OPEN_METEO_SELF: the public
// service answers every request as before, and that share is asked from our server as well, once the
// public answer is in hand and never in a visitor's way (outside the gate, at most MIRROR_MAX at a
// time, the rest skipped). Nothing a visitor sees comes from our server in this mode.
// Each pair is compared and counted (open_meteo_calls, requests only):
//   mirror:same, mirror:differ (a value further apart than rounding explains), mirror:missing (a value
//   the public service gave and ours did not), mirror:failed (no usable answer from ours)
//   and how long ours took to answer: mirror:1s, mirror:2s, mirror:4s, mirror:slow
// The first MIRROR_NOTES pairs of a UTC day that are not "same" go to the error log (open-meteo.mirror,
// a note: lib/health.js) with what differed; the place is kept to one decimal, as everywhere in that log.
// Ignored while the public service is off: there is nothing to compare with.
const MIRROR_MAX = 2
const MIRROR_NOTES = 20
const MIRROR_LIMIT_MS = 10_000
let mirroring = 0
let mirrorNotes = { day: '', n: 0 }
export const resetMirror = () => { mirroring = 0; mirrorNotes = { day: '', n: 0 } }

export const shadowShare = (env = process.env) => {
  const share = Number(env.OPEN_METEO_SHADOW)
  return share > 0 && share <= 1 && !publicOff(env) ? share : 0
}

// two values are apart when rounding cannot explain it: more than 0.11, or more than 1 % for large ones
const apart = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) > Math.max(0.11, Math.abs(a) * 0.01) : a !== b)
const BLOCKS = ['current', 'minutely_15', 'hourly', 'daily']

// What our server's answer lacks or says differently, against the public one (pure). An elevation
// answer is one list; a forecast answer has blocks of lists (single values in "current").
export function compareAnswers(pub, own) {
  const out = { result: 'same', values: 0, missing: 0, differ: 0, maxDiff: 0, worst: null, missingKeys: [] }
  if (!own || typeof own !== 'object') return { ...out, result: 'failed' }
  const pairs = []
  if (Array.isArray(pub?.elevation)) pairs.push(['elevation', pub.elevation, own.elevation])
  for (const block of BLOCKS) {
    const a = pub?.[block], b = own[block]
    if (!a) continue
    // not the same hours: comparing value by value would say nothing
    const t0 = x => (Array.isArray(x?.time) ? x.time[0] : x?.time)
    if (b && t0(a) !== t0(b)) { out.differ++; out.worst ??= `${block}.time`; continue }
    for (const [k, v] of Object.entries(a)) if (k !== 'time' && k !== 'interval') pairs.push([`${block}.${k}`, v, b?.[k]])
  }
  for (const [key, a, b] of pairs) {
    const as = Array.isArray(a) ? a : [a], bs = Array.isArray(b) ? b : [b]
    let lacking = 0
    as.forEach((x, i) => {
      if (x == null) return
      out.values++
      const y = bs[i]
      if (y == null) { lacking++; return }
      if (!apart(x, y)) return
      out.differ++
      const d = typeof x === 'number' && typeof y === 'number' ? Math.round(Math.abs(x - y) * 100) / 100 : 0
      if (d > out.maxDiff || out.worst == null) { out.maxDiff = Math.max(d, out.maxDiff); out.worst = key }
    })
    if (lacking) { out.missing += lacking; out.missingKeys.push(key) }
  }
  out.result = out.missing ? 'missing' : out.differ ? 'differ' : 'same'
  return out
}

// keeps the function alive until the comparison is done (Next's after()); outside a request, as in a
// test, there is nothing to keep alive and the comparison simply runs
function keepAlive(promise) {
  import('next/server').then(m => m.after(() => promise)).catch(() => {})
}

async function mirror(url, self, kind, publicAnswer, env = process.env) {
  if (mirroring >= MIRROR_MAX) return
  mirroring++
  const started = Date.now()
  let own = null, status = 0
  try {
    const res = await fetch(self, { headers: selfToken(env), redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(MIRROR_LIMIT_MS) })
    status = res.status
    if (res.ok) own = await res.json()
  } catch (e) {
    status = e?.name ?? 'Error'
  } finally {
    mirroring--
  }
  const ms = Date.now() - started
  try {
    const found = compareAnswers(await publicAnswer.json(), own)
    void countRequest(url, { kind: `mirror:${found.result}`, calls: 0 })
    if (own) void countRequest(url, { kind: `mirror:${ms < 1000 ? '1s' : ms < 2000 ? '2s' : ms < 4000 ? '4s' : 'slow'}`, calls: 0 })
    if (found.result === 'same') return
    const day = new Date().toISOString().slice(0, 10)
    if (mirrorNotes.day !== day) mirrorNotes = { day, n: 0 }
    if (mirrorNotes.n++ >= MIRROR_NOTES) return
    const p = new URL(url).searchParams
    const coarse = k => (p.get(k) ?? '').split(',').map(v => (Number.isFinite(Number(v)) && v !== '' ? Number(v).toFixed(1) : '')).join(',')
    const what = found.result === 'failed' ? `no usable answer (${status})`
      : found.result === 'missing' ? `${found.missing} of ${found.values} values missing, first in ${found.missingKeys[0]}`
      : `${found.differ} of ${found.values} values differ, most in ${found.worst} (by ${found.maxDiff})`
    await logError('open-meteo.mirror', new Error(`our server, ${kind ?? 'other'}: ${what}`), {
      kind: kind ?? 'other', result: found.result, status, ms, path: new URL(url).pathname, place: `${coarse('latitude')};${coarse('longitude')}`,
      models: p.get('models'), values: found.values, missing: found.missing, differ: found.differ, maxDiff: found.maxDiff, worst: found.worst,
      missingKeys: found.missingKeys.slice(0, 8),
    })
  } catch (e) {
    console.error('[open-meteo mirror]', e?.message ?? e)
  }
}
