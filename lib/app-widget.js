// The home-screen widgets' data (pure — unit tested): the app's forecast,
// outlook and summit forecast boiled down to display-ready text in the
// phone's language and unit, so the Swift and Java widgets only lay it out.
import { t, translateCondition } from './i18n.js'
import { tempFormatter, dayWord } from './outlook/text.js'
import { addDays, formatCalendarDate } from './localtime.js'
import { skyFor, SKIES, isDark, nightIcon } from './sky.js'
import { conditionIcon, heroCondition } from './conditions.js'
import { summarize, nowcastKind } from './nowcast.js'
import { nowcastShort } from './nowcast-text.js'
import { parsePeakQuery } from './hike/params.js'
import { pickLang, pickUnit } from './share.js'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const hhmm = iso => iso.slice(11, 16)
const pct = v => (v == null ? '–' : `${Math.round(v)}%`)
const palettes = keys => Object.fromEntries([...new Set(keys)].map(k => [k, SKIES[k] ?? SKIES.night]))
const STORM_KEY = { low: 'stormLow', moderate: 'stormModerate', high: 'stormHigh' }
// City time now, from the real clock: the outlook may come from a CDN copy
// up to an hour and a half old, and past midnight "today" has moved on.
const cityNow = (now, offsetSec, fallback) => (offsetSec == null ? fallback : new Date(now + offsetSec * 1000).toISOString().slice(0, 16))
const kmh = v => (v == null ? '–' : `${Math.round(v)} km/h`)

export function parseAppWidgetQuery(sp) {
  const lang = pickLang(sp.get('lang')), unit = pickUnit(sp.get('unit'))
  if (sp.get('kind') === 'hike') {
    const peak = parsePeakQuery(sp), date = sp.get('date') ?? ''
    return peak && DATE.test(date) ? { kind: 'hike', peak, date, lang, unit } : null
  }
  const city = (sp.get('city') ?? '').trim()
  return city && city.length <= 100 ? { kind: 'weather', city, lang, unit } : null
}

export function weatherPayload({ forecast, outlook, lang, unit, now = Date.now(), nowcast = null }) {
  const fmt = tempFormatter(unit)
  const sun = outlook.sun ?? null
  const nowLocal = cityNow(now, outlook.utcOffsetSec, outlook.nowLocal), todayLocal = nowLocal.slice(0, 10)
  const hourly = outlook.hourly ?? []
  const current = hourly.find(h => h.t.slice(0, 13) === nowLocal.slice(0, 13)) ?? hourly[0]
  const condition = heroCondition(forecast)
  const nowSky = skyFor({ code: current?.code ?? null, nowLocal, sun })
  const epoch = local => Date.parse(`${local}:00Z`) / 1000 - (outlook.utcOffsetSec ?? 0)
  // the hour alone ("16"): the widgets draw t as it is, and "16:00" is as wide as an hour cell of the medium widget
  // (five cells in 161 to 204 pt beside the 116 pt column), so the labels ran into each other or were cut
  const hours = hourly.filter(h => h.t > nowLocal).slice(0, 6).map(h => ({
    t: h.t.slice(11, 13), ts: epoch(h.t),
    icon: (isDark(hhmm(h.t), sun) ? nightIcon(h.icon) : h.icon) ?? '',
    temp: fmt(h.temp), rain: pct(h.rainPct),
    sky: skyFor({ code: h.code ?? null, nowLocal: h.t, sun }),
  }))
  const today = (outlook.days ?? []).find(d => d.date === todayLocal)
  const days = (outlook.days ?? []).filter(d => d.date > todayLocal).slice(0, 5).map(d => ({
    day: formatCalendarDate(d.date, lang, { weekday: 'short' }), icon: d.icon ?? '', hi: fmt(d.tempMax), lo: fmt(d.tempMin),
  }))
  return {
    // shown as the reader reads it (simplified Chinese); the link keeps the name the place goes by
    kind: 'weather', city: forecast.cityShown ?? forecast.city, path: `/?city=${encodeURIComponent(forecast.city)}`,
    now: {
      temp: fmt(forecast.consensus?.temp),
      icon: conditionIcon(condition, forecast.lon, isDark(hhmm(nowLocal), sun)),
      // rain starting or stopping within 2 hours beats the current condition
      text: nowcastShort(lang, summarize(nowcast, now), nowcastKind(nowcast, now, hourly)) ?? translateCondition(lang, condition ?? ''),
      sky: nowSky,
      // rain and wind on their own for the widgets from the build after 2026-11-16 (docs/widgets-spec.md); detail stays for older builds
      // the wind without its space ("3km/h"): the medium widget's row has about 72 pt for the chance and the wind beside
      // their icons, and the space is 3 of them. It is not enough for two digits beside two ("89%" and "11km/h"); that
      // needs the app (a row that scales). detail keeps its space
      rain: pct(current?.rainPct), wind: kmh(forecast.consensus?.windKmh).replace(' ', ''),
      detail: `💧 ${pct(current?.rainPct)} · 💨 ${kmh(forecast.consensus?.windKmh)}`,
    },
    today: { hi: fmt(today?.tempMax), lo: fmt(today?.tempMin) },
    hours, days,
    skies: palettes([nowSky, ...hours.map(h => h.sky)]),
  }
}

