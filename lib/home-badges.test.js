// The store badges on the home page (owner, 2026-12-17: "move the existing badge pair up, directly below the
// first screen (hero), mobile and desktop. No new heading, no new strings ... One App Store badge per page, so
// move, don't duplicate. Remove it from above the footer."). Read from the page's source: the pair stands once,
// at the head of the forecast block, which follows the hero on a phone and spans the page under it on a desktop.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const page = readFileSync(new URL('../app/HomePage.jsx', import.meta.url), 'utf8')

test('the home page shows the store badges once, under the hero and above the forecast tabs, and not above its footer', () => {
  // source-match-ok: JSX placement in a client page that needs a forecast to render; the phone layout check and the before/after pictures show the rendering
  assert.equal(page.split('<OfficialBadges').length - 1, 1, 'one pair: Apple allows one App Store badge per page')
  const hero = page.indexOf('className="home-now '), forecast = page.indexOf('className="home-forecast '), badges = page.indexOf('<OfficialBadges'), tabs = page.indexOf('<RangeTabs')
  assert.ok(hero > 0 && forecast > hero, 'the hero comes before the forecast block')
  assert.ok(badges > forecast && badges < tabs, 'the badges head the forecast block, before the tabs')
  assert.ok(page.indexOf('id="how-it-works"') > badges, 'nothing is left near the footer')
  assert.match(page, /<Footer lang=\{lang\} badges=\{false\} \/>/, 'the footer of this page shows no second pair')
})
