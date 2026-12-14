// The radar's off switch (owner, 2026-12-12: "build the switch into the bundle, default ON. Decision on Wednesday
// depending on RainViewer's answer"). RainViewer's page says its free API "is available for personal and educational
// use only"; the owner asked RainViewer whether MetaBlend may use it. If the answer is no, or none comes, one
// environment variable takes the radar off the Today tab: NEXT_PUBLIC_RADAR=off in Vercel, then a redeploy (the value
// is built into the pages). Nothing is loaded from RainViewer then, because the browser asks it only from that card.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { radarOn } from './radar.js'
import { headlineToday } from './outlook/headlines.js'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: TabToday } = await import('../app/components/outlook/TabToday.jsx')
const { tempFormatter, deltaFormatter, spanFormatter } = await import('./outlook/text.js')

const D = '2026-12-14'
const hours = ['09', '10', '11', '12'].map(hh => ({ t: `${D}T${hh}:00`, temp: 3, lo: 2, hi: 4, rainPct: 10, rainVotes: 0, rainCallers: 6, windKmh: 8, icon: '☁️', code: 3 }))
const fmt = { fmtTemp: tempFormatter('C'), fmtDelta: deltaFormatter('C'), fmtSpan: spanFormatter('C') }
const tab = () => render(h(TabToday, {
  outlook: { nowLocal: `${D}T09:00`, hourly: hours, headlines: { today: headlineToday(hours, { todayLocal: D }) }, notes: [], sun: { sunrise: '07:40', sunset: '16:00' }, lat: 48.2082, lon: 16.3738 },
  now: null, unit: 'C', lang: 'de', fmt,
}))
const withValue = (value, fn) => {
  const before = process.env.NEXT_PUBLIC_RADAR
  if (value === undefined) delete process.env.NEXT_PUBLIC_RADAR; else process.env.NEXT_PUBLIC_RADAR = value
  try { return fn() } finally { if (before === undefined) delete process.env.NEXT_PUBLIC_RADAR; else process.env.NEXT_PUBLIC_RADAR = before }
}

test('the switch: on unless the value is exactly "off"', () => {
  assert.equal(radarOn(undefined), true, 'nothing set: on, as before')
  assert.equal(radarOn('off'), false)
  for (const other of ['', 'on', '0', 'false', 'OFF ']) assert.equal(radarOn(other), true, JSON.stringify(other))
  assert.equal(withValue(undefined, () => radarOn()), true)
  assert.equal(withValue('off', () => radarOn()), false)
})

// the fold is closed until it is tapped: the map, and with it the first request to RainViewer, come only then
test('nothing set: the Today tab shows the radar fold, as before', () => {
  assert.match(withValue(undefined, tab), /Regenradar/)
})

test('NEXT_PUBLIC_RADAR=off: the Today tab has no radar fold; the rest of the tab stays', () => {
  const on = withValue(undefined, tab), off = withValue('off', tab)
  assert.doesNotMatch(off, /Regenradar/, 'no fold to open, so no map and no request to RainViewer')
  assert.match(off, /Stunde für Stunde/, 'the hours are still there')
  assert.ok(off.length < on.length)
})
