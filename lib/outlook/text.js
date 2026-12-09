// Headline codes → sentences, plus the unit formatters the outlook views
// share (pure — used by the page and by the server-rendered city pages).

import { t } from '../i18n.js'
import { addDays, formatCalendarDate } from '../localtime.js'
import { precipChance, eventText } from '../precip.js'

export const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m))

export const tempFormatter = unit => c => (c == null ? '–' : `${Math.round(unit === 'F' ? c * 9 / 5 + 32 : c)}°`)
// differences scale with the unit but never get the +32 offset
export const deltaFormatter = unit => d => {
  if (d == null) return '–'
  const v = unit === 'F' ? d * 9 / 5 : d
  return `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v).toFixed(1)}°`
}
export const spanFormatter = unit => d => (d == null ? '–' : `${Math.round(unit === 'F' ? d * 9 / 5 : d)}°`)

const hour = iso => iso.slice(11, 16)

// todayLocal may be missing (a stored page before anyone has looked at a clock): then the weekday
export function dayWord(lang, date, todayLocal) {
  if (todayLocal && date === todayLocal) return t(lang, 'todayWord')
  if (todayLocal && date === addDays(todayLocal, 1)) return t(lang, 'tomorrowWord')
  return formatCalendarDate(date, lang, { weekday: 'long' })
}

// The day as an adverb: "tomorrow", but "on Monday" / "am Montag" / "el lunes".
export function dayPhrase(lang, date, todayLocal) {
  const word = dayWord(lang, date, todayLocal)
  if (date === todayLocal || date === addDays(todayLocal, 1)) return word
  return fill(t(lang, 'onWeekday'), { day: word })
}

// Today / tomorrow only ever mention a temperature change of a degree or more.
function vsTodayText(tr, d, fmtSpan) {
  if (d == null) return null
  if (Math.abs(d) < 1) return tr('hlLikeToday')
  return tr(d > 0 ? 'hlWarmerThanToday' : 'hlCoolerThanToday', { n: fmtSpan(Math.abs(d)) })
}

// `precip`: what falls on the week's best day, by that day's temperatures (lib/precip.js dayKind). Rain reads
// as before; snow and mixed say their word; without a kind the chance stands alone, never "rain"
// `rainNow`: does the present confirm rain (lib/forecast-hints.js rainConfirmed)? Only then does today's
// headline say "it is raining": a wet current hour is a forecast chance, and without the present behind it the
// headline words its window, "Regen wahrscheinlich heute 00:00-01:00" (owner, 2026-11-28; Sydney read "Es regnet"
// at a 51% chance above "dry for the next 2 hours"). A caller that knows nothing about now leaves it out.
export function headlineText(lang, which, h, {
  todayLocal, fmtTemp = tempFormatter('C'), fmtSpan = spanFormatter('C'), precip, rainNow = false,
} = {}) {
  if (!h) return null
  const tr = (key, vars = {}) => fill(t(lang, key), vars)
  const join = (...parts) => parts.filter(Boolean).join(' · ') || null
  const agree = h.total ? tr('hlSourcesAgree', { agree: h.agree, total: h.total }) : null
  const high = h.peak ? tr('hlHighAt', { temp: fmtTemp(h.peak.temp), at: hour(h.peak.at) }) : null
  // A rain event says what falls (h.precip, lib/outlook/headlines.js). Rain keeps the sentences it had; snow,
  // mixed and an event of unknown kind (a headline built before 2026-11-27, hours that tell nothing) take the
  // noun sentences with their word: "Schnee wahrscheinlich heute 14:00-16:00", "Niederschlag …" for unknown
  const event = (rainKey, anyKey, vars = {}) => (h.precip === 'rain' ? tr(rainKey, vars) : eventText(lang, anyKey, h.precip, vars))
  const window = () => event('hlRainWindow', 'hlPrecipWindow', { from: hour(h.from), to: hour(h.to), day: dayWord(lang, h.from.slice(0, 10), todayLocal) })

  if (which === 'today') {
    if (h.code === 'rain_now') {
      // an answer built before the headline carried its window (no from) keeps the sentence it had
      if (!rainNow && h.from && h.to) return { title: window(), sub: join(agree, high) }
      const title = h.until ? event('hlRainNow', 'hlPrecipNow', { until: hour(h.until) })
        : h.night ? event('hlRainAllNight', 'hlPrecipAllNight') : event('hlRainRestOfDay', 'hlPrecipRestOfDay')
      return { title, sub: join(agree, high) }
    }
    if (h.code === 'rain_window') return { title: window(), sub: join(agree, high) }
    const key = h.code === 'dry' ? (h.night ? 'hlDryTonight' : 'hlDryToday') : 'hlNoRainDataToday'
    return { title: tr(key), sub: high }
  }
  if (which === 'tomorrow') {
    const vs = vsTodayText(tr, h.vsToday, fmtSpan)
    if (h.code === 'rain_all_day') return { title: event('hlRainAllDayTomorrow', 'hlPrecipAllDayTomorrow'), sub: join(agree, high, vs) }
    if (h.code === 'rain_window') return { title: window(), sub: join(agree, high, vs) }
    return { title: tr(h.code === 'dry' ? 'hlDryTomorrow' : 'hlNoRainDataTomorrow'), sub: join(high, vs) }
  }
  if (which === 'd7') {
    const splitText = s => (s ? tr('hlSplit', { spread: fmtSpan(s.spread), when: dayPhrase(lang, s.date, todayLocal) }) : null)
    if (h.code === 'best_day') {
      const temp = fmtTemp(h.tempMax), rain = h.rainPct ?? '–'
      const line = precip === 'rain' ? tr('hlBestDaySub', { temp, rain }) : tr('hlBestDaySubKind', { temp, chance: precipChance(lang, rain, precip) })
      // the best day's own spread only: another day's under "Best day: Friday" read as Friday's (store run, 1 Dec)
      return { title: tr('hlBestDay', { day: dayWord(lang, h.date, todayLocal) }), sub: join(line, splitText(h.splits?.find(s => s.date === h.date))) }
    }
    return { title: tr('hlNoGoodDay'), sub: splitText(h.splits?.[0]) }
  }
  return null
}

// X3 (owner 2026-11-20): the week's answer is its best day, gold; on Today and Tomorrow the answer is the consensus
// temperature, so a dry day's headline is neutral, and rain keeps the rain colour
export function headlineTone(which, h) {
  if (!h) return 'neutral'
  if (which === 'd7') return h.code === 'best_day' ? 'answer' : 'neutral'
  return h.code.startsWith('rain') ? 'rain' : 'neutral'
}
