// Owner, 2026-11-28: "A summit day's icon follows the day's word when there's a meaningful chance of
// precipitation, so "Regen" never stands beside a snow icon. Otherwise keep noon's condition." Seen on Ben Nevis
// that day: Tuesday read "94% Regen" beside what looked like a snow cloud. Correction of the same day, from the
// pictures' pixels: that icon was the SHOWERS cloud (noon at 0.1 degrees with a drizzle code), which the page
// draws as a cloud with dots, 50 of 2,704 pixels away from the snow cloud at that size. The first version of this
// rule kept "showers at noon" on a rainy day and so left that very row as it was. A day now never keeps the
// showers cloud beside its word: rain and mixed get the rain cloud, snow the snow cloud.
// The other case stays covered: noon below freezing draws a real snow cloud while the day's word is rain.
// The word is what most of the day's chance falls as (the mild hours). "Meaningful" is the chance at which the
// summit window itself calls an hour precipitation (lib/hike/window.js LIMITS.rainPct), the same number a route
// stage turns its icon into the rain cloud at (lib/route/flag.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summitDays } from './hike/blend.js'
import { LIMITS } from './hike/window.js'

const D = '2026-12-01'
const hour = (hh, temp, rainPct, icon) => ({ t: `${D}T${hh}:00`, temp, rainPct, icon, windKmh: 20, freezingLevel: 800, storm: 'low' })
const day = hours => summitDays(hours)[0]

test('Ben Nevis, 1 December 2026: "94% rain" no longer stands beside a snow cloud', () => {
  // noon is below freezing and draws snow; most of the day's chance falls in the mild afternoon
  const d = day([hour('06', -3, 20, '🌨'), hour('12', -2, 40, '🌨'), hour('15', 4, 94, '🌧'), hour('18', 5, 90, '🌧')])
  assert.deepEqual([d.rainPct, d.precip], [94, 'rain'])
  assert.equal(d.icon, '🌧', 'the icon says what the word says')
})

test('Ben Nevis, Tuesday 1 December 2026, as the forecast really was: showers at noon beside "94% Regen"', () => {
  // the recorded hours of 28 November, every third one: mild and wet until noon, then colder
  const d = day([
    hour('00', 3.4, 84, '🌦'), hour('03', 3.7, 90, '🌦'), hour('06', 4.4, 93, '🌧'), hour('09', 3.7, 93, '🌦'),
    hour('12', 0.1, 87, '🌦'), hour('15', -1.9, 74, '🌨'), hour('18', -2.1, 59, '🌨'), hour('21', -2.5, 36, '🌤'),
  ])
  assert.deepEqual([d.rainPct, d.precip], [93, 'rain'])
  assert.equal(d.icon, '🌧', 'the rain cloud beside "Regen": the dotted showers cloud looked like snow')
})

test('the showers cloud never stays beside a word', () => {
  const noonShowers = (temp, pct) => day([hour('06', temp, pct, '⛅'), hour('12', temp, pct, '🌦'), hour('18', temp, pct, '⛅')])
  assert.equal(noonShowers(8, 10).icon, '🌧', 'a small chance of rain: still the rain cloud')
  assert.equal(noonShowers(1, 60).icon, '🌧', 'rain and snow mixed: the rain cloud')
  assert.equal(noonShowers(-6, 60).icon, '🌨', 'snow: the snow cloud')
  assert.equal(day([hour('06', 8, null, '⛅'), hour('12', 8, null, '🌦'), hour('18', 8, null, '⛅')]).icon, '🌦', 'no chance given, so no word: noon\'s icon as it is')
})

test('a day that mostly snows shows the snow cloud, whatever noon draws', () => {
  // a mild noon with a rain cloud, the chance falls in the cold morning and evening
  assert.equal(day([hour('06', -4, 90, '🌨'), hour('12', 3, 40, '🌧'), hour('18', -5, 80, '🌨')]).icon, '🌨')
  // a dry noon between two snowy halves
  const d = day([hour('06', -4, 90, '🌨'), hour('12', -3, 10, '⛅'), hour('18', -5, 80, '🌨')])
  assert.deepEqual([d.precip, d.icon], ['snow', '🌨'], 'a meaningful chance: the word\'s icon, not noon\'s sun behind a cloud')
})

test('a rainy day keeps noon\'s own rain cloud, and gets one where noon draws none', () => {
  assert.equal(day([hour('06', 6, 70, '🌧'), hour('12', 7, 60, '🌧'), hour('18', 6, 50, '🌧')]).icon, '🌧', 'the rain cloud at noon stays')
  assert.equal(day([hour('06', 6, 70, '🌧'), hour('12', 7, 60, '🌦'), hour('18', 6, 50, '🌧')]).icon, '🌧', 'showers at noon: the rain cloud, since the showers cloud reads as snow')
  assert.equal(day([hour('06', 6, 70, '🌧'), hour('12', 7, 20, '🌤'), hour('18', 6, 50, '🌧')]).icon, '🌧')
})

test('rain and snow mixed has no picture of its own: either cloud at noon stays, a dry noon gets the rain cloud', () => {
  const mixed = noon => day([hour('06', 1, 80, '🌧'), hour('12', 1, 60, noon), hour('18', 0, 70, '🌧')])
  assert.equal(mixed('🌧').precip, 'mixed')
  assert.equal(mixed('🌧').icon, '🌧')
  assert.equal(mixed('🌨').icon, '🌨')
  assert.equal(mixed('⛅').icon, '🌧')
})

test('no meaningful chance: noon\'s condition stays', () => {
  const at = pct => day([hour('06', -4, pct, '⛅'), hour('12', -3, 5, '☀️'), hour('18', -5, 5, '⛅')])
  assert.equal(at(LIMITS.rainPct - 1).icon, '☀️', 'just under the window\'s limit')
  assert.equal(at(LIMITS.rainPct).icon, '🌨', 'at the limit the window calls it precipitation, and so does the icon')
  assert.equal(at(0).icon, '☀️')
})

test('under the limit a precipitation cloud at noon still takes the word\'s kind', () => {
  // noon draws snow at -3 degrees, the little chance there is falls in a mild evening: "20% rain" beside a snow cloud
  const d = day([hour('06', -4, 5, '⛅'), hour('12', -3, 10, '🌨'), hour('18', 5, 20, '🌦'), hour('21', 6, 20, '🌦')])
  assert.deepEqual([d.rainPct, d.precip], [20, 'rain'])
  assert.equal(d.icon, '🌧')
})

test('a thunderstorm at noon stays a thunderstorm', () => {
  assert.equal(day([hour('06', 8, 80, '🌧'), hour('12', 9, 90, '⛈'), hour('18', 8, 70, '🌧')]).icon, '⛈')
})

test('no chance given at all: noon\'s icon, and no word', () => {
  const d = day([hour('06', -4, null, '⛅'), hour('12', -3, null, '🌨'), hour('18', -5, null, '⛅')])
  assert.equal('precip' in d, false)
  assert.equal(d.icon, '🌨')
})
