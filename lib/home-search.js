// The start page's search block (UX review S6; Review, 2026-11-22). In the app a returning user's search folds away
// behind the place's name, which then opens it. Everywhere else the search is always in view, so the name stays
// plain text and nothing announces "collapsed" over a search that is on screen.

// read from <html>'s marks after mount: the boot script sets data-app and, for a place to start at, data-returning
export const searchFolds = dataset => dataset?.app === '1' && dataset?.returning !== undefined

// open after a tap on the name, with an error to read, or in compare (which needs the field)
export const searchBlockOpen = ({ tapped, error, compare }) => !!(tapped || error || compare)

// where it folds, the block floats over the page: it slides down from the top of the screen and back up, and nothing
// behind it moves (owner, 2026-12-11). With an error or in compare it stays in the page, where the message and the
// second field follow it
export const searchFloats = ({ folds, error, compare }) => !!folds && !error && !compare

// the slide, timed like the iOS keyboard it rises with: down 300 ms, up 220 ms, the dimming on the same curve
// (owner, 2026-12-11)
export const SHEET_OPEN_MS = 300
export const SHEET_CLOSE_MS = 220
export const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'

// The slide runs in script (Web Animations), not as a CSS transition. On the owner's iPhone (2026-12-11) the keyboard
// that the tap's focus raises held back the next frames; a transition is timed from the tap and was nearly over by the
// first frame drawn, and in WebKit so is an animation started in the tap. So the sheet and the dimming wait at their
// starting place and move from the second frame after the tap: however late that frame comes, the whole slide is
// drawn. A slide still under way turns back from where it stands. Returns the animations, or `running` when a close
// finds nothing open (a place loaded closes the search, open or not).
export function slideSheet({ sheet, scrim, open, wasOpen, running = [], raf = cb => requestAnimationFrame(cb), style = el => getComputedStyle(el) }) {
  const moving = running.some(a => a.playState === 'running' || a.playState === 'paused')
  if (!open && !wasOpen && !moving) return running
  const from = moving ? [style(sheet).transform, +style(scrim).opacity] : open ? ['translateY(-100%)', 0] : ['none', 1]
  running.forEach(a => a.cancel())
  const timing = { duration: open ? SHEET_OPEN_MS : SHEET_CLOSE_MS, easing: SHEET_EASE }
  const shown = { visibility: ['visible', 'visible'] } // the style sheet hides the closed sheet once it is up
  const slide = [
    sheet.animate({ transform: [from[0], open ? 'none' : 'translateY(-100%)'], ...shown }, timing),
    scrim.animate({ opacity: [from[1], open ? 1 : 0], ...shown }, timing),
  ]
  slide.forEach(a => a.pause())
  raf(() => raf(() => slide.forEach(a => { if (a.playState === 'paused') a.play() })))
  return slide
}
