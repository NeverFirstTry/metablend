// Owner, 2026-11-28, with the go for the deploy of that evening:
// 1. "Add the hour range on one line in headlines." At phone width "Regen wahrscheinlich heute 17:00-19:00" broke
//    after the hyphen, and "17:00-" above "19:00" reads as two times.
// 2. "When the headline changes after the two-hour data arrives, cross-fade it instead of swapping." The headline
//    was keyed by its sentence, so "Regen wahrscheinlich …" turning into "Es regnet …" a moment after the page
//    drew threw the box out and played its entrance again.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { headlineText } from './outlook/text.js'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: Headline, fadeTo } = await import('../app/components/outlook/Headline.jsx')

const D = '2026-11-29'
const windowAt = { code: 'rain_window', from: `${D}T17:00`, to: `${D}T19:00`, precip: 'rain', agree: 5, total: 6 }
const sentence = lang => headlineText(lang, 'today', windowAt, { todayLocal: D })
const ONE_LINE = '<span class="whitespace-nowrap">17:00-19:00</span>'

test('an hour range in a headline cannot break after its hyphen', () => {
  assert.equal(sentence('de').title, 'Regen wahrscheinlich heute 17:00-19:00')
  assert.ok(render(h(Headline, { text: sentence('de') })).includes(`Regen wahrscheinlich heute ${ONE_LINE}`))
  assert.ok(render(h(Headline, { text: sentence('en') })).includes(`Rain likely ${ONE_LINE} today`))
  // a summit window is a headline too
  assert.ok(render(h(Headline, { text: { title: 'Gipfelfenster heute 11:00-14:00' }, tone: 'answer' })).includes('<span class="whitespace-nowrap">11:00-14:00</span>'))
})

test('only the range is held together: a language without spaces keeps its other breaks', () => {
  const ja = render(h(Headline, { text: sentence('ja') }))
  assert.ok(ja.includes(`${ONE_LINE}に雨の可能性`), ja)
  assert.equal(ja.split('whitespace-nowrap').length, 2, 'one held span, the range')
})

test('a headline without a range is drawn as it was', () => {
  const dry = render(h(Headline, { text: { title: 'Heute bleibt es trocken', sub: 'Höchstwert 4° um 13:00' } }))
  assert.ok(!dry.includes('whitespace-nowrap'))
  assert.ok(dry.includes('>Heute bleibt es trocken</span>'))
})

test('a sentence that changes in place keeps the old one to fade it out; the same sentence changes nothing', () => {
  const resting = { shown: 'Regen wahrscheinlich heute 17:00-19:00', was: null }
  assert.equal(fadeTo(resting, resting.shown), resting, 'the same object: no new render, no loop')
  assert.deepEqual(fadeTo(resting, 'Es regnet, lässt gegen 19:00 nach'), { shown: 'Es regnet, lässt gegen 19:00 nach', was: resting.shown })
})

test('at rest a headline is one sentence, with or without a name for its answer (the finished picture)', () => {
  const plain = render(h(Headline, { text: sentence('de'), tone: 'rain' }))
  const named = render(h(Headline, { text: sentence('de'), tone: 'rain', same: 'Regen wahrscheinlich heute 17:00-19:00' }))
  assert.equal(named, plain)
  assert.ok(!plain.includes('headline-out') && !plain.includes('headline-in'))
  assert.equal(plain.split('Regen wahrscheinlich').length, 2)
})

test('the fade is an animation, so Reduce Motion\'s one rule turns it into a plain swap', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  assert.match(css, /\.headline-in\s*\{\s*animation:\s*mb-fade-in /)
  assert.match(css, /\.headline-out\s*\{\s*animation:\s*mb-fade-out /)
  assert.match(css, /@keyframes mb-fade-out\s*\{\s*to\s*\{\s*opacity:\s*0;?\s*\}\s*\}/)
  // the rule every animation falls under
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\*, \*::before, \*::after\s*\{\s*animation-duration: 0\.001ms !important/)
})
