// Notification texts (pure — unit tested): one message as { title, body } in
// the device's language and unit. The briefing reuses the page headlines'
// sentence builder, hike alerts the summit-window one, so the app and its
// notifications always say the same thing.
import { t } from '../i18n.js'
import { fill, tempFormatter, headlineText, dayPhrase } from '../outlook/text.js'
import { REASON_KEY } from '../route/reasons.js'
import { windowText, reasonKey } from '../hike/text.js'
import { nowcastPushBody } from '../nowcast-text.js'
import { eventText } from '../precip.js'
import { levelWord, typeWord, warningSpan } from '../warnings/text.js'
import { placeIn } from '../zh-hans.js'

const hh = iso => iso.slice(11, 16)
const SEVERE_KEY = { heavy_rain: 'pushHeavyRain', heavy_snow: 'pushHeavySnow', freezing_rain: 'pushFreezingRain', wind: 'pushStrongWind' }

export function pushText(lang, unit, msg) {
  const tr = (key, vars = {}) => fill(t(lang, key), vars)
  const fmt = tempFormatter(unit)
  // the place as the reader reads it: in simplified characters in Chinese (the outlook names it as the geocoder did)
  const v = msg?.vars?.city ? { ...msg.vars, city: placeIn(lang, msg.vars.city) } : msg?.vars ?? {}
  // a hike day's orange / red official warning, as one more part of the body
  const warnLine = x => (x.warning ? tr('pushWarnLine', { level: levelWord(lang, x.warning.level), type: typeWord(lang, x.warning.type) }) : null)
  // the day's official avalanche danger (1–5) where it is rated
  const avaLine = x => (x.avalanche ? tr('pushAvaLine', { level: x.avalanche, word: t(lang, `avaLevel${x.avalanche}`) }) : null)
  switch (msg?.kind) {
    case 'rain': {
      // the title says what falls (v.precip, lib/push/rules.js): "Schnee in Lienz", "Schneeregen in Lienz"; rain
      // keeps its own title; an alert of unknown kind gets the neutral word, never "rain"
      const title = v.precip === 'rain' ? tr('pushRainTitle', { city: v.city }) : eventText(lang, 'pushSevereTitle', v.precip, { city: v.city })
      return { title, body: v.nowcast ? nowcastPushBody(lang, v) : tr('pushRainBody', { from: hh(v.from), pct: v.pct }) }
    }
    case 'storm':
      return { title: tr('pushStormTitle', { city: v.city }), body: tr('pushStormBody', { from: hh(v.from), to: hh(v.to) }) }
    case 'severe':
      return { title: tr('pushSevereTitle', { what: t(lang, SEVERE_KEY[v.what]), city: v.city }), body: tr('pushFromBody', { from: hh(v.from) }) }
    case 'heat':
      return { title: tr('pushHeatTitle', { city: v.city }), body: tr('pushHeatBody', { max: fmt(v.max) }) }
    case 'briefing': {
      const head = headlineText(lang, 'today', v.headline, { todayLocal: v.date, fmtTemp: fmt, rainNow: v.rainNow === true })?.title ?? null
      // the language's word between the two ("-1 to 9°"): a hyphen read "-1-9°" as minus one minus nine (owner 2026-11-16)
      const lo = fmt(v.min), hi = fmt(v.max)
      const range = lo === hi ? hi : tr('tempRangeTo', { a: lo.replace('°', ''), b: hi })
      const best = v.best ? `${t(lang, 'bestTimeOut')} ${hh(v.best)}` : null
      // a hot day's briefing says so in words, with the heat alert's own title (it had a thermometer in front until 2026-11-20)
      return { title: tr(v.heat ? 'pushHeatTitle' : 'pushBriefTitle', { city: v.city }), body: [range, head, best].filter(Boolean).join(' · ') }
    }
    case 'hike_evening':
    case 'hike_morning': {
      const w = windowText(lang, v.window, { date: v.date, todayLocal: v.todayLocal, stormUnknown: v.stormUnknown })
      return { title: tr('pushHikeTitle', { peak: v.peak }), body: [w.title, w.sub, warnLine(v), avaLine(v)].filter(Boolean).join(' · ') }
    }
    case 'hike_route_evening':
    case 'hike_route_morning': {
      const s = v.suggestion ?? {}
      // a multi-day route or one without heights has no start time at all —
      // said as what it is, not as "no favourable start" (that reads like danger)
      const plain = s.none && (s.reason === 'multiday' || s.reason === 'heights')
      const reason = t(lang, reasonKey(s.reason, s.firstBad?.precip, REASON_KEY) ?? 'routeReasonNodata')
      const text = plain
        ? reason.charAt(0).toLocaleUpperCase(lang) + reason.slice(1)
        : s.none
          ? tr('pushRouteNone', { day: dayPhrase(lang, v.date, v.todayLocal), reason })
          : tr('pushRouteStart', { start: s.start, high: s.highAt, latest: s.latest })
      return { title: tr('pushHikeTitle', { peak: v.peak }), body: [text, warnLine(v), avaLine(v)].filter(Boolean).join(' · ') }
    }
    case 'warning':
      return {
        title: tr('pushWarnTitle', { level: levelWord(lang, v.level), city: v.city }),
        body: `${typeWord(lang, v.type)}, ${warningSpan(lang, v, v.todayLocal)}`,
      }
    case 'test':
      return { title: 'MetaBlend', body: t(lang, 'pushTestBody') }
    default:
      return null
  }
}
