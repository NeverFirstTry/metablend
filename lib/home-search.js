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

// the slide down in globals.css (lib/home-search-slide.test.js keeps the two equal); the cursor goes into the field
// after it, so the keyboard does not rise under a panel still moving. Reduced motion: no slide, so at once
export const SEARCH_OPEN_MS = 220
export const searchFocusDelay = reducedMotion => (reducedMotion ? 0 : SEARCH_OPEN_MS)
