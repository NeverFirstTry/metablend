// The app draws edge to edge under a transparent status bar (mobile/android MainActivity EdgeToEdge, viewport-fit=cover
// on iPhone), and the page scrolled beneath the clock and the status icons (Build's A52 check, 2026-12-03; owner,
// 2026-12-07: "content under the status bar in the app view", a visible bug for launch). A band of the page's own sky,
// as tall as the status bar, now lies over the page in the app: at rest the screen looks as before, scrolled text
// passes under it.
// source-match-ok: the cascade of globals.css, which no render here applies
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') // comments out, rules only
const rule = sel => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].split(',').map(s => s.trim()).includes(sel)).map(m => m[2]).join(';')

test('the app view has a band over the status bar, painted with the sky itself', () => {
  const band = rule('html[data-app] body::after')
  assert.match(band, /position:\s*fixed/, 'fixed, so it stays at the top while the page scrolls')
  assert.match(band, /clip-path:\s*inset\(0 0 calc\(100% - var\(--sa-top\)\) 0\)/, 'as tall as the status bar (the safe area: 0 where there is none)')
  assert.match(band, /pointer-events:\s*none/, 'taps go through to the page')
  // the same rule as the sky behind the page, over the whole screen and cut: the gradients line up, no seam
  const sky = rule(':root body::before')
  assert.ok(sky.includes('linear-gradient(180deg, var(--sky-a)'), 'the sky layer')
  assert.equal(rule('html[data-app] body::after').includes('linear-gradient(180deg, var(--sky-a)'), true, 'the band shares the sky\'s background')
  // above everything that scrolls, maps included (Leaflet's controls sit at 1000)
  const z = Math.max(...[...band.matchAll(/z-index:\s*(-?\d+)/g)].map(m => +m[1]))
  assert.ok(z > 1000, `z-index ${z}`)
})

test('the website is untouched: no band outside the app view', () => {
  assert.equal(rule('body::after'), '', 'no band for every visitor')
  assert.equal(rule(':root body::after'), '')
})
