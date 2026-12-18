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
