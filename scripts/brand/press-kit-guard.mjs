// Morning guard for the press kit's app shots: refuses a screen by what it shows, not by the clock (owner,
// 2026-12-02). The kit of 1 December ran at about 20:00 and passed the old check, which knew one sentence
// ("No favourable") and the selected tab; the summit said "No daylight left today" and the route's day picker
// stood on Tomorrow. Returns the reasons a screen is not a morning screen; an empty list means it may be shot.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// today's month and day in Vienna, in the words the summit page's "As of" line uses (English pack)
export function viennaDay(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vienna', month: 'numeric', day: 'numeric' })
    .formatToParts(now).map(x => [x.type, x.value]))
  return { m: MONTHS[+p.month - 1], d: +p.day }
}

// text: the page's visible text; dayIndex: the selected button of the route's seven-day picker (-1: none on screen);
// tabs: the labels of the selected [role=tab] elements
export function eveningReasons({ text = '', dayIndex = -1, tabs = [] }, now = new Date()) {
  const out = []
  if (/No daylight left/.test(text)) out.push('the summit has no daylight left today')
  if (/No favourable/.test(text)) out.push('it says "No favourable"')
  for (const t of tabs) if (/^(Tomorrow|Week)$/.test(t.trim())) out.push(`the ${t.trim()} tab is selected`)
  if (dayIndex > 0) out.push('the route shows a day after today')
  const asOf = text.match(/[Aa]s of ([A-Z][a-z]{2}) (\d{1,2}), (\d{2}):(\d{2})/)
  if (asOf) {
    const today = viennaDay(now)
    if (asOf[1] !== today.m || +asOf[2] !== today.d) out.push(`the data is as of ${asOf[1]} ${asOf[2]}, ${asOf[3]}:${asOf[4]}, not today`)
  }
  return out
}

// How far to scroll the route shot down (CSS px) so its answer, the start line, ends 16 px above the app's tab
// bar; never so far that the route's name (its title's top) comes closer than 16 px to the top of the screen.
export function routeScroll({ answerBottom, barTop, titleTop }) {
  return Math.max(0, Math.min(answerBottom + 16 - barTop, titleTop - 16))
}

// The wait's report when a shot never turned ready: which named parts of its ready check were still false, and
// what the page said about them (owner, 2026-12-04, after two Mac runs stopped with "did not show" and no more).
export function notReady({ name, url, view, seconds, parts, detail }) {
  const missing = Object.entries(parts).filter(([, ok]) => !ok).map(([k]) => k)
  return `${name}: ${url} did not show in the ${view} view within ${seconds} s; still missing: ${missing.join(', ')}${detail ? ` (${detail})` : ''}`
}
