// "Wetter" (owner, 2026-11-28, his sketch): a wide, flat cloud, 64 by 32, on a straight base with a rounded right
// end; the left end one puff whose bottom touches the base line (no step); the base one path ending in its own
// arc (no seam where shapes would meet at a point); the sun a third of the tile, rising behind the top right. All
// 10 % up around the motif's centre: still 13.75 units from every edge, inside Android's round mask too.
// A module of its own, without brand.mjs (whose letters need opentype.js, installed by hand for the icon scripts
// only), so lib/weather-icon.test.js runs on a plain npm install. icons.mjs puts it in the picker's list.
export const SLATE = '#0f151b', INK = '#f6f8fc', GOLD = '#ffd98a'

const flatUp = s => `<g transform="translate(49.5 49.75) scale(1.1) translate(-49.5 -49.75)">${s}</g>`
const flatSun = fill => flatUp(`<circle cx="64" cy="42" r="16.5" fill="${fill}"/>`)
const flatCloud = fill => flatUp(`<g fill="${fill}"><circle cx="27" cy="64" r="10"/><path d="M27 74H75a7 7 0 0 0 0-14H27z"/><circle cx="46" cy="56" r="14"/><circle cx="63" cy="59" r="11"/></g>`)

export const WEATHER = { id: 'weather', bg: SLATE,
  icon: [flatSun(GOLD), flatCloud(INK)],
  dark: [flatSun(GOLD), flatCloud('#dfe5ee')],
  tinted: [flatSun('#9a9a9a'), flatCloud('#fff')] }
