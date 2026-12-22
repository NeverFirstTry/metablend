// The rain radar is paused (owner, 2026-12-22: "Decision: radar off, as you recommend. No embed." and "Off by
// default in the code, so it does not depend on the Vercel variable. Remove every trace ... Keep what an OPERA
// layer can reuse."). The provider of the layer until then answered that its interface may not be used for
// MetaBlend and asked for its data to be gone after 31 December 2026 (docs/launch-checklist.md has the passages).
// lib/radar.js holds the place for the next source. While it is empty the Today tab has no radar fold, the browser
// is given no host to ask for a radar, and nothing a visitor reads names one.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { RADAR_SOURCE, radarOn } from './radar.js'
import { headlineToday } from './outlook/headlines.js'
import { t } from './i18n.js'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: TabToday } = await import('../app/components/outlook/TabToday.jsx')
const { tempFormatter, deltaFormatter, spanFormatter } = await import('./outlook/text.js')

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const LANGS = ['en', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'cs', 'sl', 'pt', 'ja', 'zh', 'ko']
const RADAR = /radar|レーダー|雷达|레이더/i
const D = '2026-12-14'
const hours = ['09', '10', '11', '12'].map(hh => ({ t: `${D}T${hh}:00`, temp: 3, lo: 2, hi: 4, rainPct: 10, rainVotes: 0, rainCallers: 6, windKmh: 8, icon: '☁️', code: 3 }))
const fmt = { fmtTemp: tempFormatter('C'), fmtDelta: deltaFormatter('C'), fmtSpan: spanFormatter('C') }
const tab = () => render(h(TabToday, {
  outlook: { nowLocal: `${D}T09:00`, hourly: hours, headlines: { today: headlineToday(hours, { todayLocal: D }) }, notes: [], sun: { sunrise: '07:40', sunset: '16:00' }, lat: 48.2082, lon: 16.3738 },
  now: null, unit: 'C', lang: 'de', fmt,
}))
// the switch of 12 December read this variable; it decides nothing any more
const withValue = (value, fn) => {
  const before = process.env.NEXT_PUBLIC_RADAR
  if (value === undefined) delete process.env.NEXT_PUBLIC_RADAR; else process.env.NEXT_PUBLIC_RADAR = value
  try { return fn() } finally { if (before === undefined) delete process.env.NEXT_PUBLIC_RADAR; else process.env.NEXT_PUBLIC_RADAR = before }
}

test('no source is set: the radar is off in the code, whatever the variable of the old switch says', () => {
  assert.equal(RADAR_SOURCE, null)
  for (const value of [undefined, 'on', 'off', '']) assert.equal(withValue(value, () => radarOn()), false, JSON.stringify(value))
})

test('the Today tab has no radar fold; the rest of the tab stays', () => {
  for (const value of [undefined, 'on']) {
    const html = withValue(value, tab)
    assert.doesNotMatch(html, /Regenradar/, 'no fold to open, so no map and no request for a radar picture')
    assert.match(html, /Stunde für Stunde/, 'the hours are still there')
  }
})

test('the link on a city page promises no radar, in any language', () => {
  for (const lang of LANGS) {
    assert.doesNotMatch(t(lang, 'cityOpen'), RADAR, lang)
    assert.match(t(lang, 'cityOpen'), /\{name\}.*\{n\}|\{n\}.*\{name\}/, `${lang}: the place and the number of sources are still named`)
  }
})

test('the credit line names no radar source while there is none', async () => {
  const { default: Credits } = await import('../app/components/Credits.jsx')
  for (const lang of LANGS) assert.doesNotMatch(render(h(Credits, { lang, full: true })), RADAR, lang)
})

test('the manifest and the search keywords name no radar', async () => {
  assert.doesNotMatch(JSON.parse(readFileSync(new URL('../public/manifest.json', import.meta.url), 'utf8')).description, RADAR)
  const { siteMetadata, SITE_DESCRIPTION } = await import('./site-metadata.js')
  assert.doesNotMatch(JSON.stringify(siteMetadata) + SITE_DESCRIPTION, RADAR)
})

// A ban over the tracked files, as the street address has one (lib/legal-pages.test.js): the former provider's name
// and hosts stand in no page, text, policy or script. The tests that hold the ban may name it; so may the privacy
// notice until its new wording is approved (German first), and then that line goes from this list.
test('no page, text, policy or script names the former provider or its hosts', () => {
  const allowed = ['app/privacy/content.jsx', 'lib/legal-pages.test.js', 'lib/next-config.test.js', 'lib/radar-switch.test.js']
  const hits = execFileSync('git', ['grep', '--untracked', '-l', '-i', 'rainviewer', '--', 'app', 'lib', 'public', 'scripts', 'store', 'fastlane', 'mobile', 'next.config.mjs', 'README.md'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
  assert.deepEqual(hits.filter(f => !allowed.includes(f)), [])
  // the feature list for search engines (app/layout.js) and the README promise no radar either; git grep ends with 1 when it finds nothing
  let promised = ''
  try { promised = execFileSync('git', ['grep', '--untracked', '-n', '-i', 'rain radar', '--', 'app/layout.js', 'README.md', 'mobile/README.md'], { cwd: ROOT, encoding: 'utf8' }) } catch (e) { if (e.status !== 1) throw e }
  assert.equal(promised, '')
})
