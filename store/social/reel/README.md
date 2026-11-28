# Reel "MetaBlend has a new look"

Two films for Instagram Reels and TikTok, English and German, each also as a Reduce Motion version (owner's brief of 21 November 2026, restructured on 22 November, final run of 23 November; on 28 November a line of text for each stage change, a new end card line and the Now stage retaken after the snow fixes). Rene checks them on `check.html` and posts them. Nothing here goes to the website.

| File | What it is |
| --- | --- |
| `metablend-new-look-en.mp4`, `metablend-new-look-de.mp4` | The films: 1080 x 1920, 60 fps, 25.6 s, H.264 tagged bt709, no sound |
| `metablend-new-look-en-reduced-motion.mp4`, `…-de-reduced-motion.mp4` | The same films with every change one plain fade and no camera moves |
| `metablend-new-look-en-cover.png`, `metablend-new-look-de-cover.png` | The covers: the frame at one second, the title alone |
| `contact-sheet-en.png`, `contact-sheet-de.png` | Twenty frames of each film, taken from the rendered file |
| `shots/<stage>-<screen>-<lang>.png` | The stage screenshots, 1170 x 2532 (390 x 844 at 3x), for the carousel too |
| `shots/film/` | The film's pictures (320 px taller), the Before page on Slate, and `regions.json`, where each picture's parts are |
| `check.html` | The films, contact sheets, covers and screenshots on one page |

## The film

| From | What happens |
| --- | --- |
| 0 s | The title alone on Slate |
| 2.05 s | The phone rises in, showing Before |
| 4.7 s | Before to Slate: only the background dissolves, everything else stands still. Its line, until 8.5 s: "A calmer background. The weather comes first." / "Ruhiger Hintergrund. Das Wetter steht im Mittelpunkt." |
| 8.7 s | Slate to Now. Its line, until 11.9 s: "Fewer buttons, more forecast." / "Weniger Knöpfe, mehr Vorhersage." A thin neutral outline marks the search row |
| 9.3 s | A Magic Move, one thing after another, 0.2 s apart, 1.2 s in all, the screen never empty: the tagline and the search row slide up and go (with the outline); the place line moves up, its refresh and share buttons change into the new ones, the code button goes, the chevron comes; the temperature moves up and turns gold, the tabs restyle, the Current details card grows in; the headline card loses its green and its gold edge. From 10.1 to 11.4 s the outline marks the new place line |
| 12.1 s | Close-up on the place line, 2.5 s: "Tap the place to change it" / "Zum Wechseln auf den Ort tippen". At 13.3 s a soft neutral disc taps the name, at 13.7 s the search block folds open above it as it does in the app (the search field, Location, Compare, Save), a second tap at 14.6 s, and from 15.0 s it folds away |
| 16.55 s | Push to the summit page, Week tab, Now only |
| 18.65 s | Close-up on the best day, 2.5 s: "Best day at a glance" / "Bester Tag auf einen Blick" |
| 23.05 s | The end card, its words held 2 s: "Coming soon to iOS and Android" / "Bald für iOS und Android" |

One line of text at a time. A stage's line stands whole for its reading time (1 s and 0.3 s a word, at most 3 s) and is gone 0.2 s before the next thing starts; that made the film 1.6 s longer on 28 November (Slate held 1.1 s longer, Now 0.5 s). The first line is set on two lines at the size of the others: on one it would be about 1,250 px wide, and the frame has 800 px for text.

The close-ups are 780 px wide, centred on x 540, and end before the strip Reels and TikTok cover from x 940. The first close-up was the row of labelled buttons until 22 November; production's forecast no longer has it (the place's name opens Change place), and the owner chose the place line on 23 November.

## The three stages

| Stage | Source | What it shows |
| --- | --- | --- |
| `1-before` | `48603a1` (7 November), local build | The last commit whose page wore the weather sky, its sunrise switched on (`SKY=dawn`: the sky followed the hour) |
| `2-slate` | `37fb3d5` (7 November), local build | The switch to solid Slate `#0f151b`, nothing else changed |
| `3-now` | production, main `816fea03` (28 November, with the snow fixes) | The forecast with the place line, the summit page's Week tab with the best day, the first start |

