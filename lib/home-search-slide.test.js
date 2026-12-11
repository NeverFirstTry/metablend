// The search panel slides (owner, 2026-12-11): where the search folds (the app, a returning user), a tap on the
// magnifier or the place's name opened the block at once and pushed the page down. It now slides down from the top
// of the screen over the page and back up, transform and opacity only, so nothing behind it moves; the cursor goes
// into the field once it has slid; reduced motion shows and hides it at once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { searchFloats, SEARCH_OPEN_MS, searchFocusDelay } from './home-search.js'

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

test('it lies over the page, so opening and closing move nothing behind it', () => {
  const panel = rule(PANEL)
  assert.match(panel, /position: fixed;/)
  assert.match(panel, /top: 0;/)
  assert.match(rule('.home-search-scrim'), /position: fixed; inset: 0;/)
})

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

test('reduced motion: it shows and goes at once, and the cursor goes in at once', () => {
  // the one rule that cuts all motion still stands, and nothing here outweighs it
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{\s*animation-duration: 0\.001ms !important;[\s\S]*?transition-duration: 0\.001ms !important;/)
  assert.doesNotMatch(rule(PANEL) + rule(`${PANEL}.open`) + rule('.home-search-scrim') + rule('.home-search-scrim.open'), /!important/)
  assert.equal(searchFocusDelay(true), 0)
  assert.equal(searchFocusDelay(false), SEARCH_OPEN_MS)
})

// source-match-ok: a tap, a timer and focus after mount in the app: what a static render cannot drive
test('the cursor goes in after the slide without scrolling the page; the scrim and Escape close it', () => {
  const toggle = home.slice(home.indexOf('function toggleSearch('), home.indexOf('function closeSearch('))
  assert.match(toggle, /setTimeout\(\(\) => document\.querySelector\('\.home-search input'\)\?\.focus\(\{ preventScroll: true \}\), searchFocusDelay\(/)
  assert.doesNotMatch(toggle, /requestAnimationFrame/) // the old focus at the next frame, under a panel still moving
  const close = home.slice(home.indexOf('function closeSearch('), home.indexOf('}', home.indexOf('setSearchOpen(false)', home.indexOf('function closeSearch('))))
  assert.match(close, /clearTimeout\(focusTimer\.current\)/) // a close before the slide ended puts no cursor in a hidden field
  assert.match(close, /focus\(\{ preventScroll: true \}\)/) // the keyboard goes down with the panel, focus back where it came from
  assert.match(home, /<div className=\{`home-search-scrim\$\{searchShown \? ' open' : ''\}`\} onClick=\{closeSearch\} aria-hidden="true" \/>/)
  assert.match(home, /onKeyDown=\{e => \{ if \(e\.key === 'Escape' && floats\) closeSearch\(\) \}\}/)
  // a place loaded closes it the same way
  assert.match(home, /if \(!silent\) closeSearch\(\)/)
})
