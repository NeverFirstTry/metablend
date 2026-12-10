import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseAppWidgetQuery, weatherPayload, hikePayload, skyForIcon } from './app-widget.js'
import { t } from './i18n.js'

const sp = q => new URLSearchParams(q)
const weekday = (date, lang) => new Date(date).toLocaleDateString(lang, { weekday: 'short', timeZone: 'UTC' })

test('parseAppWidgetQuery — weather: city (any script), language and unit', () => {
  assert.deepEqual(parseAppWidgetQuery(sp('city=Sankt%20P%C3%B6lten&lang=de&unit=F')), { kind: 'weather', city: 'Sankt Pölten', lang: 'de', unit: 'F' })
  assert.deepEqual(parseAppWidgetQuery(sp("city=L'Aquila")), { kind: 'weather', city: "L'Aquila", lang: 'en', unit: 'C' })
  assert.deepEqual(parseAppWidgetQuery(sp('city=Lienz&lang=xx&unit=K')), { kind: 'weather', city: 'Lienz', lang: 'en', unit: 'C' })
  assert.equal(parseAppWidgetQuery(sp('city=%20%20')), null)
  assert.equal(parseAppWidgetQuery(sp(`city=${'x'.repeat(101)}`)), null)
  assert.equal(parseAppWidgetQuery(sp('')), null)
})

test('parseAppWidgetQuery — hike: a peak and a calendar date', () => {
  assert.deepEqual(parseAppWidgetQuery(sp('kind=hike&name=Hochstadel&lat=46.7891&lon=12.8612&elev=2681&date=2026-10-02&lang=de')),
    { kind: 'hike', peak: { name: 'Hochstadel', lat: 46.789, lon: 12.861, elev: 2681 }, date: '2026-10-02', lang: 'de', unit: 'C' })
  assert.equal(parseAppWidgetQuery(sp('kind=hike&lat=46.7&lon=12.8&elev=2681&date=tomorrow')), null)
  assert.equal(parseAppWidgetQuery(sp('kind=hike&lat=46.7&elev=2681&date=2026-10-02')), null)
})

const NOW = Date.parse('2026-10-01T17:40:00Z') // 19:40 in Lienz (UTC+2)
const forecast = { city: 'Lienz', lon: 12.77, consensus: { temp: 13.4, windKmh: 2.4 }, sources: [{ apiId: 'open-meteo', down: false, condition: 'Partly cloudy' }] }
const hour = (t, temp, rainPct, icon, code) => ({ t, temp, rainPct, icon, code })
const outlook = {
  nowLocal: '2026-10-01T19:40', utcOffsetSec: 7200, sun: { sunrise: '07:10', sunset: '18:50' },
  hourly: [
    hour('2026-10-01T19:00', 14, 0, '⛅', 2), hour('2026-10-01T20:00', 13, 10, '☀️', 0), hour('2026-10-01T21:00', 12.4, 60, '🌧', 61),
    hour('2026-10-01T22:00', 12, 0, '☁️', 3), hour('2026-10-01T23:00', 11, 0, '☁️', 3), hour('2026-10-02T00:00', 10, 0, '☀️', 0),
    hour('2026-10-02T01:00', 9.6, 0, '☀️', 0), hour('2026-10-02T02:00', 9, 0, '☀️', 0),
  ],
  days: ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07']
    .map((date, i) => ({ date, tempMax: 21.3 - i, tempMin: 10.5 - i, icon: i % 2 ? '🌤' : '⛅' })),
}

test('weatherPayload — the blend now, the next 6 hours, the next 5 days, as text', () => {
  const p = weatherPayload({ forecast, outlook, lang: 'de', unit: 'C', now: NOW })
  assert.equal(p.kind, 'weather')
  assert.equal(p.city, 'Lienz')
  assert.equal(p.path, '/?city=Lienz')
  assert.deepEqual(p.now, { temp: '13°', icon: '⛅', text: t('de', 'cPartlyCloudy'), sky: 'night', rain: '0%', wind: '2 km/h', detail: '💧 0% · 💨 2 km/h' })
  assert.deepEqual(p.today, { hi: '21°', lo: '11°' })
  assert.equal(p.hours.length, 6)
  assert.deepEqual(p.hours[0], { t: '20:00', ts: Date.parse('2026-10-01T20:00:00Z') / 1000 - 7200, icon: '🌙', temp: '13°', rain: '10%', sky: 'night' })
  assert.deepEqual(p.hours[1], { t: '21:00', ts: Date.parse('2026-10-01T21:00:00Z') / 1000 - 7200, icon: '🌧', temp: '12°', rain: '60%', sky: 'rain' })
  assert.equal(p.days.length, 5)
  assert.deepEqual(p.days[0], { day: weekday('2026-10-02', 'de'), icon: '🌤', hi: '20°', lo: '10°' })
  assert.deepEqual(Object.keys(p.skies).sort(), ['night', 'rain'])
  assert.equal(p.skies.night.length, 3)
})

