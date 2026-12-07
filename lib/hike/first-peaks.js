// The Hiking tab for a first-time user (UX review H1, owner 2026-11-21): three peaks a first-time user in the
// Alps recognises, each with the window of its summit forecast (the address the summit pages read, models=core),
// read in the browser only while the phone has no saved or recent peak (Fable's review: not on the server for every
// visit). It reads only the copy the summit pages keep (stored=only, lib/hike/summit-props.js keptOnlyPath): never
// Open-Meteo, and a peak without a kept copy is left out (owner, 2026-11-22, after the Review found that the plain
// address made a cold CDN copy again, 5.1 weighted Open-Meteo calls a peak). Featured peaks only: only
// they have a summit page and with it a stored forecast. Hochstein near Lienz has none; the Drei Zinnen are the
// best-known summit within an hour of Lienz after the Großglockner.
import { seenOf } from '../peak-shelf.js'
import { storedPath } from './summit-props.js'
import { hikeApiPath } from './params.js'

export const FIRST_PEAKS = ['grossglockner', 'zugspitze', 'tre-cime']

// answers: the kept forecasts in FIRST_PEAKS order (null: none kept, the peak is left out; not there yet: the name
// stands without a window); rows as My peaks shows them
export function firstPeakRows(featured, answers, now = Date.now()) {
  return FIRST_PEAKS.map((id, i) => {
    const p = featured.find(x => x.id === id)
    return p && answers[i] !== null && { id: p.id, name: p.name, lat: p.lat, lon: p.lon, elev: p.elev, country: p.country ?? null, elevApprox: !!p.elevApprox, seen: seenOf(answers[i], now) }
  }).filter(Boolean)
}

// The copy the shelf reads is renewed only when somebody opens the summit page after its six hours: the Drei Zinnen
// page went unopened for half a day and more (2026-12-06: its copy 11.9 hours old), and a copy older than a day is
// left out, so the shelf showed old windows or two peaks. The job (app/api/summit-renew, twice a day) asks each
// page's own address as a visit would: the CDN's copy when it is fresh, else one summit request that keeps a new
// copy. One at a time; a failure is noted and the next peak asked.
export async function renewFirstPeaks(base, featured, get = fetch) {
  const renewed = []
  for (const id of FIRST_PEAKS) {
    const p = featured.find(x => x.id === id && x.kind !== 'hut')
    const r = p ? await get(`${base}${storedPath(hikeApiPath(p))}`).catch(() => null) : null
    renewed.push({ id, status: r?.status ?? 0 })
  }
  return renewed
}
