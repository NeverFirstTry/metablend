// What an answer from our own Open-Meteo server holds, and how its gaps are filled from the public service
// (pure; the gate in lib/open-meteo.js and GET /api/health/meteo use it).
//
// Our server answers 200 with empty values where it has no data: a place outside the box it syncs, a model it
// does not hold, a sync that stopped until the data ran out. The public service has values there, so "empty"
// from our server means "not answered", model by model:
//   - a model none of whose series holds a value, or
//   - a model with values earlier or later and none at the current step (hourly, minutely_15)
// is asked from the public service and put into the answer. Zero is a value. Two things cannot be told from
// the answer alone and stay as they are: a model that ends earlier than it does on the public service (a
// model's normal end looks the same), and a single variable a model lacks (the normal case for rain chance).
// The comparison run (OPEN_METEO_SHADOW) counts both as "missing".
const SERIES = ['hourly', 'minutely_15', 'daily']
const params = url => new URL(url).searchParams
const list = (p, k) => (p.get(k) ?? '').split(',').filter(Boolean)
const blank = v => v == null || (typeof v === 'number' && !Number.isFinite(v))

export const askedModels = url => list(params(url), 'models')
// Does every place a request asks about lie inside the box our server's sync covers? box: [lat1, lon1, lat2,
// lon2], the order of the sync's own --bounding-box. Inside the box data is guaranteed; a request with a place
// outside is the public service's from the start. No box, or a request without a place: nothing to keep out.
export function insideBox(url, box) {
  if (!box) return true
  const p = params(url), lats = list(p, 'latitude').map(Number), lons = list(p, 'longitude').map(Number)
  if (!lats.length) return true
  const [lat1, lon1, lat2, lon2] = box
  return lats.length === lons.length && lats.every((lat, i) => lat >= lat1 && lat <= lat2 && lons[i] >= lon1 && lons[i] <= lon2)
}
// On the address as text, not through URL.searchParams: that would write the commas as %2C, and the address
// would no longer read like the one the caller built (the failure log and the tests quote it)
export const withModels = (url, models) => String(url).replace(/([?&]models=)[^&]*/, `$1${models.join(',')}`)
export const withoutParam = (url, key) => String(url).replace(new RegExp(`([?&])${key}=[^&]*(&|$)`), (all, lead, tail) => (tail ? lead : ''))

// The step of a time axis that holds "now" (the axis is in the place's own time; the answer says its offset),
// or -1 when the axis does not hold now: a day ahead, a day past, dates without hours
function nowStep(time, offsetSec, now) {
  if (!Array.isArray(time) || typeof time[0] !== 'string' || time[0].length < 16) return -1
  const at = i => Date.parse(`${time[i]}Z`)
  const local = now + (Number(offsetSec) || 0) * 1000
  let i = -1
  while (i + 1 < time.length && at(i + 1) <= local) i++
  if (i < 0) return -1
  return local - at(i) < Math.max(time.length > 1 ? at(1) - at(0) : 0, 3_600_000) ? i : -1
}

// do these series hold a value: anywhere, and at the current step where the axis holds it
function answered(block, keys, name, offsetSec, now) {
  const series = keys.map(k => block?.[k]).filter(Array.isArray)
  if (!series.some(s => s.some(v => !blank(v)))) return false
  if (name === 'daily') return true
  const i = nowStep(block.time, offsetSec, now)
  return i < 0 || series.some(s => !blank(s[i]))
}

// Which of a request's models our server did not answer: 'all' (the whole request goes to the public
// service), or the models to ask it for, possibly none. A request for one model, or one that names none,
// has plain series names and is judged as a whole; so are heights (every point needs one) and "current".
export function blankModels(url, json, now = Date.now()) {
  if (!json || typeof json !== 'object' || json.error) return 'all'
  // several places in one request (a route): a list, one answer per place. Answered when every place is; a
  // part from the public service cannot be put into a list place by place, so otherwise it answers the whole list
  if (Array.isArray(json)) return json.length && json.every(one => { const b = blankModels(url, one, now); return Array.isArray(b) && !b.length }) ? [] : 'all'
  const p = params(url)
  if (new URL(url).pathname.includes('/elevation')) return Array.isArray(json.elevation) && json.elevation.length && !json.elevation.some(blank) ? [] : 'all'
  const current = list(p, 'current')
  if (current.length && current.every(k => blank(json.current?.[k]))) return 'all'
  const models = list(p, 'models'), blocks = SERIES.filter(b => p.has(b))
  const has = keysOf => blocks.every(b => answered(json[b], keysOf(b), b, json.utc_offset_seconds, now))
  if (models.length < 2) return has(b => list(p, b)) ? [] : 'all'
  const out = models.filter(m => !has(b => list(p, b).map(v => `${v}_${m}`)))
  return out.length === models.length ? 'all' : out
}