test('weatherPayload — °F everywhere', () => {
  const p = weatherPayload({ forecast, outlook, lang: 'en', unit: 'F', now: NOW })
  assert.equal(p.now.temp, '56°')
  assert.equal(p.today.hi, '70°')
  assert.equal(p.hours[0].temp, '55°')
  assert.equal(p.days[0].lo, '49°')
})

test('weatherPayload — all sources down: no text, neutral icon', () => {
  const p = weatherPayload({ forecast: { ...forecast, sources: [{ apiId: 'open-meteo', down: true }] }, outlook, lang: 'en', unit: 'C', now: NOW })
  assert.equal(p.now.text, '')
  assert.equal(p.now.icon, '🌤')
})

const peak = { name: 'Hochstadel', lat: 46.789, lon: 12.861, elev: 2681 }
const cap = w => w.charAt(0).toLocaleUpperCase('de') + w.slice(1)
const hike = {
  nowLocal: '2026-10-01T19:40', utcOffsetSec: 7200, notes: [],
  days: [
    { date: '2026-10-01', tempMax: 8, tempMin: 1, windMax: 30, rainPct: 70, storm: 'high', icon: '⛈' },
    { date: '2026-10-02', tempMax: 11.7, tempMin: 3.6, windMax: 7, rainPct: 0, storm: 'low', icon: '⛅' },
    { date: '2026-10-04', tempMax: 6, tempMin: -2, windMax: 45.4, rainPct: 20, storm: 'moderate', icon: '🌨' },
  ],
  windows: { today: null, tomorrow: { window: { from: '2026-10-02T08:00', to: '2026-10-02T18:47', hours: 11 }, next: null } },
}

test('hikePayload — tomorrow: the summit window, green', () => {
  const p = hikePayload({ hike, peak, date: '2026-10-02', lang: 'de', unit: 'C', now: NOW })
  assert.deepEqual(p, {
    kind: 'hike', peak: 'Hochstadel', day: cap(t('de', 'tomorrowWord')), path: '/hike?lat=46.789&lon=12.861&elev=2681&name=Hochstadel',
    line: '08:00-18:47', good: true, label: t('de', 'mtnWindow'), icon: '⛅', hi: '12°', lo: '4°', wind: '7 km/h', rain: '0%',
    storm: `${t('de', 'stormRisk')}: ${t('de', 'stormLow')}`, sky: 'day', skies: { day: p.skies.day },
  })
  assert.equal(p.skies.day.length, 3)
})

test('hikePayload — today in the evening: no daylight left, not green', () => {
  const p = hikePayload({ hike, peak, date: '2026-10-01', lang: 'en', unit: 'C', now: NOW })
  assert.equal(p.line, t('en', 'swNoDaylight'))
  assert.equal(p.good, false)
  assert.equal(p.label, null)
  assert.equal(p.sky, 'storm')
})

// The windows belong to the days of the copy, the day word to the reader's clock. Until 2026-11-21 both were
// counted from the clock: a summit forecast made at 23:00 and read at 00:30 showed a hike planned for the new day
// 'No daylight left today', and one planned for the day after the new day's window, in green (code audit, finding 10).
test('hikePayload — a copy made before midnight and read after it: each window stays with its own day', () => {
  const day = (date, icon) => ({ date, tempMax: 2, tempMin: -4, windMax: 20, rainPct: 10, storm: 'low', icon })
  const copy = {
    nowLocal: '2026-11-20T23:00', utcOffsetSec: 3600, notes: [],
    days: [day('2026-11-20', '☁️'), day('2026-11-21', '⛅'), day('2026-11-22', '⛅')],
    windows: { today: null, tomorrow: { window: { from: '2026-11-21T08:00', to: '2026-11-21T12:00', hours: 4 }, next: null } },
  }
  const read = Date.parse('2026-11-20T23:30:00Z') // 00:30 on the 21st at the summit
  const newDay = hikePayload({ hike: copy, peak, date: '2026-11-21', lang: 'en', unit: 'C', now: read })
  assert.equal(newDay.day, cap(t('en', 'todayWord')))
  assert.equal(newDay.line, '08:00-12:00')
  assert.equal(newDay.good, true)
  const dayAfter = hikePayload({ hike: copy, peak, date: '2026-11-22', lang: 'en', unit: 'C', now: read })
  assert.equal(dayAfter.day, cap(t('en', 'tomorrowWord')))
  assert.equal(dayAfter.line, null, 'the copy has no window for that day: no verdict')
  assert.equal(dayAfter.good, null)
})

