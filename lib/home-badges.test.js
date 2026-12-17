// The store badges on the home page (owner, 2026-12-17: "Place the badge pair in the hero, directly below the
// search field, so it is visible without scrolling on desktop and on a phone ... Size: 48 px high on mobile,
// 56 px on desktop, same height for both, aspect ratio kept, Apple clear space at least a quarter of the badge
// height. Remove the badge pair above the footer (one App Store badge per page). The text links 'App Store /
// Google Play' and the trademark lines in the footer stay.").
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

test('the home page shows the store badges once: below the search field and above the forecast, in the bigger size, and not above its footer', () => {
  // source-match-ok: JSX placement and class names in a client page that needs a forecast to render; the phone layout check and the before/after pictures show the rendering
  const page = read('../app/HomePage.jsx')
  assert.equal(page.split('<OfficialBadges').length - 1, 1, 'one pair: Apple allows one App Store badge per page')
  const search = page.indexOf('id="home-search-block"'), badges = page.indexOf('<OfficialBadges'), results = page.indexOf('className={`home-data ')
  assert.ok(search > 0 && results > search, 'the search block comes before the results')
  assert.ok(badges > search && badges < results, 'the badges stand between the search field and the forecast')
  assert.match(page.slice(badges, badges + 80), /<OfficialBadges lang=\{lang\} big /, 'in the bigger size')
  assert.ok(page.indexOf('id="how-it-works"') > badges, 'nothing is left near the footer')
  assert.match(page, /<Footer lang=\{lang\} badges=\{false\} \/>/, 'the footer of this page keeps its text links and shows no second pair')
})

test('the badges are 40 px high, and 48 px on a phone and 56 px on a wider screen where a page asks for the bigger size, both badges alike', () => {
  // source-match-ok: class names of a component; the pictures at 390 and 1440 px show the sizes
  const badges = read('../app/components/OfficialBadges.jsx')
  assert.match(badges, /big \? 'h-12 md:h-14' : 'h-10'/, 'one height for both badges, the width follows it')
  assert.match(badges, /big \? 'gap-3 md:gap-4' : 'gap-3'/, 'a quarter of the height stays clear between them: 12 of 48 px, 16 of 56 px')
  assert.match(badges, /w-auto/)
})