export function skyForIcon(icon) {
  if (icon === '⛈') return 'storm'
  if (icon === '🌧' || icon === '🌦') return 'rain'
  if (icon === '🌨') return 'snow'
  if (icon === '☁️' || icon === '🌫') return 'cloudy'
  return 'day'
}

const hikePath = p => `/hike?lat=${p.lat}&lon=${p.lon}&elev=${Math.round(p.elev)}&name=${encodeURIComponent(p.name ?? '')}`

// The window only exists for today and tomorrow at the peak; later days get
// the day summary and no verdict (line/good null). A window whose storm risk
// is unknown is never green — same rule as the hike page.
export function hikePayload({ hike, peak, date, lang, unit, now = Date.now() }) {
  const day = (hike.days ?? []).find(d => d.date === date)
  if (!day) return null
  const fmt = tempFormatter(unit)
  // the day word follows the reader's clock; the windows are those of the copy's own day and the day after it.
  // Counted from the clock, a copy made at 23:00 and read after midnight gave each day the window of the day before
  const todayLocal = cityNow(now, hike.utcOffsetSec, hike.nowLocal).slice(0, 10)
  const copyDay = hike.nowLocal?.slice(0, 10) ?? todayLocal
  const slot = date === copyDay ? hike.windows?.today : date === addDays(copyDay, 1) ? hike.windows?.tomorrow : undefined
  const stormUnknown = !!hike.notes?.includes('no_storm_data')
  const word = dayWord(lang, date, todayLocal)
  const sky = skyForIcon(day.icon)
  // beside a window, wind and rain are the highest of the window's own hours: the day's highest can be from the
  // night before it ("97%" of 04:00 beside a window of 09:00-13:20 with 12 to 27%, Hochstein, 10 December 2026).
  // The day's value stays without a window, and where the answer has none of the window's hours.
  const inWindow = slot?.window ? (hike.hourly ?? []).filter(h => h.t >= slot.window.from && h.t < slot.window.to) : []
  const highest = (key, ofDay) => {
    const values = inWindow.map(h => h[key]).filter(v => typeof v === 'number')
    return values.length ? Math.max(...values) : ofDay
  }
  return {
    kind: 'hike', peak: peak.name ?? '', day: word.charAt(0).toLocaleUpperCase(lang) + word.slice(1), path: hikePath(peak),
    line: slot === undefined ? null : !slot ? t(lang, 'swNoDaylight') : slot.window ? `${hhmm(slot.window.from)}-${hhmm(slot.window.to)}` : t(lang, 'widgetNoWindow'),
    good: slot === undefined ? null : !!slot?.window && !stormUnknown,
    // the words above a window ("Summit window"), so its colour is never the only sign; null when line is a sentence or absent
    label: slot?.window ? t(lang, 'mtnWindow') : null,
    icon: day.icon ?? '', hi: fmt(day.tempMax), lo: fmt(day.tempMin),
    wind: kmh(highest('windKmh', day.windMax)), rain: pct(highest('rainPct', day.rainPct)),
    storm: day.storm ? `${t(lang, 'stormRisk')}: ${t(lang, STORM_KEY[day.storm] ?? 'stormLow')}` : null,
    sky, skies: palettes([sky]),
  }
}