test('hikePayload — later days: no verdict yet; unknown storm risk never green; °F; missing day', () => {
  const later = hikePayload({ hike, peak, date: '2026-10-04', lang: 'en', unit: 'F', now: NOW })
  assert.equal(later.line, null)
  assert.equal(later.good, null)
  assert.equal(later.label, null)
  assert.equal(later.hi, '43°')
  assert.equal(later.wind, '45 km/h')
  const noStorm = hikePayload({ hike: { ...hike, notes: ['no_storm_data'] }, peak, date: '2026-10-02', lang: 'en', unit: 'C', now: NOW })
  assert.equal(noStorm.good, false)
  assert.equal(noStorm.label, t('en', 'mtnWindow')) // a window with its words, only not green
  const shut = hikePayload({ hike: { ...hike, windows: { today: null, tomorrow: { window: null, next: null } } }, peak, date: '2026-10-02', lang: 'en', unit: 'C', now: NOW })
  assert.equal(shut.line, t('en', 'widgetNoWindow'))
  assert.equal(shut.label, null)
  assert.equal(hikePayload({ hike, peak, date: '2026-10-09', lang: 'en', unit: 'C', now: NOW }), null)
})

// The day's highest chance and wind can be from the night before the window: the Hochstein on 10 December 2026
// showed "97%" (04:00) and "34 km/h" (07:00) beside "Summit window 09:00-13:20", whose own hours had 12 to 27%
// (owner, 2026-12-10: "With a window: send max precipitation and max wind inside the window; without one: keep
// the day values").
const at = (hhmm, rainPct, windKmh) => ({ t: `2026-12-10T${hhmm}`, rainPct, windKmh })
const hochstein = {
  nowLocal: '2026-12-10T03:10', utcOffsetSec: 3600, notes: [],
  days: [{ date: '2026-12-10', tempMax: -1, tempMin: -6, windMax: 34, rainPct: 97, storm: 'low', icon: '🌨' }],
  hourly: [
    at('04:00', 97, 28), at('07:00', 60, 34), at('08:00', 35, 30),
    at('09:00', 12, 22), at('10:00', 15, 18), at('11:00', 20, 19), at('12:00', 18, 24), at('13:00', 27, 21),
    at('14:00', 45, 26), at('15:00', 80, 31),
  ],
  windows: { today: { window: { from: '2026-12-10T09:00', to: '2026-12-10T13:20', hours: 5 }, next: { reason: 'dark', at: '2026-12-10T13:20' } }, tomorrow: null },
}
const NIGHT = Date.parse('2026-12-10T02:10:00Z') // 03:10 at the summit

test("hikePayload — with a window, wind and rain are the highest inside it, not the day's", () => {
  const p = hikePayload({ hike: hochstein, peak, date: '2026-12-10', lang: 'en', unit: 'C', now: NIGHT })
  assert.equal(p.line, '09:00-13:20')
  // 13:00 is the window's last hour (it closes at 13:20 inside it) and counts; 14:00 does not
  assert.equal(p.rain, '27%', 'not the 97% of 04:00, not the 45% of 14:00')
  assert.equal(p.wind, '24 km/h', 'not the 34 km/h of 07:00')
})

