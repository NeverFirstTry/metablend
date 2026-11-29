'use client'

import { useState } from 'react'
import { ChevronRight } from 'lucide-react'

// answer: the card that carries the screen's answer (a summit window, the week's best day) in gold, the one job gold
// has there (X3, owner 2026-11-20); without an answer the card is neutral; green is for status words only.
// Its text is --on-fill: the gold in dark, a deeper amber in light, where the gold on its own tint read 4.1:1
const TONES = {
  answer: { box: 'bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] border-[color-mix(in_srgb,var(--accent)_40%,transparent)]', color: 'var(--on-fill)' },
  rain: { box: 'bg-blue-500/10 border-blue-500/40', color: 'var(--info)' },
  warn: { box: 'bg-amber-400/10 border-amber-400/40', color: 'var(--warn)' },
  neutral: { box: 'bg-zinc-800/60 border-zinc-700', color: 'inherit' },
}

// An hour range stays on one line: "17:00-" above "19:00" reads as two times (owner, 2026-11-28)
const RANGE = /(\d\d:\d\d-\d\d:\d\d)/
const oneLine = title => title.split(RANGE).map((part, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : part))

// The sentence on show and, while a new one fades in, the one it replaces
export const fadeTo = (state, title) => (title === state.shown ? state : { shown: title, was: state.shown })

// A sentence that changes while its box stays (see `same`) fades across: the old one out, over the new one coming
// in. Under Reduce Motion the one rule in globals.css makes both animations instant, a plain swap
function Title({ title, color }) {
  const [state, setState] = useState({ shown: title, was: null })
  const { shown, was } = fadeTo(state, title)
  if (shown !== state.shown) setState({ shown, was })
  return (
    <span className="relative block text-xl sm:text-2xl font-semibold leading-snug tracking-tight" style={{ color }}>
      {was != null && (
        <span key={was} aria-hidden className="headline-out absolute inset-x-0 top-0" onAnimationEnd={() => setState({ shown, was: null })}>{oneLine(was)}</span>
      )}
      <span key={shown} className={was != null ? 'headline-in block' : undefined}>{oneLine(shown)}</span>
    </span>
  )
}

// The one-sentence answer that opens every tab. With onClick it's a button
// (e.g. "No daylight left today → tomorrow's window" opens Tomorrow).
// same: a name for the answer that outlives its wording. Today's headline gives the sentence it has before the
// present is known, so when the two-hour data arrives and "Regen wahrscheinlich …" becomes "Es regnet …" the box
// stays and the sentence fades across (owner, 2026-11-28). Without it the sentence is the name, as before
export default function Headline({ text, tone = 'neutral', onClick = null, same = null }) {
  if (!text) return null
  const t = TONES[tone] ?? TONES.neutral
  const Box = onClick ? 'button' : 'div'
  return (
    // keyed by the answer: a new answer (another tab, another city) arrives with the entrance again
    <Box key={same ?? text.title} type={onClick ? 'button' : undefined} onClick={onClick ?? undefined}
      className={`home-headline mb-rise-3 block w-full text-left rounded-2xl border px-5 py-4 ${t.box}${onClick ? ' press' : ''}`}>
      <Title title={text.title} color={t.color} />
      {text.sub && (
        <span className="flex items-center gap-1 text-zinc-400 text-sm mt-1.5">
          {text.sub}{onClick && <ChevronRight size={15} className="shrink-0" aria-hidden />}
        </span>
      )}
    </Box>
  )
}
