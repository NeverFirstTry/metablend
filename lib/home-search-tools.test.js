// The tester's three points on the start page (UX review 2026-11-20, S1, S2, R1): the buttons under the
// search field say what they do, embed has left the row beside the place name (and the app), refresh and
// share are thumb-sized, and one place stands in Recent once whatever its spelling.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: HomePage } = await import('../app/HomePage.jsx')
const { exampleFrom } = await import('./landing.js')
const { uniquePlaces, samePlace } = await import('./recent-places.js')
const en = (await import('./i18n/en.js')).default

const fixture = f => JSON.parse(readFileSync(new URL(`./__fixtures__/${f}`, import.meta.url), 'utf8'))
const forecast = fixture('forecast-vienna.json')
const page = render(h(HomePage, { example: { ...exampleFrom(forecast), forecast, outlook: fixture('outlook-vienna.json') }, peaks: 42 }))
// the markup of one element, from its class to its closing tag (no nesting of the same tag inside)
const block = (cls, tag = 'div') => { const i = page.indexOf(cls); return i < 0 ? '' : page.slice(i, page.indexOf(`</${tag}>`, page.indexOf('>', i))) }
const buttons = html => html.match(/<button[\s\S]*?<\/button>/g) ?? []

test('S1: the location, compare and save buttons under the search field carry their word', () => {
  const row = page.slice(page.indexOf('home-search'), page.indexOf('home-search') + 6000)
  for (const word of [en.locateShort, en.compareBtn, en.saveShort]) assert.ok(row.includes(`>${word}</span>`), `"${word}" is written on its button`)
})

test('S2: beside the place name only refresh and share, both 44 px (and in the app where the search folds, its button: S6b); embed is a website fold further down', () => {
  const actions = buttons(block('home-actions'))
  assert.equal(actions.length, 2, 'refresh and share')
  for (const b of actions) assert.match(b, /\b(size-11|h-11 min-w-11)\b/, 'a 44 px target')
  assert.ok(!block('home-actions').includes(en.embedBtn), 'no embed beside the name')
  const fold = page.indexOf(`>${en.embedBtn}<`)
  assert.ok(fold > page.indexOf('home-more'), 'the embed fold comes after the forecast')
  assert.ok(page.lastIndexOf('web-only', fold) > page.indexOf('home-more'), 'and only on the website')
})

// owner, 2026-12-06: in the app a returning user's search folds behind the place's name ("Lienz, Austria ▾") and new
// users did not find it there; a magnifier beside refresh and share opens the same block. Gold keeps its one job.
// source-match-ok: the button exists after mount in the app only (folds), what a static render cannot drive
test('S6b: a search button beside refresh and share opens the folded search: 44 px, named, only where it folds', () => {
  const home = readFileSync(new URL('../app/HomePage.jsx', import.meta.url), 'utf8')
  const actions = home.slice(home.indexOf('className={`home-actions'), home.indexOf('onClick={manualRefresh}'))
  const search = actions.match(/\{folds && \(\s*(<button[\s\S]*?<\/button>)\s*\)\}/)?.[1]
  assert.ok(search, 'before refresh, a button that shows only where the search folds')
  assert.match(search, /onClick=\{toggleSearch\} aria-expanded=\{searchShown\} aria-controls="home-search-block"/, 'it opens the block and says whether it is open')
  assert.match(search, /aria-label=\{t\(lang, 'changePlace'\)\}/, 'named for what it does')
  assert.match(search, /<Search size=\{18\} aria-hidden \/>/, 'a magnifier')
  assert.match(search, /\bsize-11\b/, 'a 44 px target')
  assert.doesNotMatch(search, /amber|gold|accent/, 'no gold')
  // the website and a first start render no such button (Review, 2026-11-22: no "collapsed" over a search in view)
  assert.ok(!page.includes('aria-controls="home-search-block"'))
})

test('R1: one place once in Recent, whatever its accents or case; the newest spelling stays', () => {
  assert.deepEqual(uniquePlaces(['Buôn Ma Thuột', 'Buon Ma Thuot', 'Lienz', 'lienz', 'Wien']), ['Buôn Ma Thuột', 'Lienz', 'Wien'])
  assert.equal(samePlace('Buôn Ma Thuột', 'buon ma thuot'), true)
  assert.equal(samePlace('Wien', 'Vienna'), false) // the same town in two languages needs its position: not stored yet
  assert.deepEqual(uniquePlaces('not a list'), [])
  assert.deepEqual(uniquePlaces([' Lienz', 42, 'Lienz']), [' Lienz']) // only names, compared trimmed
})

test('R1: letters that do not come apart into a letter and a mark count as their plain letter too', () => {
  // Fable's review of 2026-11-20: đ, ł, ø and ß have no accent to strip
  assert.equal(samePlace('Đà Nẵng', 'Da Nang'), true)
  assert.equal(samePlace('Łódź', 'Lodz'), true)
  assert.equal(samePlace('Tromsø', 'Tromso'), true)
  assert.equal(samePlace('Gießen', 'Giessen'), true)
  assert.equal(samePlace('Łódź', 'Lublin'), false)
})
