import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { LANGUAGES } from './i18n.js'

test('the privacy page has a full notice for every language', () => {
  // source-match-ok: the privacy text itself is the subject, one notice per language
  const src = fs.readFileSync(new URL('../app/privacy/content.jsx', import.meta.url), 'utf8')
  for (const { code } of LANGUAGES) assert.match(src, new RegExp(`^  ${code}: \\{$`, 'm'), `privacy ${code}`)
  assert.equal((src.match(/updated: '/g) ?? []).length, LANGUAGES.length)
})

// The Android tester sign-up ended with the launch of 17 December 2026: the form and its two addresses are gone
// (lib/testers-removed.test.js) and the list is deleted. The notice described it in two places, a section of its
// own and a bracket after "no accounts" in the opening paragraph. Both are out in every language (owner,
// 2026-12-18: "Privacy notice: remove the tester sign-up wording", "in all languages"). The section was the only
// place that named Google Play.
const TESTER = { en: /tester/i, de: /tester/i, fr: /testeur/i, es: /probador/i, it: /tester/i, nl: /tester/i, pl: /tester/i, cs: /tester/i, sl: /preizkuševal/i, pt: /testador/i, ja: /テスター/, zh: /测试者/, ko: /테스터/ }

test('no language describes the Android tester sign-up any more: twelve sections each, no bracket after "no accounts"', () => {
  // source-match-ok: the privacy text itself is the subject, a passage that must not come back
  const src = fs.readFileSync(new URL('../app/privacy/content.jsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const blocks = src.split(/\n {2}(?=[a-z]{2}: \{\n)/).slice(1).map(b => b.slice(0, b.indexOf('\n  },')))
  assert.equal(blocks.length, LANGUAGES.length)
  const sections = b => (b.match(/^ {6}\{ title: '/gm) ?? []).length
  for (const b of blocks) {
    const code = b.slice(0, 2)
    assert.equal(sections(b), 12, `privacy ${code}: sections`)
    assert.doesNotMatch(b, /Google Play/, `privacy ${code}: the sign-up's section`)
    assert.doesNotMatch(b, TESTER[code], `privacy ${code}: a word for the testers`)
    const intro = b.match(/^ {4}intro: .*$/m)[0]
    assert.doesNotMatch(intro, /<\/strong>\s*[(（]/, `privacy ${code}: the bracket after "no accounts"`)
  }
})

// Version 1.0 is in the App Store and on Google Play since 17 December 2026, so the first sentence no longer calls
// MetaBlend an app "in development" (owner, 2026-12-18: "remove "in development" / "in Entwicklung" from the first
// sentence in all 13 languages, since 1.0 is live"). Only the opening paragraph: the terms keep their section on a
// free service in development, which says that features can change.
const IN_DEVELOPMENT = { en: /development/i, de: /Entwicklung/, fr: /développement/, es: /desarrollo/, it: /sviluppo/, nl: /ontwikkeling/, pl: /rozwijan/, cs: /vývoj/, sl: /razvoj/, pt: /desenvolvimento/, ja: /開発/, zh: /开发/, ko: /개발/ }

test('no language calls MetaBlend an app in development in the notice\'s opening paragraph', () => {
  // source-match-ok: the privacy text itself is the subject, a phrase that must not come back
  const src = fs.readFileSync(new URL('../app/privacy/content.jsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const blocks = src.split(/\n {2}(?=[a-z]{2}: \{\n)/).slice(1).map(b => b.slice(0, b.indexOf('\n  },')))
  assert.equal(blocks.length, LANGUAGES.length)
  for (const b of blocks) {
    const code = b.slice(0, 2)
    const intro = b.match(/^ {4}intro: .*$/m)[0]
    assert.match(intro, /MetaBlend/, `privacy ${code}: the opening paragraph`)
    assert.doesNotMatch(intro, IN_DEVELOPMENT[code], `privacy ${code}: in development`)
  }
})