// An answer for one model has plain series names ("temperature_2m"); as a part of an answer for several they
// carry the model's name ("temperature_2m_icon_d2"). The units block is left alone: nothing reads it.
export function nameSeries(url, json, model) {
  const p = params(url)
  for (const b of SERIES) for (const v of list(p, b)) {
    if (!json?.[b] || !(v in json[b])) continue
    json[b][`${v}_${model}`] = json[b][v]
    delete json[b][v]
  }
}

// Puts the public service's series for `models` into our server's answer: both were asked the same question,
// the public service for those models only. A model is taken whole, so a variable the public service has no
// series for is empty. False, and nothing touched, when the two answers are not about the same hours.
export function mergeModels(url, own, pub, models) {
  const p = params(url), blocks = SERIES.filter(b => p.has(b))
  const sameHours = b => Array.isArray(own?.[b]?.time) && Array.isArray(pub?.[b]?.time) && own[b].time.length === pub[b].time.length && own[b].time[0] === pub[b].time[0]
  if (!blocks.every(sameHours)) return false
  // Several models asked and plain series names in the answer: only one of them has data at this place, and
  // Open-Meteo then names its series as in an answer for a single model, without saying which model it is
  if (models.length > 1 && blocks.some(b => list(p, b).some(v => v in pub[b]))) return false
  for (const b of blocks) for (const m of models) for (const v of list(p, b)) {
    own[b][`${v}_${m}`] = pub[b][models.length === 1 ? v : `${v}_${m}`] ?? own[b].time.map(() => null)
  }
  return true
}

// Is a folder's newest run too old? `meta` is the server's data/<folder>/static/meta.json, which the sync
// brings with every run: when the run began, when it arrived, how often the model comes. Too old: no newer
// run has arrived for twice that interval. The clock starts when the run arrived, not when it began: a run
// of ECMWF's arrives 7.8 hours after it began and the next one six hours later, so counted from the
// beginning every run would be "too old" for two hours of each cycle. null: the file does not hold its times.
export function runState(meta, now = Date.now()) {
  const arrived = Number(meta?.last_run_availability_time), every = Number(meta?.update_interval_seconds)
  if (!(arrived > 0) || !(every > 0)) return null
  const age = now / 1000 - arrived, began = Number(meta.last_run_initialisation_time)
  // at least 3 hours, so an hourly model is not old the moment the sync runs late (owner, 2026-11-30)
  return { old: age > Math.max(2 * every, 3 * 3600), hours: Math.round(age / 360) / 10, every: every / 3600, run: began > 0 ? new Date(began * 1000).toISOString() : null }
}

// How many hours past the current one the hourly data reaches, for the model that ends first; null when a
// model has nothing from the current hour on. The health check reads it: a sync that stopped shows here
// before the data runs out.
// `only`: judge these of the request's models (a regional model that does not cover the place is not in the answer).
export function hoursAhead(url, json, now = Date.now(), only = null) {
  const p = params(url), h = json?.hourly
  const i = nowStep(h?.time, json?.utc_offset_seconds, now)
  if (i < 0) return null
  const models = list(p, 'models'), vars = list(p, 'hourly')
  const lastValue = m => Math.max(-1, ...vars.map(v => h[models.length > 1 ? `${v}_${m}` : v]).map(s => (Array.isArray(s) ? s.findLastIndex(v => !blank(v)) : -1)))
  const judged = only ?? (models.length ? models : [''])
  if (!judged.length) return null
  const end = Math.min(...judged.map(lastValue))
  return end < i ? null : end - i
}

// The same per model, for an answer that names its models: the hours from the current hour to the model's last value
// (null: it has none for the current hour or later) and the moment of that last value (null: no value in the answer
// at all). The health check names the model behind its hours with it (4 December 2026: "13 hours ahead", and whose?).
export function reachByModel(url, json, now = Date.now(), models = []) {
  const p = params(url), h = json?.hourly
  const i = nowStep(h?.time, json?.utc_offset_seconds, now)
  if (i < 0) return []
  const vars = list(p, 'hourly'), named = list(p, 'models').length > 1
  return models.map(model => {
    const last = Math.max(-1, ...vars.map(v => h[named ? `${v}_${model}` : v]).map(s => (Array.isArray(s) ? s.findLastIndex(v => !blank(v)) : -1)))
    return { model, hours: last < i ? null : last - i, lastMs: last < 0 ? null : Date.parse(`${h.time[last]}:00Z`) - (Number(json.utc_offset_seconds) || 0) * 1000 }
  })
}

