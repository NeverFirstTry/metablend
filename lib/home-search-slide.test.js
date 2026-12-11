// The search panel slides (owner, 2026-12-11): where the search folds (the app, a returning user), a tap on the
// magnifier or the place's name opened the block at once and pushed the page down. It slides down from the top of the
// screen over the page and back up, transform and opacity only, so nothing behind it moves; the cursor goes into the
// field inside the tap. On the owner's iPhone (2026-12-11) the open was not drawn: the keyboard that the tap's focus
// raises holds back the next frames, and a CSS transition, timed from the tap, had nearly ended by the first frame
// drawn. So the slide runs in script and starts from the second frame after the tap, timed like the iOS keyboard.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { searchFloats, slideSheet, SHEET_OPEN_MS, SHEET_CLOSE_MS, SHEET_EASE } from './home-search.js'

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
const home = readFileSync(new URL('../app/HomePage.jsx', import.meta.url), 'utf8')
// the declarations of the rule whose selector is exactly this
const rule = sel => {
  const at = css.indexOf(`${sel} {`)
  assert.ok(at >= 0, `rule ${sel}`)
  return css.slice(at + sel.length + 2, css.indexOf('}', at))
}

const PANEL = 'html[data-app][data-returning] .home-search-block.overlay'

test('the panel floats only where the search folds and a tap opened it; an error or compare keep it in the page', () => {
  assert.equal(searchFloats({ folds: true, error: null, compare: false }), true)
  assert.equal(searchFloats({ folds: false, error: null, compare: false }), false) // the website, a first start
  assert.equal(searchFloats({ folds: true, error: 'Not found', compare: false }), false)
  assert.equal(searchFloats({ folds: true, error: null, compare: true }), false)
})

// source-match-ok: the style sheet's rules, which only a browser applies (measured in the before/after captures)
test('it lies over the page, so opening and closing move nothing behind it', () => {
  const panel = rule(PANEL)
  assert.match(panel, /position: fixed;/)
  assert.match(panel, /top: 0;/)
  assert.match(rule('.home-search-scrim'), /position: fixed; inset: 0;/)
})

// source-match-ok: the style sheet's rules, which only a browser applies (measured in the before/after captures)
test('the style sheet holds the two resting states; no transition, which would outrank the script and run from the tap', () => {
  for (const sel of [PANEL, `${PANEL}.open`, '.home-search-scrim', '.home-search-scrim.open'])
    assert.doesNotMatch(rule(sel), /transition/, sel)
  assert.match(rule(PANEL), /transform: translateY\(-100%\); visibility: hidden;/)
  assert.match(rule(`${PANEL}.open`), /transform: none; visibility: visible;/)
  assert.match(rule('.home-search-scrim'), /opacity: 0; visibility: hidden;/)
  assert.match(rule('.home-search-scrim.open'), /opacity: 1; visibility: visible;/)
  // an opaque sheet: a fade while it slides laid its text over the logo's for a few frames (Design's frames, 2026-12-11)
  assert.doesNotMatch(rule(PANEL) + rule(`${PANEL}.open`), /opacity/)
})

// a stand-in for an element's Web Animations: what was asked, and the state the slide leaves each animation in
const element = () => ({
  asked: [],
  animate(keyframes, timing) {
    const a = { keyframes, timing, playState: 'running', pause() { this.playState = 'paused' }, play() { this.playState = 'running' }, cancel() { this.playState = 'idle' } }
    this.asked.push(a)
    return a
  },
})
// animation frames that come only when the test says so
const frames = () => { const due = []; const raf = cb => due.push(cb); raf.next = () => due.splice(0).forEach(cb => cb()); return raf }

test('the slide is timed like the iOS keyboard: down in 300 ms, up in 220 ms, one curve for the sheet and the dimming', () => {
  assert.equal(SHEET_OPEN_MS, 300)
  assert.equal(SHEET_CLOSE_MS, 220)
  assert.equal(SHEET_EASE, 'cubic-bezier(0.32, 0.72, 0, 1)')
  const sheet = element(), scrim = element(), raf = frames()
  const [down, dim] = slideSheet({ sheet, scrim, open: true, wasOpen: false, running: [], raf })
  // transform and opacity only; shown for the whole way (the style sheet hides the closed sheet once it is up)
  assert.deepEqual(down.keyframes, { transform: ['translateY(-100%)', 'none'], visibility: ['visible', 'visible'] })
  assert.deepEqual(dim.keyframes, { opacity: [0, 1], visibility: ['visible', 'visible'] })
  for (const x of [down, dim]) assert.deepEqual(x.timing, { duration: 300, easing: SHEET_EASE })
  const [up, undim] = slideSheet({ sheet, scrim, open: false, wasOpen: true, running: [], raf })
  assert.deepEqual(up.keyframes.transform, ['none', 'translateY(-100%)'])
  assert.deepEqual(undim.keyframes.opacity, [1, 0])
  for (const x of [up, undim]) assert.deepEqual(x.timing, { duration: 220, easing: SHEET_EASE })
})

test('it waits at its starting place and moves from the second frame after the tap, so late frames still show the whole slide', () => {
  // WebKit, measured (Design, 2026-12-11): with the frame after the tap held back 150 ms, the transition was 98 %
  // down at the first frame drawn, an animation started in the tap 96 %, one started two frames later 10 %
  const raf = frames()
  const slide = slideSheet({ sheet: element(), scrim: element(), open: true, wasOpen: false, running: [], raf })
  assert.deepEqual(slide.map(x => x.playState), ['paused', 'paused'])
  raf.next()
  assert.deepEqual(slide.map(x => x.playState), ['paused', 'paused'])
  raf.next()
  assert.deepEqual(slide.map(x => x.playState), ['running', 'running'])
})

