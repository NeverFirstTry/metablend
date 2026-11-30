// Sydney, 29 November 2026, 00:41 local, on the live page: the headline "Es regnet, lässt gegen 01:00 nach" stood
// directly above "Trocken in den nächsten 2 Stunden". The headline called rain from the current hour's blended
// chance alone (51%, 3 of 6 hourly sources); the two-hour line read one coarse model's 15-minute amounts (no
// short-range model covers Sydney), all 0 mm; and 4 of 13 sources reported rain right then. None of the three
// rules looked at the others. Owner, 2026-11-28: "yes to A and B as proposed":
// A. "Es regnet" only when the present confirms it: half the sources report precipitation now, or a short-range
//    two-hour forecast has the current quarter wet. Otherwise the sentence that already exists, "Regen
//    wahrscheinlich heute 00:00-01:00".
// B. Where no short-range model covers the place, "Trocken in den nächsten 2 Stunden" is not shown while the
//    headline calls rain within those two hours.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { headlineToday, rainWithinTwoHours } from './outlook/headlines.js'
import { headlineText } from './outlook/text.js'
import { rainConfirmed } from './forecast-hints.js'
import { wetNow } from './nowcast.js'
import { cityEvents } from './push/rules.js'
import { pushText } from './push/text.js'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: NowcastCard } = await import('../app/components/outlook/NowcastCard.jsx')
const { default: TabToday } = await import('../app/components/outlook/TabToday.jsx')
const { default: CityPage } = await import('../app/weather/[city]/CityPage.jsx')
const { tempFormatter, deltaFormatter, spanFormatter } = await import('./outlook/text.js')

const D = '2026-11-29'
const hour = (hh, rainPct, rainVotes, o = {}) => ({ t: `${D}T${hh}:00`, temp: 21, lo: 20, hi: 22, rainPct, rainVotes, rainCallers: 6, windKmh: 13, icon: '🌦', code: 51, ...o })
// the hours as production answered them for Sydney: the current hour just over the line, then drying
const SYDNEY = [hour('00', 51, 3), hour('01', 23, 1), hour('02', 15, 1), hour('03', 9, 0, { code: 2 }), hour('04', 4, 0, { code: 1 }), hour('12', 2, 0, { code: 1, temp: 25 })]
const sydney = headlineToday(SYDNEY, { todayLocal: D })
const words = { todayLocal: D }

test('a headline of rain in the current hour carries its window', () => {
  assert.equal(sydney.code, 'rain_now', 'the code stays: the hour is wet by its chance')
  assert.deepEqual([sydney.from, sydney.to, sydney.until], [`${D}T00:00`, `${D}T01:00`, `${D}T01:00`])
  assert.deepEqual([sydney.agree, sydney.total], [3, 6])
})

test('A: a forecast chance alone is not "Es regnet"', () => {
  const said = headlineText('de', 'today', sydney, words)
  assert.equal(said.title, 'Regen wahrscheinlich heute 00:00-01:00')
  assert.match(said.sub, /3 von 6 Quellen/, 'the line under it is unchanged')
  assert.equal(headlineText('en', 'today', sydney, words).title, 'Rain likely 00:00-01:00 today')
  // the present confirms it: the sentence it always had
  assert.equal(headlineText('de', 'today', sydney, { ...words, rainNow: true }).title, 'Es regnet, lässt gegen 01:00 nach')
  assert.equal(headlineText('en', 'today', sydney, { ...words, rainNow: true }).title, 'Rain now, easing around 01:00')
})

test('A: wet to the end of the day, and snow', () => {
  const rest = headlineToday(['14', '15', '16', '17', '18', '19', '20', '21', '22', '23'].map(hh => hour(hh, 80, 5, { code: 61 })), { todayLocal: D })
  assert.deepEqual([rest.code, rest.until], ['rain_now', null])
  assert.equal(headlineText('de', 'today', rest, words).title, 'Regen wahrscheinlich heute 14:00-00:00')
  assert.equal(headlineText('de', 'today', rest, { ...words, rainNow: true }).title, 'Es regnet für den Rest des Tages')
  const snow = headlineToday([hour('00', 70, 4, { temp: -4, code: 71 }), hour('01', 20, 1, { temp: -4 }), hour('02', 10, 0, { temp: -4 })], { todayLocal: D })
  assert.equal(headlineText('de', 'today', snow, words).title, 'Schnee wahrscheinlich heute 00:00-01:00')
  assert.equal(headlineText('de', 'today', snow, { ...words, rainNow: true }).title, 'Schnee jetzt, bis etwa 01:00')
})

test('A: an answer built before the window was carried keeps its sentence', () => {
  // without the start there is no window to word: the old sentence, for the minutes such an answer is still served
  const old = { code: 'rain_now', until: `${D}T01:00`, agree: 3, total: 6, night: false, precip: 'rain' }
  assert.equal(headlineText('de', 'today', old, words).title, 'Es regnet, lässt gegen 01:00 nach')
})

// the two-hour data as /api/nowcast answers it (city clock = UTC here): quarters from 00:30, wet from index wetFrom
const NOW = Date.parse(`${D}T00:41:00Z`)
const nc = (precision, wetFrom = 99) => ({
  precision, models: precision === 'fine' ? 3 : 1, utcOffsetSec: 0,
  steps: Array.from({ length: 10 }, (_, i) => ({ t: new Date(Date.parse(`${D}T00:30:00Z`) + i * 15 * 60e3).toISOString().slice(0, 16), mm: i >= wetFrom ? 0.4 : 0, wet: i >= wetFrom, agree: 1 })),
})

