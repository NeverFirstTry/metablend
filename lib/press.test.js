import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PRESS, PRESS_KIT, pressFor } from './press.js'
import { SAFE, CLAIMS, CHEAP, DASH } from './wording.js'

const texts = p => [p.title, p.intro, p.factsTitle, ...p.facts.flat(), p.contactTitle, p.storesTitle, p.storesSoon, p.kitTitle, p.kitText, p.kitButton, ...p.kitItems, p.previewDark, p.previewLight, p.previewIcon, p.videoTitle, ...p.videos.map(v => v[2]), p.videoDownload]

// the press page and the kit's README speak for MetaBlend to journalists: the store's rules hold
test('press texts — English and German, no dash, no safety word, no reliability claim, no bargain word', () => {
  for (const lang of ['en', 'de']) for (const s of texts(PRESS[lang])) {
    assert.doesNotMatch(s, DASH, `${lang}: ${s}`)
    assert.doesNotMatch(s, SAFE[lang], `${lang}: ${s}`)
    assert.doesNotMatch(s, CLAIMS[lang], `${lang}: ${s}`)
    if (CHEAP[lang]) assert.doesNotMatch(s, CHEAP[lang], `${lang}: ${s}`)
  }
  assert.deepEqual(Object.keys(PRESS.de), Object.keys(PRESS.en))
  assert.equal(PRESS.de.facts.length, PRESS.en.facts.length)
  assert.equal(PRESS.de.kitItems.length, PRESS.en.kitItems.length)
})

test('pressFor — German readers get German, everyone else English', () => {
  assert.equal(pressFor('de'), PRESS.de)
  for (const lang of ['en', 'fr', 'ja', undefined]) assert.equal(pressFor(lang), PRESS.en)
})

// each press page leads with its reader's language (owner, 2026-12-05): the first film is the pack's own and is the one
// described in full; the second is "the same film" in the other language
test('press films — each page leads with its own language, described in full', () => {
  for (const lang of ['en', 'de']) {
    const [first, second] = PRESS[lang].videos
    assert.match(first[0], new RegExp(`-${lang}\\.mp4$`), `${lang}: its own film first`)
    assert.match(first[1], new RegExp(`-${lang}-poster\\.webp$`), `${lang}: with its own poster`)
    assert.match(first[2], /28/, `${lang}: the first film is described in full`)
    assert.doesNotMatch(second[0], new RegExp(`-${lang}\\.mp4$`), `${lang}: the other language second`)
    assert.doesNotMatch(second[2], /28/, `${lang}: the second is "the same film"`)
  }
})

test('press kit — the zip and the previews /press shows are in public/', () => {
  for (const f of [PRESS_KIT, '/press/metablend-wordmark-dark.svg', '/press/metablend-wordmark-light.svg', '/press/metablend-mark-dark.svg', '/press/metablend-app-icon.png', ...PRESS.en.videos.flatMap(v => v.slice(0, 2)), ...PRESS.de.videos.flatMap(v => v.slice(0, 2))]) {
    assert.ok(fs.existsSync(`public${f}`), f)
  }
  for (const f of ['/press/metablend-wordmark-dark.svg', '/press/metablend-mark-dark.svg']) assert.doesNotMatch(fs.readFileSync(`public${f}`, 'utf8'), /NaN/, f)
})
