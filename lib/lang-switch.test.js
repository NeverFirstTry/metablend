// A language picked by hand switches the page in place (lib/lang-switch.js): the cookie for the next visit, the
// texts, then every reader of the shared language. The app's More page reloaded instead, and the reload flickered:
// the tab bar gone for several frames, the icon grid arriving late and pushing the page down (owner, 2026-12-02,
// build 4 recording; again 2026-12-07: "visible bugs for launch").
import { test } from 'node:test'
import assert from 'node:assert/strict'

const page = { cookies: [], html: { lang: 'en', dataset: {} } }
globalThis.document = {
  get cookie() { return '' },
  set cookie(v) { page.cookies.push(v) },
  documentElement: page.html,
}
const { switchLang } = await import('./lang-switch.js')
const { knownLang } = await import('./ui-prefs.js')
const { t } = await import('./i18n.js')

test('a language picked by hand: kept in the cookie, its texts loaded, the page and its readers in it', async () => {
  page.cookies = []
  assert.equal(await switchLang('de'), 'de')
  assert.match(page.cookies.at(-1), /^metablend_lang=de; expires=/)
  assert.equal(knownLang(), 'de')
  assert.equal(page.html.lang, 'de')
  assert.equal(t('de', 'more'), (await import('./i18n/de.js')).default.more, 'the German texts are there')
})

test('"System": the cookie goes and the phone\'s language is shown (English for one we do not speak)', async () => {
  page.cookies = []
  assert.equal(await switchLang('system', { nav: 'it-IT' }), 'it')
  assert.match(page.cookies.at(-1), /^metablend_lang=; expires=Thu, 01 Jan 1970/)
  assert.equal(knownLang(), 'it')
  assert.equal(await switchLang('system', { nav: 'sv-SE' }), 'en')
  assert.equal(page.html.lang, 'en')
})

test('two picks in a row: the later one wins, whichever texts arrive first', async () => {
  const first = switchLang('ja'), second = switchLang('fr')
  assert.deepEqual(await Promise.all([first, second]), [null, 'fr'])
  assert.equal(knownLang(), 'fr')
  assert.equal(page.html.lang, 'fr')
})
