// The search panel slides (owner, 2026-12-11): where the search folds (the app, a returning user), a tap on the
// magnifier or the place's name opened the block at once and pushed the page down. It now slides down from the top
// of the screen over the page and back up, transform and opacity only, so nothing behind it moves; the cursor goes
// into the field once it has slid; reduced motion shows and hides it at once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { searchFloats, SEARCH_OPEN_MS } from './home-search.js'

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
const home = readFileSync(new URL('../app/HomePage.jsx', import.meta.url), 'utf8')
// the declarations of the rule whose selector is exactly this
const rule = sel => {
  const at = css.indexOf(`${sel} {`)
  assert.ok(at >= 0, `rule ${sel}`)
  return css.slice(at + sel.length + 2, css.indexOf('}', at))
}
// one entry per property: the commas inside cubic-bezier( ) do not split
const transitions = body => (body.match(/transition:\s*([^;]+);/)?.[1] ?? '').split(/,(?![^(]*\))/).map(s => s.trim())
const ms = part => Number(part.match(/(\d+)ms/)?.[1])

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
test('only transform, opacity and visibility move: 200 to 250 ms out on open, a bit faster on close', () => {
  for (const [closed, open] of [[PANEL, `${PANEL}.open`], ['.home-search-scrim', '.home-search-scrim.open']]) {
    for (const body of [rule(closed), rule(open)]) {
      const props = transitions(body).map(p => p.split(/\s+/)[0])
      assert.ok(props.length >= 2, body)
      for (const p of props) assert.ok(['transform', 'opacity', 'visibility'].includes(p), `${p} would move the layout`)
    }
    // the panel slides (transform), the scrim fades (opacity): the first entry of each is its motion
    const moving = body => transitions(body).find(p => /^(transform|opacity) /.test(p))
    const openMs = ms(moving(rule(open)))
    const closeMs = ms(moving(rule(closed)))
    assert.equal(openMs, SEARCH_OPEN_MS)
    assert.ok(openMs >= 200 && openMs <= 250, `open ${openMs} ms`)
    assert.ok(closeMs < openMs && closeMs >= 120, `close ${closeMs} ms`)
    // ease-out in (decelerates into place), ease-in out (accelerates away)
    assert.match(moving(rule(open)), /cubic-bezier\(0, 0, 0\.2, 1\)/)
    assert.match(moving(rule(closed)), /cubic-bezier\(0\.4, 0, 1, 1\)/)
    // closed it is gone for taps, the keyboard and screen readers, once the slide up has ended
    assert.match(rule(closed), new RegExp(`visibility 0s linear ${closeMs}ms`))
  }
  assert.match(rule(PANEL), /transform: translateY\(-100%\);/)
  assert.match(rule(`${PANEL}.open`), /transform: none;/)
  // an opaque sheet: a fade while it slides laid its text over the logo's for a few frames (Design's frames, 2026-12-11)
  assert.doesNotMatch(rule(PANEL) + rule(`${PANEL}.open`), /opacity/)
  assert.match(rule('.home-search-scrim'), /opacity: 0;/)
})

// source-match-ok: the style sheet's rules, which only a browser applies (measured in the before/after captures)
test('reduced motion: it shows and goes at once', () => {
  // the one rule that cuts all motion still stands, and nothing here outweighs it
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{\s*animation-duration: 0\.001ms !important;[\s\S]*?transition-duration: 0\.001ms !important;/)
  assert.doesNotMatch(rule(PANEL) + rule(`${PANEL}.open`) + rule('.home-search-scrim') + rule('.home-search-scrim.open'), /!important/)
})

// source-match-ok: a tap and focus after mount in the app: what a static render cannot drive
test('the cursor goes in inside the tap, without scrolling the page; the scrim and Escape close it', () => {
  // iOS raises the keyboard only for a focus made in the tap's own handler (owner, 2026-12-11): the block is opened
  // at once (flushSync), so its field can take focus while the panel slides; no timer, no next frame
  const toggle = home.slice(home.indexOf('function toggleSearch('), home.indexOf('function closeSearch('))
  assert.match(toggle, /flushSync\(\(\) => setSearchOpen\(true\)\)\s*document\.querySelector\('\.home-search input'\)\?\.focus\(\{ preventScroll: true \}\)/)
  assert.doesNotMatch(toggle, /setTimeout|requestAnimationFrame/)
  assert.match(home, /import \{ flushSync \} from 'react-dom'/)
  const close = home.slice(home.indexOf('function closeSearch('), home.indexOf('}', home.indexOf('setSearchOpen(false)', home.indexOf('function closeSearch('))))
  assert.match(close, /focus\(\{ preventScroll: true \}\)/) // the keyboard goes down with the panel, focus back where it came from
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
