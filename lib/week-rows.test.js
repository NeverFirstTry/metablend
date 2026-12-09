// The week list (UX review T1, owner: before launch): its agreement dots were explained only under the list, and
// nothing on a row showed that it opens the day's hours. The legend now stands above the list, and every day
// with hours ends in a chevron that turns when the day is open.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: Tab7d } = await import('../app/components/outlook/Tab7d.jsx')
const { tempFormatter, deltaFormatter, spanFormatter } = await import('./outlook/text.js')
const en = (await import('./i18n/en.js')).default
const outlook = JSON.parse(readFileSync(new URL('./__fixtures__/outlook-vienna.json', import.meta.url), 'utf8'))
const fmt = { fmtTemp: tempFormatter('C'), fmtDelta: deltaFormatter('C'), fmtSpan: spanFormatter('C') }

test('the legend for the dots stands above the list', () => {
  const html = render(h(Tab7d, { outlook, unit: 'C', lang: 'en', fmt }))
  const legend = html.indexOf(en.agreeHint.split(' ')[0] === '●●●' ? 'sources agree' : en.agreeHint)
  const firstRow = html.indexOf('aria-expanded')
  assert.ok(legend > 0 && legend < firstRow, 'legend before the first day')
})

// owner, 2026-12-09: "Agreement dots: grey, hollow for disagreement". The warning yellow of a day with low
// agreement read as a second gold beside the best-day card (dark: #ffd166 next to #ffd98a), and green is for status.
test('the agreement dots are one grey, filled for agreement and hollow for the rest, at every level', () => {
  const html = render(h(Tab7d, { outlook, unit: 'C', lang: 'en', fmt }))
  const labels = { [en.agree1]: 1, [en.agree2]: 2, [en.agree3]: 3 }
  const dots = html.split('role="img"').slice(1)
    .map(s => s.slice(0, s.indexOf('</button>')))
    .map(s => ({ s, label: s.match(/aria-label="([^"]+)"/)?.[1] }))
    .filter(d => d.label in labels)
  assert.deepEqual([...new Set(dots.map(d => labels[d.label]))].sort(), [1, 2, 3], 'the recording has all three levels')
  for (const { s, label } of dots) {
    const level = labels[label]
    assert.equal((s.match(/●/g) ?? []).length, level, `${label}: ${level} filled`)
    assert.equal((s.match(/○/g) ?? []).length, 3 - level, `${label}: ${3 - level} hollow`)
    assert.match(s, new RegExp(`title="${label}"`), 'the title names the level as before')
    assert.doesNotMatch(s, /var\(--(ok|warn|accent)\)/, `${label}: no green, yellow or gold`)
    assert.deepEqual([...new Set(s.match(/color:[^;"]+/g))], ['color:var(--muted)'], `${label}: one grey`)
  }
})

test('every day that opens ends in a chevron', () => {
  const html = render(h(Tab7d, { outlook, unit: 'C', lang: 'en', fmt }))
  const rows = html.split('aria-expanded').slice(1).map(r => r.slice(0, r.indexOf('</button>')))
  const openable = rows.filter(r => !/^="(true|false)" disabled=""/.test(r))
  assert.ok(openable.length > 0)
  for (const r of openable) assert.match(r, /lucide-chevron-down/)
})