test('A: what confirms the present', () => {
  assert.equal(rainConfirmed({ count: 4, total: 13 }, null, NOW), false, 'Sydney: 4 of 13 sources report rain, under half')
  assert.equal(rainConfirmed({ count: 7, total: 13 }, null, NOW), true, 'half the sources report precipitation now')
  assert.equal(rainConfirmed({ count: 4, total: 13 }, nc('fine', 0), NOW), true, 'short-range models have the current quarter wet')
  assert.equal(rainConfirmed({ count: 4, total: 13 }, nc('fine', 2), NOW), false, 'wet in half an hour is not wet now')
  assert.equal(rainConfirmed({ count: 4, total: 13 }, nc('rough', 0), NOW), false, 'one coarse model confirms nothing')
  assert.equal(rainConfirmed(null, null, NOW), false, 'nothing known about now: not confirmed')
  assert.equal(wetNow(nc('fine', 0), NOW), true)
  assert.equal(wetNow(nc('fine'), NOW), false)
  assert.equal(wetNow(null, NOW), false)
})

test('B: does the headline call rain within the two hours the line covers', () => {
  const at = (code, from) => ({ code, ...(from ? { from: `${D}T${from}`, to: `${D}T23:00` } : {}) })
  assert.equal(rainWithinTwoHours(sydney, `${D}T00:00`), true)
  assert.equal(rainWithinTwoHours(at('rain_window', '01:00'), `${D}T00:00`), true)
  assert.equal(rainWithinTwoHours(at('rain_window', '02:00'), `${D}T00:00`), true, 'it starts inside the two hours counted from now')
  assert.equal(rainWithinTwoHours(at('rain_window', '03:00'), `${D}T00:00`), false)
  assert.equal(rainWithinTwoHours(at('dry'), `${D}T00:00`), false)
  assert.equal(rainWithinTwoHours(null, `${D}T00:00`), false)
})

const card = props => render(h(NowcastCard, { lang: 'de', hours: SYDNEY, now: NOW, ...props })).replace(/<[^>]+>/g, '')

test('B: a rough "dry for two hours" gives way to a rain headline', () => {
  assert.equal(card({ nc: nc('rough'), rainHeadline: true }), '', 'Sydney: nothing under "Regen wahrscheinlich …"')
  assert.match(card({ nc: nc('rough'), rainHeadline: false }), /Trocken in den nächsten 2 Stunden · Grobe Schätzung/, 'under a dry headline the line stays')
  assert.match(card({ nc: nc('fine'), rainHeadline: true }), /Trocken in den nächsten 2 Stunden/, 'short-range models keep their line (the headline following them is a later step)')
  assert.match(card({ nc: nc('rough', 2), rainHeadline: true }), /Regen ab ~01:00/, 'a rough forecast of rain agrees with the headline and stays')
  assert.equal(card({ nc: null, rainHeadline: false }), '', 'no data: no card, as before')
})

const fmt = { fmtTemp: tempFormatter('C'), fmtDelta: deltaFormatter('C'), fmtSpan: spanFormatter('C') }
const tab = rainingNow => render(h(TabToday, {
  outlook: { nowLocal: `${D}T00:00`, hourly: SYDNEY, headlines: { today: sydney }, notes: [], sun: { sunrise: '05:40', sunset: '19:50' } },
  now: { rainingNow }, unit: 'C', lang: 'de', fmt,
})).replace(/<[^>]+>/g, ' ')

test('the forecast page words its headline with what the sources report now', () => {
  // the range stands in a span of its own (one line, lib/headline-in-place.test.js); tags read as spaces here
  assert.match(tab({ count: 4, total: 13 }), /Regen wahrscheinlich heute\s+00:00-01:00/)
  assert.doesNotMatch(tab({ count: 4, total: 13 }), /Es regnet/)
  assert.match(tab({ count: 7, total: 13 }), /Es regnet, lässt gegen 01:00 nach/)
})

test('the city page words it the same way, by the sources it shows', () => {
  const page = rainNow => render(h(CityPage, {
    slug: 'sydney', name: 'Sydney', country: 'Australia', condition: 'Cloudy', sourceCount: 13, topWeights: [], others: [],
    consensus: { temp: 21, feelsLike: 22, rainPct: 43, windKmh: 16, confidencePct: 92 }, rainNow,
    outlook: { nowLocal: `${D}T00:00`, cc: 'AU', sources: [], days: [], headlines: { today: sydney } },
  })).replace(/<[^>]+>/g, ' ')
  // the page renders in the reader's language; without one, as here, in English
  assert.match(page(false), /Rain likely 00:00-01:00 today/)
  assert.doesNotMatch(page(false), /Rain now/)
  assert.match(page(true), /Rain now, easing around 01:00/)
})

test('the morning briefing says "Es regnet" only with short-range models that have it wet now', () => {
  const o = {
    city: 'Wien', utcOffsetSec: 0, nowLocal: `${D}T00:00`, sun: { sunrise: '07:20', sunset: '16:05' },
    hourly: [hour('00', 80, 5, { code: 61, temp: 6 }), hour('01', 20, 1, { temp: 6 }), hour('02', 10, 0, { temp: 6 }), hour('12', 5, 0, { temp: 9 })],
    days: [{ date: D, tempMin: 4, tempMax: 9 }],
  }
  const body = ev => pushText('de', 'C', { kind: 'briefing', vars: { city: 'Wien', ...ev.briefing } }).body
  assert.match(body(cityEvents(o, NOW)), /Regen wahrscheinlich heute 00:00-01:00/)
  assert.doesNotMatch(body(cityEvents(o, NOW)), /Es regnet/)
  assert.match(body(cityEvents(o, NOW, nc('fine', 0))), /Es regnet, lässt gegen 01:00 nach/)
  assert.doesNotMatch(body(cityEvents(o, NOW, nc('rough', 0))), /Es regnet/, 'one coarse model confirms nothing')
})