// The data folders each model id reads on our server, as Open-Meteo's own source resolves the id at our server's
// version (Sources/App/Controllers/ForecastapiController.swift and Gfs/PrecipitationProbability.swift, tag 1.8.0,
// read 2026-12-03), named as on the server's disk and in its status file. Each inner list is one part of the model.
// Several names in one part are the same grid stored two ways: DWD's regular and native grids, of which DWD stopped
// the regular ones on 30 November 2026; a part is as fresh as the fresher of its folders. Two data sets that are not
// one grid (ICON-D2's rapid update, hourly and in 15-minute steps) are two parts. Parts the sync does not keep (the
// model-level grids, the US, Canadian and Japanese regional grids, UKMO, KNMI's Netherlands grid, the old GEM
// generation) are left out; a part that is not in the status file is not judged. Every model names all it reads
// itself, best_match included with its regional mixes inside the box: a model that leaves the row must not take
// the watch over a folder with it that another model of the row still reads (icon_seamless did, 1 December 2026).
const ICON_GLOBAL = ['dwd_icon', 'dwd_icon_global_native'], ICON_EU = ['dwd_icon_eu', 'dwd_icon_eu_native']
const ICON_D2 = [['dwd_icon_d2', 'dwd_icon_d2_native'], ['dwd_icon_d2_15min', 'dwd_icon_d2_native_15min'], ['dwd_icon_d2_ruc_native'], ['dwd_icon_d2_ruc_native_15min']]
const ICON_EPS = [['dwd_icon_eps', 'dwd_icon_global_eps_native'], ['dwd_icon_eu_eps', 'dwd_icon_eu_eps_native']]
const GEFS = [['ncep_gefs05'], ['ncep_gefs025']]
const AROME = [['meteofrance_arome_france0025'], ['meteofrance_arome_france_hd'], ['meteofrance_arome_france0025_15min'], ['meteofrance_arome_france_hd_15min']]
export const MODEL_FOLDERS = {
  best_match: [['ncep_gfs013'], ['ncep_gfs025'], ['ecmwf_ifs025'], ['ecmwf_ifs'], ICON_GLOBAL, ...GEFS, ['ecmwf_ifs025_ensemble'], ...ICON_EPS,
    ICON_EU, ...ICON_D2, ['metno_nordic_pp'], ['dmi_harmonie_arome_europe'], ['meteofrance_arpege_europe'], ...AROME],
  ecmwf_ifs025: [['ecmwf_ifs025'], ['ecmwf_ifs025_ensemble']],
  ecmwf_aifs025_single: [['ecmwf_aifs025_single']],
  icon_seamless: [ICON_GLOBAL, ICON_EU, ...ICON_D2, ...ICON_EPS],
  icon_d2: [...ICON_D2, ['dwd_icon_d2_eps', 'dwd_icon_d2_eps_native']],
  gfs_seamless: [['ncep_gfs013'], ['ncep_gfs025'], ...GEFS],
  gem_seamless: [['cmc_gem_gdps_15km'], ['cmc_gem_gdps_15km_upper_level'], ['cmc_gem_rdps_10km'], ['cmc_gem_geps']],
  jma_seamless: [['jma_gsm']],
  cma_grapes_global: [['cma_grapes_global']],
  chmi_aladin_central_europe_2km: [['chmi_aladin_central_europe_2km']],
  meteoswiss_icon_ch1: [['meteoswiss_icon_ch1'], ['meteoswiss_icon_ch1_ensemble']],
  italia_meteo_arpae_icon_2i: [['italia_meteo_arpae_icon_2i']],
  knmi_harmonie_arome_europe: [['knmi_harmonie_arome_europe']],
  dmi_harmonie_arome_europe: [['dmi_harmonie_arome_europe']],
  metno_nordic: [['metno_nordic_pp']],
  meteofrance_seamless: [['meteofrance_arpege_world025'], ['meteofrance_arpege_europe'], ...AROME],
  meteofrance_arome_france_hd: [['meteofrance_arome_france_hd']],
  // Air quality (CAMS): its requests name no model, so our server answers them whatever the row's models; the
  // health check watches its two folders always (owner, 2026-11-30)
  air_quality: [['cams_europe'], ['cams_global']],
}
export const AIR_QUALITY = 'air_quality'

// The parts to judge for the models of the switch's row, each once, in the row's order. unwatched: models the table
// does not know (named, never an alarm by themselves); notInFile: models none of whose parts is in the status file.
// Only these folders are looked at: a folder of a model that is not in the row never is (owner, 2026-11-30).
export function watchedParts(models, runs) {
  const parts = [], keys = new Set(), unwatched = [], notInFile = []
  const has = f => runs != null && Object.hasOwn(runs, f)
  for (const model of models ?? []) {
    const own = Object.hasOwn(MODEL_FOLDERS, model) ? MODEL_FOLDERS[model] : null
    if (!own) { unwatched.push(model); continue }
    const present = own.filter(part => part.some(has))
    if (!present.length) { notInFile.push(model); continue }
    for (const part of present) if (!keys.has(part.join('|'))) { keys.add(part.join('|')); parts.push(part) }
  }
  return { parts, unwatched, notInFile }
}