Screens: the forecast for Vienna (in English the landing page's own example address, in German "Wien"), Schneeberg (Klosterwappen) on its Tomorrow and Week tabs, and for `3-now` the first start. App view, dark, a drawn status bar that reads 18:41. The older pages had no best day line on the Week tab.

The forecast shows the same weather in all three stages: production's answers were recorded on 23 November 2026 at 00:38 (Vienna time), and the two local builds were given them and asked nothing (`REPLAY`, below); the browser's clock stood still at the recording.

The Now stage was retaken on 28 November, after the snow fixes went live (the summit's Week rows had read "Regen ab 08:00" at -12 degrees). Its forecast and first start are that day's production pages given the recording of 23 November, so nothing was asked and the forecast still matches Before and Slate; only the label under the hours changed (Niederschlagswahrscheinlichkeit). Its summit pages need the server's new field, which an older recording does not have, so their answers were recorded anew at 14:12: none of the four addresses was in the CDN (the last deploy was 21 hours old), and production asked Open-Meteo once. That week is dry on the Schneeberg, so no Week row names what falls, neither rain nor snow. The summit pictures of Before and Slate still show the weather of 23 November; they are not in the film. Production's CDN had none of the Vienna answers after the deploy at 00:04, so the recording made production ask its sources once: 22 requests to Open-Meteo and 3 each to met.no, OpenWeatherMap, WeatherAPI and Visual Crossing in those minutes (Vercel's metrics, other visitors included).

## Taking the pictures again

`3-now` from production, recording its answers (the file must not exist yet), then the older stages one local build at a time, in a worktree of their own:

```
REPLAY=<answers.json> node scripts/brand/reel-shots.mjs 3-now - https://metablend.app
git worktree add --detach ../reel-stage 37fb3d5
cp <main checkout>/.env.local ../reel-stage/
cd ../reel-stage && npm ci && npx next build
SELF_BASE=http://localhost:3261 npx next start -p 3261
```

Then, from this checkout, with the server of that stage running:

```
REPLAY=<answers.json> ONLY=forecast,peak node scripts/brand/reel-shots.mjs 2-slate ../reel-stage
REPLAY=<answers.json> ONLY=forecast,peak SKY=dawn node scripts/brand/reel-shots.mjs 1-before ../reel-stage
```

- `ONLY=place` (stage 3) pictures the forecast after a tap on the place line, `3-now-place-open-<lang>.png`: production has no sheet for changing the place, the name is a button that folds the search block open in the page. The film folds the forecast's picture into this one and back. Taken on 28 November with the recording of 23 November, nothing asked.
- The recordings made so far are kept in `recordings/`: `answers-2026-11-23.json` (Vienna, the Schneeberg and their warnings, 23 November 00:38) and `answers-peak-2026-11-28.json` (the Schneeberg, 28 November 14:12).
- `3-now` alone, after a deploy: `ONLY=forecast,first` with the existing recording asks nothing and keeps the forecast's weather; `ONLY=peak` with a new file records the summit's answers (one summit forecast when the CDN has none). `OUT=<folder>` writes somewhere else first, to look before anything is replaced.
- With an existing `REPLAY` file a stage asks nothing: an address the recording lacks fails in the page and is named at the end. Production is allowed for `3-now` only, and only with `REPLAY`.
- Stop the server before the next stage, check out the next commit, run `npm ci` when the lockfile differs, delete `.next` and build again. The script refuses a server that answers from another build than the folder's.
- The builds of `48603a1` and `37fb3d5` end with exit 1 and a notice about their Next.js version. The build itself is complete.

## Rendering the films

The films are made with Remotion in the separate project `my-video` (`src/NewLook.tsx`, texts in `src/newLookProps.ts`):

```
node scripts/render-new-look.mjs <path to this folder>              # films, covers, Reduce Motion films
node scripts/check-new-look-zoom.mjs <path to this folder> --film   # the close-ups measured in the films
```

The render script checks the texts first (no dashes, none of the words the copy rules forbid) and reads the pictures from `shots/`. The check fails when a close-up's centre is more than 2 px off, reaches x 940, or the phone's sides differ by more than 3 px.
