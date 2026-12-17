// The website header's nav named the testers page after Aviation until the app was in both stores (owner,
// 2026-11-27). The tester programme ended with the launch and its page is a redirect to the home page (owner,
// 2026-12-17: "keep nothing tester-related in nav, footer or sitemap"), so the nav is the five pages, always.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { siteNav } = await import('../app/components/SiteHeader.jsx')

test('the nav is the five pages and has no testers page, whichever stores are live', () => {
  for (const stores of [undefined, {}, { android: 'p' }, { ios: 'a' }, { ios: 'a', android: 'p' }]) {
    assert.deepEqual(siteNav(stores).map(([href]) => href), ['/leaderboard', '/heatmap', '/planner', '/hike', '/aviation'])
  }
})

// source-match-ok: the nav item's look is its class, the same one line for every item
test('every nav item has the same neutral class: no gold', () => {
  const src = readFileSync(new URL('../app/components/SiteHeader.jsx', import.meta.url), 'utf8')
  assert.match(src, /const NAV = siteNav\(\)/)
  assert.match(src, /\{NAV\.map\(\(\[href, key\]\) => <Link [^\n]*?className="min-h-11 lg:min-h-0 inline-flex items-center text-zinc-400 hover:text-emerald-400 transition-colors">/)
})
