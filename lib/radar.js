// The rain radar's legend and time (UX review D2), and where its picture comes from. The picture's three steps
// are 20 dBZ #00a3e0, 30 dBZ #005588 and 40 dBZ #ffaa00: light rain below 30 dBZ, moderate 30 to 40, heavy above,
// the usual bands. A source that colours its own picture uses these, so the legend stays true.
import { t } from './i18n.js'
import { fill } from './outlook/text.js'

export const radarLegend = lang => [
  { label: t(lang, 'radarLight'), color: '#00a3e0' },
  { label: t(lang, 'radarModerate'), color: '#005588' },
  { label: t(lang, 'radarHeavy'), color: '#ffaa00' },
]

// the picture's time on the reader's clock (`time`: the frame's, in seconds); timeZone only for tests
export function radarTime(lang, time, timeZone = undefined) {
  if (time == null) return null
  const hm = new Date(time * 1000).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone })
  return fill(t(lang, 'radarAt'), { time: hm })
}

// Where the radar's picture comes from: null while there is no source. Then the Today tab has no radar fold and
// the browser is given no host to ask. There is none since 2026-12-28 (owner, 2026-12-22: "Off by default in the
// code, so it does not depend on the Vercel variable"): the provider of the layer until then answered that its
// interface may not be used for MetaBlend and asked for its data to be gone after 31 December 2026
// (docs/launch-checklist.md has the passages). The variable NEXT_PUBLIC_RADAR of the earlier switch is read no
// more. A source is { credit: [words, link], latest: async () => ({ time, tiles }) }: the newest frame's time in
// seconds and a Leaflet tile address for it. Before one is set here, its hosts go into the policy in
// next.config.mjs and its name into the privacy notice and the list on /terms. app/components/RainRadar.jsx
// draws whatever is set; planned is a layer of our own.
export const RADAR_SOURCE = null
export const radarOn = () => RADAR_SOURCE != null
