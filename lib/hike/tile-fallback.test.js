// The route map falls back to the standard OSM tiles when OpenTopoMap is slow, not only when it fails
// (owner, 2026-12-07: "fall back to OpenStreetMap tiles when OpenTopoMap is slow (timeout), not only on error").
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { watchTopo, TOPO_SLOW_MS } from './tile-fallback.js'

// a stand-in for a Leaflet tile layer: on/off as Leaflet's, fire() plays an event
function fakeLayer() {
  const fns = {}
  return {
    on(type, fn) { (fns[type] ??= new Set()).add(fn); return this },
    off(type, fn) { fns[type]?.delete(fn); return this },
    fire(type) { for (const fn of [...(fns[type] ?? [])]) fn() },
  }
}
const setup = t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const layer = fakeLayer()
  let falls = 0
  const stop = watchTopo(layer, () => falls++)
  return { layer, stop, falls: () => falls }
}

test('no load within 5 s: falls back once', t => {
  const { falls } = setup(t)
  assert.equal(TOPO_SLOW_MS, 5000)
  t.mock.timers.tick(TOPO_SLOW_MS - 1)
  assert.equal(falls(), 0)
  t.mock.timers.tick(1)
  assert.equal(falls(), 1)
  t.mock.timers.tick(60_000)
  assert.equal(falls(), 1)
})

test('loaded before 5 s: no fallback however long it stays; a later tile error still falls back, as before', t => {
  const { layer, falls } = setup(t)
  t.mock.timers.tick(4000)
  layer.fire('load')
  t.mock.timers.tick(60_000)
  assert.equal(falls(), 0)
  layer.fire('tileerror')
  assert.equal(falls(), 1)
})

test('a tile error before 5 s: falls back at once and not again at 5 s', t => {
  const { layer, falls } = setup(t)
  t.mock.timers.tick(1000)
  layer.fire('tileerror')
  assert.equal(falls(), 1)
  layer.fire('tileerror')
  t.mock.timers.tick(TOPO_SLOW_MS)
  assert.equal(falls(), 1)
})

test('cleanup before 5 s (map torn down): nothing fires afterwards', t => {
  const { layer, stop, falls } = setup(t)
  t.mock.timers.tick(1000)
  stop()
  t.mock.timers.tick(TOPO_SLOW_MS)
  layer.fire('tileerror')
  assert.equal(falls(), 0)
})

test('RouteMap watches the OpenTopoMap layer with the helper', () => {
  // source-match-ok: RouteMap builds a Leaflet map in the browser, which no render here can run; the helper it calls is tested above
  const src =readFileSync(new URL('../../app/components/hike/RouteMap.jsx', import.meta.url), 'utf8')
  assert.match(src, /watchTopo\(topo,/)
})
