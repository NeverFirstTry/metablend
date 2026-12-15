// The rain radar's legend and time (UX review D2). The tiles use RainViewer's colour scheme 2, Universal Blue
// (rainviewer.com/files/rainviewer_api_colors_table.csv, read 2026-11-21): 20 dBZ #00a3e0, 30 dBZ #005588,
// 40 dBZ #ffaa00. Light rain below 30 dBZ, moderate 30 to 40, heavy above: the usual bands.
import { t } from './i18n.js'
import { fill } from './outlook/text.js'

export const radarLegend = lang => [
  { label: t(lang, 'radarLight'), color: '#00a3e0' },
  { label: t(lang, 'radarModerate'), color: '#005588' },
  { label: t(lang, 'radarHeavy'), color: '#ffaa00' },
]

// the picture's time on the reader's clock (`time`: RainViewer's frame, seconds); timeZone only for tests
export function radarTime(lang, time, timeZone = undefined) {
  if (time == null) return null
  const hm = new Date(time * 1000).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone })
  return fill(t(lang, 'radarAt'), { time: hm })
}

// The radar's off switch (owner, 2026-12-12). RainViewer's page says its free API "is available for personal and
// educational use only", and whether MetaBlend may use it is a question the owner put to RainViewer. To take the radar
// off: set NEXT_PUBLIC_RADAR=off in Vercel (Production) and redeploy; the value is built into the pages, so a
// change needs the redeploy. The Today tab then has no radar fold, and nothing is asked from RainViewer, which the
// browser asks only from that fold's map. Unset, or any other value: on.
export const radarOn = (value = process.env.NEXT_PUBLIC_RADAR) => value !== 'off'
