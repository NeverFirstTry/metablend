'use client'

import { useEffect, useState } from 'react'
import { CloudRain } from 'lucide-react'
import { t } from '@/lib/i18n'
import { summarize, upcoming, intensity, nowcastKind } from '@/lib/nowcast'
import { nowcastSentence } from '@/lib/nowcast-text'
import { keptAsOf } from '@/lib/kept-text'
import { SectionTitle } from '../ui'

const OPACITY = { light: 0.45, moderate: 0.75, heavy: 1 }

// The two-hour data for a place: /api/nowcast, asked once and again every 5 minutes; nc stays null until it
// answers and when it fails. The Today tab holds it, because the headline above the card reads it too: does the
// present confirm rain (lib/forecast-hints.js rainConfirmed)?
export function useNowcast(lat, lon) {
  const [state, setState] = useState({ nc: null, now: 0 })
  useEffect(() => {
    if (lat == null || lon == null) return
    let off = false
    const load = () => fetch(`/api/nowcast?lat=${lat}&lon=${lon}`)
      .then(r => (r.ok ? r.json() : null), () => null)
      .then(nc => { if (!off) setState({ nc, now: Date.now() }) })
    load()
    const id = setInterval(load, 5 * 60e3)
    return () => { off = true; clearInterval(id) }
  }, [lat, lon])
  return state
}

// Rain in the next 2 hours: a card with one sentence and eight quarter-hour
// bars when rain is coming; a slim line when it stays dry. Hidden without data.
// `nc`, `now`: the two-hour data and when it was read (useNowcast above).
// `hours`: the city's forecast hours. The nowcast is an amount and cannot tell snow from rain; the hours its wet
// quarters fall in can (lib/nowcast.js nowcastKind). Without them the sentence says the neutral word.
// `rainHeadline`: the headline above calls rain within these two hours (lib/outlook/headlines.js).
export default function NowcastCard({ lang, hours = null, nc = null, now = 0, rainHeadline = false }) {
  const s = nc ? summarize(nc, now) : null
  if (!s) return null
  const steps = upcoming(nc, now)
  const kind = nowcastKind(nc, now, hours)
  const max = Math.max(1, ...steps.map(x => x.mm ?? 0))
  // the place's last good answer from before an outage says when it was made (lib/last-answer.js)
  const asOf = nc.kept ? keptAsOf(nc.kept, nc.utcOffsetSec, lang) : null
  // dry: a slim line, not a card — the headline above usually says "dry" too
  if (s.kind === 'dry') {
    // Where no short-range model covers the place the line is one coarse model's estimate. Against a headline
    // that calls rain within these two hours (six sources' hourly chance) it gives way (owner, 2026-11-28;
    // Sydney, 29 November 2026: "Trocken in den nächsten 2 Stunden" under "Es regnet")
    if (nc.precision === 'rough' && rainHeadline) return null
    return (
      <p className="flex items-center gap-2 px-1 text-sm text-zinc-400" aria-label={t(lang, 'ncTitle')}>
        <CloudRain size={15} className="shrink-0 text-zinc-500" aria-hidden />
        <span>{nowcastSentence(lang, s, kind)}{nc.precision === 'rough' ? ` · ${t(lang, 'ncRough')}` : ''}{asOf ? ` · ${asOf}` : ''}</span>
      </p>
    )
  }
  return (
    <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3" aria-label={t(lang, 'ncTitle')}>
      <SectionTitle icon={CloudRain}>{t(lang, 'ncTitle')}</SectionTitle>
      <p className="text-base font-semibold">{nowcastSentence(lang, s, kind)}</p>
      <div className="flex items-end gap-1.5 h-12" aria-hidden>
        {steps.map(x => (
          <div key={x.t} className="flex-1 rounded-sm" style={{
            height: `${x.wet ? Math.max(12, ((x.mm ?? 0) / max) * 100) : 6}%`,
            background: x.wet ? 'var(--info)' : 'var(--muted)',
            opacity: x.wet ? OPACITY[intensity(x.mm ?? 0)] * (x.agree < 0.66 ? 0.5 : 1) : 0.25,
          }} />
        ))}
      </div>
      <div className="flex text-[0.6875rem] text-zinc-500 tabular-nums" aria-hidden>
        {steps.map((x, i) => <span key={x.t} className="flex-1">{i % 2 === 0 ? x.t.slice(11, 16) : ''}</span>)}
      </div>
      {nc.precision === 'rough'
        ? <p className="text-xs text-zinc-500">{t(lang, 'ncRough')}</p>
        : steps.some(x => x.wet && x.agree < 0.66) && <p className="text-xs text-zinc-500">{t(lang, 'ncAgreeHint')}</p>}
      {asOf && <p className="text-xs text-zinc-500">{asOf}</p>}
    </section>
  )
}