test('a slide still under way turns back from where it stands; the one it replaces never starts', () => {
  const sheet = element(), scrim = element(), raf = frames()
  const first = slideSheet({ sheet, scrim, open: true, wasOpen: false, running: [], raf })
  const style = el => (el === sheet ? { transform: 'matrix(1, 0, 0, 1, 0, -60)' } : { opacity: '0.4' })
  const back = slideSheet({ sheet, scrim, open: false, wasOpen: true, running: first, raf, style })
  assert.deepEqual(back[0].keyframes.transform, ['matrix(1, 0, 0, 1, 0, -60)', 'translateY(-100%)'])
  assert.deepEqual(back[1].keyframes.opacity, [0.4, 0])
  raf.next(); raf.next()
  assert.deepEqual(first.map(x => x.playState), ['idle', 'idle'])
  assert.deepEqual(back.map(x => x.playState), ['running', 'running'])
})

test('a close with nothing open draws nothing (a place loaded closes the search, open or not)', () => {
  const sheet = element(), scrim = element()
  assert.deepEqual(slideSheet({ sheet, scrim, open: false, wasOpen: false, running: [], raf: frames() }), [])
  assert.equal(sheet.asked.length + scrim.asked.length, 0)
})

// source-match-ok: the page's handlers and the style sheet's rule, which only a browser runs (measured in WebKit)
test('reduced motion: it shows and goes at once', () => {
  // the script draws no slide, and the style sheet has none to cut
  const slide = home.slice(home.indexOf('function slideSearch('), home.indexOf('function toggleSearch('))
  assert.match(slide, /if \(!floats \|\| !sheet\?\.animate \|\| !scrim \|\| matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) return/)
  assert.match(slide, /slideSheet\(\{ sheet, scrim, open, wasOpen: sheet\.classList\.contains\('open'\), running: sheetSlide\.current \}\)/)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{\s*animation-duration: 0\.001ms !important;[\s\S]*?transition-duration: 0\.001ms !important;/)
  // that rule gives every property of every element a 0.001 ms transition, visibility too: nothing in the sheet may
  // transition, or its field is still hidden when the tap focuses it (WebKit refused the focus, so no keyboard; Design,
  // 2026-12-11)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*html\[data-app\]\[data-returning\] \.home-search-block\.overlay, html\[data-app\]\[data-returning\] \.home-search-block\.overlay \* \{ transition-property: none; \}/)
})

// source-match-ok: a tap and focus after mount in the app: what a static render cannot drive
test('the cursor goes in inside the tap, without scrolling the page; the scrim and Escape close it', () => {
  // iOS raises the keyboard only for a focus made in the tap's own handler (owner, 2026-12-11): the block is opened
  // at once (flushSync), so its field takes the focus where it will stand; then the slide starts (it waits two frames)
  const toggle = home.slice(home.indexOf('function toggleSearch('), home.indexOf('function closeSearch('))
  assert.match(toggle, /flushSync\(\(\) => setSearchOpen\(true\)\)\s*document\.querySelector\('\.home-search input'\)\?\.focus\(\{ preventScroll: true \}\)\s*slideSearch\(true\)/)
  assert.doesNotMatch(toggle, /setTimeout|requestAnimationFrame/) // the focus stays in the tap; only the slide waits
  assert.match(home, /import \{ flushSync \} from 'react-dom'/)
  const close = home.slice(home.indexOf('function closeSearch('), home.indexOf('}', home.indexOf('setSearchOpen(false)', home.indexOf('function closeSearch('))))
  assert.match(close, /focus\(\{ preventScroll: true \}\)/) // the keyboard goes down with the panel, focus back where it came from
  assert.match(close, /slideSearch\(false\)\s*setSearchOpen\(false\)/) // the slide up reads the sheet while it is still open
  assert.match(home, /<div className=\{`home-search-scrim\$\{searchShown \? ' open' : ''\}`\} onClick=\{closeSearch\} aria-hidden="true" \/>/)
  assert.match(home, /onKeyDown=\{e => \{ if \(e\.key === 'Escape' && floats\) closeSearch\(\) \}\}/)
  // a place loaded closes it the same way
  assert.match(home, /if \(!silent\) closeSearch\(\)/)
})

// a visible way out besides the dimmed page and Escape (owner, 2026-12-11: "Cancel" or an X, all 13 languages, 44 px)
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'cs', 'sl', 'pt', 'ja', 'zh', 'ko']
test('the floating panel has a Cancel button in every language, 44 px or more, that closes it', async () => {
  const words = {}
  for (const l of LANGS) words[l] = (await import(`./i18n/${l}.js`)).default.searchCancel
  assert.deepEqual(words, {
    en: 'Cancel', de: 'Abbrechen', fr: 'Annuler', es: 'Cancelar', it: 'Annulla', nl: 'Annuleren', pl: 'Anuluj',
    cs: 'Zrušit', sl: 'Prekliči', pt: 'Cancelar', ja: 'キャンセル', zh: '取消', ko: '취소',
  })
  // source-match-ok: the button exists only where the panel floats, after mount in the app
  const button = home.match(/\{floats && \(\s*<button type="button" onClick=\{closeSearch\}[^>]*>\s*\{t\(lang, 'searchCancel'\)\}\s*<\/button>\s*\)\}/)?.[0]
  assert.ok(button, 'a Cancel button that runs closeSearch, shown only where the panel floats')
  assert.match(button, /min-h-11/) // 44 px tall
  assert.match(button, /min-w-11/) // and at least 44 px wide, also for the two-character Chinese and Korean words
  assert.doesNotMatch(button, /emerald|amber|accent/) // a neutral way out: gold and green have other jobs
})
