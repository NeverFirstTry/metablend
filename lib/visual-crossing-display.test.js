// Visual Crossing's terms (as updated November 2026, clause 11; legal source library): raw weather data "may only
// be shown to the general public for viewing purposes where the data is not readily exportable, downloadable, or
// available through bulk export, API access, structured download, automated retrieval". Our forecast answer is
// public JSON, so it carries no value of Visual Crossing's at all (owner, 2026-12-11): the source counts in the
// blend on our server, the Sources panel names it with its share and a note in place of the reading, and the
// credit stays under the list. From 2026-11-21 to this change the answer held its temperature.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: SourcesPanel } = await import('../app/components/outlook/SourcesPanel.jsx')
const { publicSources } = await import('./sources.js')
const { exampleFrom } = await import('./landing.js')
const { t } = await import('./i18n.js')

const vienna = JSON.parse(readFileSync(new URL('./__fixtures__/forecast-vienna.json', import.meta.url), 'utf8'))
const others = vienna.sources.filter(s => s.apiId !== 'visual-crossing')
const vc = { apiId: 'visual-crossing', displayName: 'Visual Crossing', temp: 31.7, feelsLike: 33.3, rainPct: 87, rainIsProb: true, windKmh: 49, condition: 'Thunderstorm', responseMs: 70 }
const panel = (sources, lang = 'en') => render(h(SourcesPanel, { data: { ...vienna, sources }, unit: 'C', lang }))

test('the public answer: of Visual Crossing the name and the timing, no value', () => {
  assert.deepEqual(publicSources([vc])[0], { apiId: 'visual-crossing', displayName: 'Visual Crossing', responseMs: 70, valuesHidden: true })
  assert.deepEqual(publicSources([{ apiId: 'visual-crossing', displayName: 'Visual Crossing', down: true, responseMs: 5000 }])[0], { apiId: 'visual-crossing', displayName: 'Visual Crossing', responseMs: 5000, down: true })
  const icon = { apiId: 'icon', displayName: 'DWD ICON', temp: 4, windKmh: 3, condition: 'Clear' }
  assert.deepEqual(publicSources([icon])[0], icon, 'every other source passes whole')
})

test('the Sources panel: its row has a note in place of the reading and keeps its share; the credit stands under the list, in their words and linked', () => {
  for (const lang of ['en', 'de']) {
    const html = panel([...others, ...publicSources([vc])], lang)
    const row = html.split('</tr>').find(r => r.includes('Visual Crossing')) ?? ''
    assert.ok(row.includes(t(lang, 'sourceValuesHidden')), `${lang}: the note`)
    assert.doesNotMatch(row, /\d°/, `${lang}: no temperature and no difference`)
    assert.doesNotMatch(row, /NaN/, `${lang}: nothing computed from a missing reading`)
    assert.match(row, /\d+%/, `${lang}: its share of the blend`)
    assert.doesNotMatch(html, /31[.,]7|33[.,]3|Thunderstorm/, `${lang}: none of its values anywhere in the panel`)
    const credit = html.indexOf('<a href="https://www.visualcrossing.com/"')
    assert.ok(credit > html.indexOf('</table>'), `${lang}: the credit comes after the list, in the same panel`)
    assert.match(html.slice(credit), /^<a href="https:\/\/www\.visualcrossing\.com\/"[^>]*>Weather data provided by Visual Crossing Weather<\/a>/, `${lang}: their wording, linked`)
  }
})

test('the note is there in all 13 languages', async () => {
  const { LANGUAGES } = await import('./i18n.js')
  const seen = new Set(LANGUAGES.map(l => t(l.code, 'sourceValuesHidden')))
  assert.ok(!seen.has('sourceValuesHidden') && !seen.has(undefined), 'no language falls back to the key')
  assert.ok(seen.size >= 12, 'each language has its own words')
})

test('the landing page example: Visual Crossing by name, counted like on the forecast page', () => {
  const ex = exampleFrom({ consensus: { temp: 3, confidencePct: 80 }, sources: [...publicSources([vc]), { apiId: 'open-meteo', displayName: 'Open-Meteo', temp: 4, condition: 'Clear' }] })
  assert.deepEqual(ex.sources, [{ apiId: 'visual-crossing', displayName: 'Visual Crossing', valuesHidden: true }, { apiId: 'open-meteo', displayName: 'Open-Meteo', temp: 4 }])
})

// The copy of a forecast that the browser keeps for use without a connection (app/HomePage.jsx, mb_forecast_<city>)
// has no end date. A copy saved before 14 December 2026 still holds Visual Crossing's values (the answer carried
// them from 21 November) and may hold WeatherAPI's entry (kept under an hour everywhere else since 11 December).
// Read back, it is the public form, so nothing on the page can show what the answer no longer carries.
test('an offline copy saved before the change is read back without Visual Crossing\'s values and without WeatherAPI\'s entry', async () => {
  const { readCachedForecast } = await import('../app/HomePage.jsx')
  const kept = others.filter(s => s.apiId !== 'weatherapi').slice(0, 3)
  const wapi = { apiId: 'weatherapi', displayName: 'WeatherAPI', temp: 5.5, windKmh: 9, condition: 'Cloudy', responseMs: 90 }
  const saved = { ts: Date.parse('2026-12-10T08:00:00Z'), json: { ...vienna, city: 'Wien', sources: [...kept, vc, wapi] }, outlook: null }
  const store = new Map([['mb_forecast_wien', JSON.stringify(saved)], ['mb_forecast_last', 'wien']])
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: k => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v) } } })
  try {
    for (const city of ['Wien', '']) { // asked by name, and as the place last shown
      const back = readCachedForecast(city)
      assert.deepEqual(back.json.sources.find(s => s.apiId === 'visual-crossing'), { apiId: 'visual-crossing', displayName: 'Visual Crossing', responseMs: 70, valuesHidden: true })
      assert.equal(back.json.sources.some(s => s.apiId === 'weatherapi'), false)
      assert.deepEqual(back.json.sources.filter(s => s.apiId !== 'visual-crossing'), kept, 'every other source as it was saved')
      assert.doesNotMatch(panel(back.json.sources), /31[.,]7|33[.,]3|Thunderstorm/, 'none of its values in the Sources panel')
      assert.equal(back.json.city, 'Wien')
    }
  } finally { if (real) Object.defineProperty(globalThis, 'localStorage', real); else delete globalThis.localStorage }
})
