// The "Wetter" app icon (owner, 2026-11-28, his sketch): a wide, flat cloud on a straight base with the sun rising
// behind its top right, one gold only (#ffd98a on Slate), no letters; its light, dark and tinted looks for iPhone.
// It reads scripts/brand/weather-icon.mjs, not icons.mjs: icons.mjs loads brand.mjs, whose letters need
// opentype.js, which a plain npm install does not have (Fable, 2026-11-28: 1,556 of 1,557 on a clean install).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WEATHER } from '../scripts/brand/weather-icon.mjs'

const art = look => WEATHER[look].join('')

test('the Wetter icon: the sun in the one gold on Slate, a cloud, no letters, no second gold', () => {
  assert.equal(WEATHER.bg, '#0f151b', 'Slate behind')
  assert.match(art('icon'), /fill="#ffd98a"/, 'the gold sun')
  assert.doesNotMatch(art('icon'), /#a86e00/i, 'no dark gold (it clashed with the sun)')
  assert.doesNotMatch(art('icon'), /<path d="M[^"]{200,}/, 'no letter outlines (they were too small to read at 60 px)')
  // the base is one path ending in its own arc, so no seam shows where shapes would meet at a point
  assert.match(art('icon'), /<path d="M27 74H75a7 7 0 0 0 0-14H27z"\/>/)
})

test('it has its dark and tinted looks for iPhone', () => {
  assert.match(art('dark'), /fill="#dfe5ee"/, 'the dark look\'s dimmer cloud')
  assert.doesNotMatch(art('dark'), /#0f151b/, 'no Slate: iOS draws its own dark tile')
  assert.deepEqual([...art('tinted').matchAll(/fill="([^"]+)"/g)].map(m => m[1]).sort(), ['#9a9a9a', '#fff'], 'tinted: grey and white only, for iOS to colour')
})

test('the picker lists it from this module', async t => {
  // icons.mjs needs opentype.js (scripts/brand/brand.mjs header); where it is not installed, this one step waits
  let ICONS
  try { ({ ICONS } = await import('../scripts/brand/icons.mjs')) } catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' || /opentype/.test(e.message)) return t.skip('opentype.js not installed (icon scripts only)')
    throw e
  }
  assert.equal(ICONS.find(i => i.id === 'weather'), WEATHER)
})