test("hikePayload — without a window, wind and rain stay the day's", () => {
  const day = h => hikePayload({ hike: h, peak, date: '2026-12-10', lang: 'en', unit: 'C', now: NIGHT })
  const none = day({ ...hochstein, windows: { today: { window: null, next: { reason: 'rain', at: '2026-12-10T08:00' } }, tomorrow: null } })
  assert.equal(none.line, t('en', 'widgetNoWindow'))
  assert.deepEqual([none.rain, none.wind], ['97%', '34 km/h'])
  const dark = day({ ...hochstein, windows: { today: null, tomorrow: null } })
  assert.equal(dark.line, t('en', 'swNoDaylight'))
  assert.deepEqual([dark.rain, dark.wind], ['97%', '34 km/h'])
  // an answer without its hours (none of the window's hours to read): the day's values, never a dash
  const bare = day({ ...hochstein, hourly: undefined })
  assert.equal(bare.line, '09:00-13:20')
  assert.deepEqual([bare.rain, bare.wind], ['97%', '34 km/h'])
})

test('skyForIcon — the day icon picks the background', () => {
  assert.equal(skyForIcon('⛈'), 'storm')
  assert.equal(skyForIcon('🌦'), 'rain')
  assert.equal(skyForIcon('🌨'), 'snow')
  assert.equal(skyForIcon('☁️'), 'cloudy')
  assert.equal(skyForIcon('⛅'), 'day')
  assert.equal(skyForIcon(undefined), 'day')
})

test('weatherPayload — a cached outlook is read against the real clock', () => {
  const later = Date.parse('2026-10-01T19:10:00Z') // 21:10 in Lienz, outlook still says 19:40
  const p = weatherPayload({ forecast, outlook, lang: 'en', unit: 'C', now: later })
  assert.deepEqual(p.hours.map(h => h.t), ['22:00', '23:00', '00:00', '01:00', '02:00'])
  assert.equal(p.now.sky, 'rain') // the 21:00 hour
  assert.equal(p.now.detail, '💧 60% · 💨 2 km/h')
  assert.equal(p.now.rain, '60%')
  const nextDay = weatherPayload({ forecast, outlook, lang: 'en', unit: 'C', now: Date.parse('2026-10-01T22:30:00Z') }) // 00:30 Oct 2
  assert.equal(nextDay.days[0].day, weekday('2026-10-03', 'en'))
  assert.equal(nextDay.today.hi, '20°')
})

test('weatherPayload — missing icons and numbers arrive as text, never null', () => {
  const bare = { ...outlook, days: outlook.days.map(d => ({ ...d, icon: null })), hourly: outlook.hourly.map(h => ({ ...h, icon: null, rainPct: null })) }
  const p = weatherPayload({ forecast: { ...forecast, consensus: { temp: null } }, outlook: bare, lang: 'en', unit: 'C', now: NOW })
  assert.equal(p.days[0].icon, '')
  assert.equal(p.hours[0].icon, '')
  assert.equal(p.hours[0].rain, '–')
  assert.equal(p.now.temp, '–')
  assert.equal(p.now.detail, '💧 – · 💨 –')
  assert.deepEqual([p.now.rain, p.now.wind], ['–', '–'])
})

test('hikePayload — "today" follows the real clock past midnight', () => {
  const p = hikePayload({ hike, peak, date: '2026-10-02', lang: 'en', unit: 'C', now: Date.parse('2026-10-01T22:30:00Z') })
  assert.equal(p.day, 'Today')
})

test('weatherPayload — rain within 2 hours replaces the condition line; dry or no nowcast keeps it', () => {
  const base = weatherPayload({ forecast: forecast, outlook: outlook, lang: 'en', unit: 'C', now: NOW })
  const off = outlook.utcOffsetSec ?? 0
  const q = i => new Date(NOW + off * 1000 + i * 15 * 60e3).toISOString().slice(0, 16)
  const nc = wet => ({ precision: 'fine', models: 2, utcOffsetSec: off, steps: Array.from({ length: 10 }, (_, i) => ({ t: q(i), mm: wet(i) ? 0.3 : 0, wet: wet(i), agree: 1 })) })
  const soon = weatherPayload({ forecast: forecast, outlook: outlook, lang: 'en', unit: 'C', now: NOW, nowcast: nc(i => i === 2 || i === 3) })
  assert.match(soon.now.text, /^Rain ~\d\d:\d\d$/)
  assert.equal(weatherPayload({ forecast: forecast, outlook: outlook, lang: 'en', unit: 'C', now: NOW, nowcast: nc(() => false) }).now.text, base.now.text)
  assert.equal(weatherPayload({ forecast: forecast, outlook: outlook, lang: 'en', unit: 'C', now: NOW, nowcast: null }).now.text, base.now.text)
})
