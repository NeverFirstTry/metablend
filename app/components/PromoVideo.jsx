'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { t } from '@/lib/i18n'
import { isAppView } from '@/lib/app-client'
import { promoFilm } from '@/lib/promo-film'

// The 28-second film in the consensus explainer (owner 2026-11-13), in the app too since 2026-12-01: German for
// German readers, English for everyone else. Phones, tablets and the app at every width get the square film (full
// width on a phone, 24rem and centred in the card from 640 px); the website's desktop band (64rem and up, owner
// 2026-11-14) the 16:9 film across the card (globals.css, .promo-film). Each visitor loads only the file for their
// width: the film is picked when it first comes into view (and again if the window crosses 64rem), the poster by
// <picture>. Muted and looped; with reduced motion it waits on its poster for the play button. The pause button is
// there for everyone: a moving picture that runs longer than five seconds needs one (WCAG 2.2.2).
const WIDE = '(min-width: 64rem)'
export default function PromoVideo({ lang }) {
  const film = (wide, app = false) => promoFilm({ lang, wide, app }) // + .webm, .mp4, -poster.webp
  const ref = useRef(null)
  const inView = useRef(false)
  const choice = useRef(null) // the visitor's play or pause; null: play while in view, unless motion is reduced
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  // set after hydration: the server cannot know it is the app, and a render that differs there breaks hydration
  // (app-parity.test.js). Until then a wide app screen may show the 16:9 poster for a moment, never its film.
  const [app, setApp] = useState(false)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- post-hydration environment sync
    setApp(isAppView())
  }, [])

  function sync() {
    const video = ref.current
    if (!video) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!(inView.current && (choice.current ?? !calm))) return video.pause()
    const src = film(matchMedia(WIDE).matches, isAppView()) + (video.canPlayType('video/webm; codecs="vp9"') ? '.webm' : '.mp4')
    if (!video.src.endsWith(src)) video.src = src // the language comes from the cookie after the first render
    video.play().catch(() => {}) // a browser that refuses to play muted keeps the poster and the play button
  }

  // again when the language changes: sync has to see the current one
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { inView.current = e.isIntersecting; sync() }, { threshold: 0.5 })
    io.observe(ref.current)
    const wide = matchMedia(WIDE)
    wide.addEventListener('change', sync) // a window made wider or narrower than 64rem takes the other film
    return () => { io.disconnect(); wide.removeEventListener('change', sync) }
  }, [lang]) // eslint-disable-line react-hooks/exhaustive-deps -- sync reads refs and lang only

  const toggle = () => { choice.current = !playing; sync() }

  return (
    <div className="promo-film relative mb-4 mx-auto aspect-square w-full sm:max-w-sm overflow-hidden rounded-xl bg-[#0f151b]">
      <picture>
        {!app && <source media={WIDE} srcSet={`${film(true)}-poster.webp`} />}
        <img src={`${film(false)}-poster.webp`} alt="" className="absolute inset-0 w-full h-full object-cover" />
      </picture>
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        aria-label={t(lang, 'promoLabel')}
        onLoadedData={() => setReady(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity ${ready ? '' : 'opacity-0'}`}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={t(lang, playing ? 'promoPause' : 'promoPlay')}
        // one place for both states, clear of the film's numbers; colours fixed, since the film is dark in both themes
        className="press absolute right-3 bottom-3 w-12 h-12 rounded-full flex items-center justify-center"
        // play in light ink on the film, not gold: the page's gold is its answer (X3); pause stays dark glass
        style={playing ? { background: 'rgba(15,21,27,0.7)', color: '#f6f8fc' } : { background: '#f6f8fc', color: '#0f151b' }}
      >
        {playing ? <Pause size={18} aria-hidden /> : <Play size={26} className="translate-x-0.5" aria-hidden />}
      </button>
    </div>
  )
}
