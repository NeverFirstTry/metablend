// The consensus film in "What is consensus forecasting?" (app/components/PromoVideo.jsx), on the website and,
// since 2026-12-01, in the app (owner): which file each visitor gets, what the first render holds, and where the
// film stands. Rendered with react-dom/server; the play logic runs in the browser and is checked on devices.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { promoFilm } from './promo-film.js'

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { default: PromoVideo } = await import('../app/components/PromoVideo.jsx')
const { default: HomePage } = await import('../app/HomePage.jsx')
const { exampleFrom } = await import('./landing.js')

// an app user's phone, for the first render (Node's own navigator is swapped out, then put back)
const APP = {
  window: { location: { search: '', pathname: '/', href: 'https://metablend.app/' }, matchMedia: () => ({ matches: true, addEventListener() {} }) },
  document: { cookie: 'metablend_app=1; metablend_lang=de', documentElement: { dataset: { app: '1' } } },
  navigator: { userAgent: 'Mozilla/5.0 (iPhone) MetaBlendApp', language: 'de-AT' },
}
APP.window.self = APP.window.top = APP.window
const inApp = fn => {
  const before = Object.keys(APP).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)])
  for (const [k, v] of Object.entries(APP)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true })
  try { return fn() } finally {
    for (const [k, d] of before) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]
  }
}

test('German film for German readers, English for everyone else', () => {
  assert.equal(promoFilm({ lang: 'de', wide: false, app: false }), '/promo/metablend-1x1-de')
  for (const lang of ['en', 'fr', 'zh', 'pl', undefined]) {
    assert.equal(promoFilm({ lang, wide: false, app: false }), '/promo/metablend-1x1-en', String(lang))
  }
})

test('the app gets the square film at every width; the website the 16:9 film only from 64rem', () => {
  assert.equal(promoFilm({ lang: 'de', wide: true, app: false }), '/promo/metablend-16x9-de')
  assert.equal(promoFilm({ lang: 'de', wide: true, app: true }), '/promo/metablend-1x1-de')
  assert.equal(promoFilm({ lang: 'en', wide: true, app: true }), '/promo/metablend-1x1-en')
  assert.equal(promoFilm({ lang: 'en', wide: false, app: true }), '/promo/metablend-1x1-en')
})

test('the first render: not hidden in the app, the poster in the reader\'s language, nothing loads before view', () => {
  for (const [lang, file] of [['de', 'de'], ['en', 'en'], ['fr', 'en']]) {
    const html = render(h(PromoVideo, { lang }))
    assert.doesNotMatch(html, /web-only/, `${lang}: shown in the app too`)
    assert.match(html, new RegExp(`<img src="/promo/metablend-1x1-${file}-poster\\.webp"`), `${lang}: square poster`)
    assert.match(html, new RegExp(`<source media="\\(min-width: 64rem\\)" srcSet="/promo/metablend-16x9-${file}-poster\\.webp"`), `${lang}: wide poster on the website`)
    assert.doesNotMatch(html, new RegExp(`metablend-(?:1x1|16x9)-${file === 'de' ? 'en' : 'de'}`), `${lang}: no file in the other language`)
    // the film itself has no source until it comes into view (sync), and the video stays muted, looped and inline
    const video = html.match(/<video[^>]*>/)[0]
    assert.doesNotMatch(video, /\bsrc=/, `${lang}: no film before it is in view`)
    for (const a of ['muted', 'loop', 'playsInline', 'preload="none"', 'aria-label=']) assert.ok(video.includes(a), `${lang}: video keeps ${a}`)
    assert.match(html, /<button[^>]*aria-label="[^"]+"/, `${lang}: the play and pause button`)
  }
})

test('the app\'s first render is the server\'s (the app is read after hydration, app-parity.test.js says why)', () => {
  for (const lang of ['de', 'en']) {
    const server = render(h(PromoVideo, { lang }))
    assert.equal(inApp(() => render(h(PromoVideo, { lang }))), server, lang)
  }
})

test('the film is the first thing in the folded explainer of the start page', () => {
  const fixture = f => JSON.parse(readFileSync(new URL(`./__fixtures__/${f}`, import.meta.url), 'utf8'))
  const forecast = fixture('forecast-vienna.json')
  const html = render(h(HomePage, { example: { ...exampleFrom(forecast), forecast, outlook: fixture('outlook-vienna.json') }, peaks: 42 }))
  const how = html.slice(html.indexOf('id="how-it-works"'))
  assert.ok(how.length < html.length, 'the explainer is on the page')
  const film = how.indexOf('promo-film'), text = how.indexOf('how-text')
  assert.ok(film > 0 && film < text, 'the film comes before the explainer\'s text')
})

test('the 16:9 box belongs to the website\'s desktop band; in the app the film stays square at every width', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  const wide = css.split('\n').filter(line => line.includes('.promo-film') && line.includes('16 / 9'))
  assert.ok(wide.length > 0, 'the website still has its 16:9 band')
  for (const line of wide) assert.ok(line.includes('html:not([data-app]) .promo-film'), line)
})
