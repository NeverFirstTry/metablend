// When the route map gives up on the OpenTopoMap tiles: on the first tile error, or when the tiles in view
// have not all loaded within TOPO_SLOW_MS of the layer being added (owner, 2026-12-07). One fallback only.

// long enough for a slow phone connection to load the topographic tiles, short enough not to leave a grey box
export const TOPO_SLOW_MS = 5000

// layer: a Leaflet tile layer ('load' fires once all tiles in view are in); returns the cleanup for the map's teardown
export function watchTopo(layer, onFall) {
  let timer
  const stop = () => {
    clearTimeout(timer)
    layer.off('load', loaded).off('tileerror', fall)
  }
  const fall = () => { stop(); onFall() }
  // loaded once: later pans and zooms are not timed, a tile error still falls back as before
  const loaded = () => { clearTimeout(timer); layer.off('load', loaded) }
  layer.on('load', loaded).on('tileerror', fall)
  timer = setTimeout(fall, TOPO_SLOW_MS)
  return stop
}
