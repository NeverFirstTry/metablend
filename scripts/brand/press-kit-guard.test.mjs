// The press kit's morning guard refuses a shot by what is on screen (owner, 2026-12-02). The kit of 1 December was
// taken at about 20:00 and passed the old check: the summit page said "No daylight left today" and the route's day
// picker stood on Tomorrow. These cases are those screens, word for word, plus the morning they should have been.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eveningReasons, notReady, routeScroll } from './press-kit-guard.mjs'

// the kit of 6 December, 08:13: on the 932 px screen AV Weg 13's start line ended under the tab bar (Save route
// button and map above it); numbers in CSS pixels as measured on that screen
test('the route shot scrolls just far enough that its start line clears the tab bar, never past the route name', () => {
  assert.equal(routeScroll({ answerBottom: 918, barTop: 873, titleTop: 80 }), 61)
  assert.equal(routeScroll({ answerBottom: 700, barTop: 873, titleTop: 80 }), 0)
  assert.equal(routeScroll({ answerBottom: 1100, barTop: 873, titleTop: 80 }), 64)
})

// the Mac runs of 3 and 4 December stopped with "3-route: ... did not show in the app view" and nothing more
test('a shot that never turned ready names the parts still missing, with what the page said about them', () => {
  const msg = notReady({ name: '3-route', url: '/hike?peak=schafberg&route=osm-275437', view: 'app', seconds: 60,
    parts: { 'the app view': true, 'a loaded map tile': false, 'the start line': true }, detail: 'map tiles: 6 asked, 0 loaded (a.tile.opentopomap.org)' })
  assert.equal(msg, '3-route: /hike?peak=schafberg&route=osm-275437 did not show in the app view within 60 s; still missing: a loaded map tile (map tiles: 6 asked, 0 loaded (a.tile.opentopomap.org))')
  assert.match(notReady({ name: '2-summit', url: '/mountains/schafberg', view: 'website', seconds: 30, parts: { 'the website view': false, 'the Live button': false } }),
    /within 30 s; still missing: the website view, the Live button$/)
})

const EVENING = new Date('2026-12-01T19:00:00Z') // 20:00 in Vienna
const MORNING = new Date('2026-12-03T07:17:00Z') // 08:17 in Vienna

test('the summit page of 1 December at 20:00 is refused: no daylight left today', () => {
  const text = 'Schafberg weather\nLive with all models\nAs of Dec 1, 19:56\nSummit window\nNo daylight left today\nSummit window tomorrow 08:00-13:15: too late to get down in daylight from 13:15'
  assert.deepEqual(eveningReasons({ text }, EVENING), ['the summit has no daylight left today'])
})

test('the route on its Tomorrow button is refused', () => {
  const text = 'Purtschellersteig\nStart between 07:45 and 13:00'
  assert.deepEqual(eveningReasons({ text, dayIndex: 1 }, EVENING), ['the route shows a day after today'])
})

test('a Tomorrow or Week tab is refused; Today is not', () => {
  assert.deepEqual(eveningReasons({ tabs: ['Tomorrow'] }, MORNING), ['the Tomorrow tab is selected'])
  assert.deepEqual(eveningReasons({ tabs: ['Week'] }, MORNING), ['the Week tab is selected'])
  assert.deepEqual(eveningReasons({ tabs: ['Today'] }, MORNING), [])
})

test('data as of another day is refused, also live data; today\'s is not', () => {
  assert.deepEqual(eveningReasons({ text: 'As of Dec 2, 20:10\nSummit window today 08:30-13:00' }, MORNING), ['the data is as of Dec 2, 20:10, not today'])
  assert.deepEqual(eveningReasons({ text: 'Live, as of Dec 2, 23:40' }, MORNING), ['the data is as of Dec 2, 23:40, not today'])
  assert.deepEqual(eveningReasons({ text: 'As of Dec 3, 07:41\nSummit window today 08:30-13:00' }, MORNING), [])
})

test('"No favourable" still refuses, as before', () => {
  assert.deepEqual(eveningReasons({ text: 'No favourable start today' }, MORNING), ['it says "No favourable"'])
})

test('a morning screen passes: summit with a window today, route on its first day, forecast on Today', () => {
  assert.deepEqual(eveningReasons({ text: 'As of Dec 3, 06:12\nSummit window today 08:30-13:00', dayIndex: 0, tabs: ['Today'] }, MORNING), [])
  assert.deepEqual(eveningReasons({ text: 'Vienna, Austria\n-3°\nClear', dayIndex: -1, tabs: ['Today'] }, MORNING), [])
})
