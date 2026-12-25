# Changelog

All notable changes to MetaBlend. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/). Dates are UTC.

## 2026-12-28

### Update: the rain radar is paused
The rain radar map is gone from the Today tab for now. The source of its pictures no longer allows them in MetaBlend, so we had to take the map out. We are looking into a radar of our own. The rain outlook for the next two hours and the hourly chance of rain stay as they are.

### Update: avalanche levels for Hochschwab, Ötscher and their neighbours
The warning services now split some avalanche regions into smaller ones: nine in Styria and Lower Austria and one in the Polish Tatras. There MetaBlend showed no avalanche level. It now shows the highest level of the smaller regions, on the summit's page and in the alerts for planned hikes.

### Internal: the rain radar is off in the code and out of the texts
- No source for the radar's picture is set (`RADAR_SOURCE` in `lib/radar.js`), so the Today tab has no radar fold and the browser is given no host to ask. The variable `NEXT_PUBLIC_RADAR` of the switch of 12 December is read no more. The map card, its legend, the picture's time and their texts stay for the next source.
- Gone with it: the credit in the footer and on the More screen, the radar in the city pages' link, the line in the list on /terms, "rain radar" in the manifest, the search keywords and the feature list for search engines, and the provider's three hosts in the Content Security Policy.
- The privacy notice names neither the radar nor its provider, in all 13 languages, the German first: the map tiles are for the heatmap and the route maps, the provider's item is gone, and the sentence on the legal basis names OpenStreetMap and OpenTopoMap.
- The sitemap gives /privacy and /terms the day of this change. Google Play's descriptions lose the rain radar; the App Store's description and keywords keep it until the next version of the app, because they cannot change without one.
- `docs/launch-checklist.md` records the provider's answer in its two passages.
- Tests: `lib/radar-switch.test.js` (no source and no fold whatever the old variable says, no text that promises a radar, and a ban on the former provider's name and hosts over the tracked files), `lib/legal-pages.test.js` (the notice and the list on /terms in every language).

## 2026-12-22

### Internal: the privacy notice says where the Discord server's transcripts and log are kept
- In the notice's section on our Discord server, the transcript of a support ticket and the bot's log are now said to be kept "in a channel on Discord's servers that only we see" (before: "in a channel that only we see"), in all 13 languages. Both are messages in channels of the server, so Discord stores them; the sentence before says the bot runs on our own computer, which could be read as if they stayed there.
- `docs/discord-server.md` records the source of the section's sentence on transfers to the USA: Discord's own privacy policy, its section, its version and the day it was read. The sentence itself is unchanged. The same page notes that the bot's 07:00 morning report names no member.
- The sitemap gives /privacy the day of this change.

## 2026-12-21

### Update: a place name goes to the town that is meant
- A place asked by its name alone (the home-screen widgets, the alerts, a shared link, the compare view) went to the most populous town anywhere that carries the name in some language. "Baden" was South San Francisco, which was once called Baden; "Freistadt" was a town in Romania; "Valencia" was the one in Venezuela.
- Now four things each count like ten times the people: the name is the town's own name and not one of its other names, the town lies in the area our own weather server covers (Europe and around the Mediterranean), the town lies in a country where the language of the request is spoken, and the town is a national capital. Baden is Baden near Vienna again, Freistadt is in Upper Austria, Valencia is in Spain, and Tripoli stays the capital of Libya.
- Unchanged: a place picked from the suggestions or found by "My location" (those carry a position), and the big cities of the world, which keep their name against a small namesake in Europe (Lagos, Boston, Perth).
- Not solved by a name alone: two towns of one name in one language area, like Neunkirchen in Austria and in Germany. Without a position the bigger one is shown, as before.

### Update: official warnings were late on 18 December
On 18 December the official warnings were not refreshed from 11:16 to 14:43 CET. This is fixed, and the warnings are up to date again.

### Update: the privacy notice no longer describes the tester sign-up
- The sign-up for Android testers ended with the launch and its list is deleted. The privacy notice drops its section on the sign-up and the bracket in its opening paragraph that named it, in all 13 languages.
- The notice's first sentence no longer calls MetaBlend an app "in development": version 1.0 is in both stores. Nothing else in the notice changes.

### Internal: official warnings keep refreshing when a country's feed grows very long
- The cause on 18 December 2026 (10:16 to 13:43 UTC): the database's quarter-hourly download was cancelled at its two-minute limit, because trimming the Dutch feed, which had grown to 16,075 entries with five in force, took over 100 seconds alone. The cancel also ended the command before its call to the site, so the site did not download the feeds itself either.
- The trim gathers the entries in an array now. Twice the entries take about twice the time; before, four times (16,000 entries in the test database: 2 seconds, before 69).
- A second job asks the site three minutes after each quarter hour whenever a feed is waiting or late, whatever became of the database's run. It runs on production since 18 December, 13:48 UTC.

### Internal: the store privacy answers no longer name the e-mail address
- `store/compliance.md`: neither store form ticks the e-mail address any more (App Store: no data linked to the user; Google Play: five data types in place of six). It was named for the tester sign-up alone. Nothing on the site or in the app takes an e-mail address; the mail links open the visitor's own mail app.
- The iPhone app's privacy manifest drops its e-mail entry. The file is part of the app, so this reaches the App Store with the next iPhone build.

## 2026-12-17

### Release: MetaBlend 1.0 is in the App Store and on Google Play
MetaBlend is out for iPhone and Android: one forecast blended from up to 20 weather sources at once, plus summit forecasts, hiking routes and the best time to reach the summit.

- **The forecast:** today, tomorrow and the week, hour by hour, and how strongly the sources agree.
- **Mountains:** summit forecasts worldwide, the favourable window to be on the summit, 195 featured peaks, marked routes and GPX import.
- **Alerts and widgets:** alerts for rain or snow, storms, severe weather and heat, a morning briefing and hike alerts; home-screen widgets for your city and your next hike.
- No account, no ads, free. In 13 languages.

App Store: https://apps.apple.com/app/metablend/id6818788729
Google Play: https://play.google.com/store/apps/details?id=app.metablend

Mountain weather changes fast and forecasts can be wrong. For mountain tours, always check the official mountain weather forecast and the avalanche bulletin, and turn back when in doubt.

### Internal: the tester sign-up is closed
- The sign-up form for Android testers on /testers is gone, with its two addresses on the site, its texts in 13 languages and the owner's script.
- The tester programme's page is gone too, since the Google Group of the closed test is deleted: /testers leads to the home page for good (a 308 redirect; with a language in front, as in /de/testers, to that language's home page). Its texts in 13 languages are removed, and so are its links in the menu, at the foot of the home page and on the hiking page, and its line in the sitemap.
- The nightly job deletes the list of testers from the first night with the store badges on, and asks only a status back, so no address reaches the job or its log.
- The privacy notice, the store privacy answers and the iPhone privacy manifest are unchanged: they still describe the sign-up, and their wording follows on its own.

### Internal: the store badges stand under the search field on the home page
- The home page shows its two store badges in the hero, directly under the search field, in place of the spot above the footer: 48 px high on a phone, 56 px on a wider screen. Still one pair on the page; no new text. The footer keeps its text links to the stores.
## 2026-12-14

### Update: the privacy notice on routes and on data security
- The privacy notice now says what happens to a route when you open it: its points go to our server, which works out the weather along the route and the walking times and does not store the route. Routes are stored only on your phone.
- It also says how your data is secured: encrypted connections, a database closed to the internet, and the notification key stored only as a hash.
- Twenty smaller corrections make the notice say exactly what the app does, for example that your device keeps one forecast copy per place, how long cookies stay, and that a notification carries the link it opens.
- The terms of use now name the operator.

### Update: the privacy notice covers our Discord server
- The privacy notice has a new section on the MetaBlend Discord server: who is responsible for Discord itself, what our bot does with support tickets, reports and the weather commands, who can see what, and when it is deleted.

### Update: Visual Crossing in the list of sources
- The list of sources no longer shows Visual Crossing's own reading. It still counts in the forecast with its share, which the list shows as before.

### Changed: the update above in detail
- **Why.** Visual Crossing's terms (updated November 2026, clause 11) let raw data be shown to the public only where it is not "available through bulk export, API access, structured download, automated retrieval". The forecast answer the pages are drawn from is public JSON and held one Visual Crossing temperature per place since 21 November.
- **What changes.** The answer names Visual Crossing with its timing and no value (`lib/sources.js`), as it did from 7 to 21 November; the copy kept for an outage, the start page's example and the browser's offline copy are made from that answer. The Sources panel shows the note "Value not shown (licence)" in place of the reading and the difference, in all 13 languages, and keeps the source's share; the dots and the sentence on agreement count it and take their range from the readings shown. The credit line under the list stays. Nothing changes in the blend: every value of Visual Crossing's still counts on the server.
- The golden recording's expected answer differs in exactly one place: Visual Crossing's entry loses `temp` (3.8) and gains `valuesHidden`. The two recorded answers of the phone layout check were brought to the same shape.
- The recorded raw Visual Crossing answer among the test recordings is replaced in the entry on the test recordings below.

### Changed: the Discord section of the privacy notice in detail
- New section "Unser Discord-Server" in the privacy notice, after the Android tester sign-up, German original and twelve translations: Discord Netherlands BV as the one responsible for people in the European Economic Area, with a link to Discord's privacy policy; moderators see only the public channels, and tickets, their transcripts, reports and the log are seen only by us; a ticket's transcript and the line beside it (who opened and closed the ticket, when, and the topic) 90 days, the bot's own entry for a ticket 25 hours after closing at the latest, the log and all reports 90 days; `/report` shows us who reported; the weather commands send only the place; legitimate interest as the legal basis.
- **Checked against bot 1.8.0**, which runs on the owner's machine since 12 December 2026: every statement of the section against that version's README and code. The 25 hours follow from the code: a closed ticket's entry is deleted once 24 hours have passed since the ticket was opened, at a check that runs every hour. `docs/discord-server.md` lists every statement with what must hold for it, and says that giving a moderator access to tickets needs a new notice first.

### Changed: the privacy notice no longer says Apple is certified under the EU-US framework
- The official Data Privacy Framework list was looked up on 11 December 2026: Vercel Inc. and Google LLC are on it as active, Apple is not, and Apple's own privacy policy names standard contractual clauses for its transfers. The sentence on push notifications said "Apple und Google sind nach dem EU-US Data Privacy Framework zertifiziert". It now says that the transfer to Google rests on the adequacy decision (Art. 45) and that Apple is not on that list and, by its own statement, relies on standard contractual clauses (Art. 46 Abs. 2 lit. c). German first, twelve translations, each in the citation form its notice already uses. Which basis our own sending of the push token to Apple rests on is a question on the lawyer's list.

### Changed: the test recordings no longer hold the raw answers of WeatherAPI and Visual Crossing
- The golden recording of a Lienz forecast held one raw WeatherAPI answer and one raw Visual Crossing answer, in a public repository. Both files now hold made-up answers in the same shape, marked as such in the file. Every value is invented, the few the forecast reads included: WeatherAPI 1 °C, feels like -2 °C, wind 9 km/h, "Cloudy"; Visual Crossing 2 °C, feels like 0 °C, rain chance 10 %, wind 5 km/h, "Partially cloudy".
- Against the recording, the expected forecast differs in the two sources' own entries and stored rows and in three numbers of the blend that follow from them: feels like 3.8 to 3.6 °C, wind 2 to 3 km/h, confidence 80 to 82 %. The blend's temperature, rain chance and condition are the same.
- Not changed: the recorded answers of Open-Meteo, MET Norway, GeoSphere Austria and OpenWeather in the same folder, and the recording script, whose next run would write real answers of every provider again. The repository's history keeps the old files.

### Changed: Météo-France is credited with its licence on the terms page
- The list of data sources on /terms has a line of its own for Météo-France, like the ones for ECMWF and ČHMÚ: "ARPEGE and AROME model forecasts. Source: Météo-France, donneespubliques.meteofrance.fr, received through Open-Meteo. Licence: Licence Ouverte / Open Licence 2.0 (Etalab).", followed by the note that the blend changes the data, in each of the 13 languages. Why: the licence allows every reuse on one condition, naming the source and the date of the last update, and says a link to the source meets it; until now the page named Météo-France only inside the Open-Meteo line, without a link. We get these models only through Open-Meteo, never from a Météo-France API. The terms themselves are unchanged, so the terms notice does not show again.

### Changed: WeatherAPI's values are kept for under an hour, everywhere we store them
- WeatherAPI's terms: "You may cache API responses for performance optimisation subject to the following limits: current conditions data - maximum 60 minutes". We ask it for current conditions only. Its values were kept longer in five places; each is closed or shortened here. Nothing a visitor sees in a fresh forecast changes.
- **Forecast rows** (kept for the hourly scoring): the hourly run deleted them at its end, so a row lived up to an hour plus the run's own time, and up to a day when a run was missed. The database now deletes them by itself once they are 50 minutes old, checked every 5 minutes (`supabase/cron.sql`, job `short-lived-forecasts-purge`, plain SQL): none is older than 55 minutes, and with one check missed none is older than an hour. The owner ran the statement on dev and on production on 2026-12-11; production's job ran every five minutes from 16:35 UTC and was checked read-only that evening. The hourly scoring then sees WeatherAPI's rows of the last 50 to 55 minutes instead of 60.
- **The blend kept for an outage** (`last_answers`, a day, sent up to two hours old): kept without WeatherAPI's entry. A kept blend lists one source fewer; the blend's own numbers stay.
- **The start page's example forecast** (the page is rebuilt hourly at most and is older for its first visitor after a quiet night): built without WeatherAPI's entry.
- **The browser's offline copy** of the last forecast (shown when a load fails): written without WeatherAPI's entry.
- **The station log** (`station_errors`, 30 days): WeatherAPI's error is no longer logged, because the error beside the station's reading is its value. Its scoring and its weight are unchanged. Rows written before this deploy keep their entry until they age out.
- Not changed, and why: the CDN copy of a forecast (15 minutes, at most 45 with the stale window); the copy of the answer in Vercel's data cache behind the city pages (15 minutes) and the start page (60 minutes), which no visitor is shown as such; the recorded test answers in the repo.

### Fixed: the app makes and sends its device key only with notifications on
- The privacy notice names the app's random device key for a phone that turned notifications on. The app made the key at its first start and sent it with the widgets' request at every start, also from phones that never turned notifications on; the server answered "unknown" and stored nothing. Where the system grants the notification permission without asking (Android 12 and older), planning a hike sent the plan with the key as well, to the same answer.
- Now a phone that has not turned notifications on in the app asks the notification addresses nothing and has no key: `lib/push-client.js` gives that answer itself. Turning notifications on makes the key, the off switch removes it, and a key left from before goes at the next start. Widgets, the plan screen and the Mountains tab work as before: they already read that answer as "notifications never turned on".
- Web code only, so every app build gets it without an update. Tests: `lib/push-key-only-when-on.test.js` (8, among them Android 12 and the widgets of a phone with and without notifications).

### Changed: routes in the privacy notice, and nothing kept of a saved route
- The notice said "Routen bleiben auf Ihrem Telefon" and gave Open-Meteo "die Koordinaten des Ortes". Opening a route sends its points (in the app also those of a saved or imported route) with the day, the pace and a chosen start time to our server, which asks Open-Meteo for 6 to 10 points along the way and for the heights of points that have none. Three places of the notice say so now, German first and the twelve translations: the Open-Meteo item, the item on our own server, and "Gespeichert werden Routen nur auf Ihrem Telefon" in the notifications section.
- `/api/route-heights`, which fills in the missing heights of a saved route, kept a row per route for good (a fingerprint of the line and up to 100 heights). It keeps nothing now. `supabase/route-heights.sql` ends with the delete for rows written before (production held none on 12 December 2026); it is run after this deploy.
- Tests: `lib/route-heights-keeps-nothing.test.js` (the address called for real: no read from and no write to the heights table) and the 13 languages pinned in `lib/legal-pages.test.js`.

### Fixed: OpenStreetMap tiles from the address its tile policy names
- The rain radar's base map, the map of reports and the route map's fallback asked OpenStreetMap's tiles through `a.`, `b.` and `c.tile.openstreetmap.org`. The OSM Foundation's tile usage policy says "Use the correct URL: https://tile.openstreetmap.org/{z}/{x}/{y}.png" and that other subdomains "may be slower or withdrawn without notice". All three maps take that one address from `lib/leaflet.js` now. The Content Security Policy already allowed it. OpenTopoMap's address is unchanged.

### Changed: the privacy notice says how data is secured
- Google Play's User Data policy lists "Secure data handling procedures for personal and sensitive user data" among what a privacy policy must include; the notice had no sentence on it. The section "Technische Daten" now ends with three, German first and the twelve translations: the connection between device and server is encrypted (HTTPS), as are the server's connections to the providers named; the database is closed to direct access from the internet, so browser and app reach it only through our server; the device key for notifications is stored only as a hash.
- Each statement was checked before it was written: the live site redirects plain http to https and sends Strict-Transport-Security; no address in the code asks a provider over plain http; all 32 tables of production have row level security on, with no policy and no grant to the public roles (read on 12 December 2026); the key is hashed with SHA-256. `lib/legal-pages.test.js` pins the 13 languages and guards the three facts it can see in the code.

### Changed: the nightly backup exports only the learned tables
- The backup now exports only the learned tables: weights and statistics per weather source and per place. A guard in the workflow (`scripts/backup-guard.mjs`) blocks any other table before the file is stored. Tests: `lib/backup-guard.test.js`.

### Added: a switch that takes the rain radar off
- RainViewer's page says its free API "is available for personal and educational use only"; whether MetaBlend may use it is a question put to RainViewer. One environment variable now takes the radar off the Today tab: `NEXT_PUBLIC_RADAR=off`, then a redeploy. Nothing is asked from RainViewer then. Unset, the radar shows as before, and that is how this deploy goes out. Tests: `lib/radar-switch.test.js`.

### Changed: twenty corrections to the privacy notice, and the terms name the operator
- Twenty places where the notice said something untrue or left something out, found by the legal audit and checked in the code one by one, German first and the twelve translations. On the device: one forecast copy per place (not only the last), the website's offline copy of pages and the widgets' own copies, how long cookies stay (365 days) and that the rest has no time limit, that a remembered rounded position is sent again when its place is opened, how to delete everything inside the app, and that turning notifications on sends a city as home city. What we keep and send: the time of a weather report, the search text in the error log and in the host's log, Plausible without the words "ohne personenbezogene Daten", the tunnel by Cloudflare in front of our own weather server, Visual Crossing as the source of the reference measurements with Meteostat as its stand-in, route maps that fall back to OpenStreetMap tiles and also show on the website, the planner's search, the rounded position at every opening of the mountains section, the link a notification carries to Apple and Google, a copy of the standard contractual clauses on request, the fields of the notification record ("den Standort Ihres Telefons speichern wir nicht" in place of "keinen Standort"), planned hikes deleted three days after their day at the latest, one sentence on the daily job that can lengthen every period by a day, and for the Discord server how long posts stay and its place in the list for the right to object.
- The terms of use name the operator before the first section, in all 13 languages: "Betreiber von MetaBlend („wir“, „der Betreiber“) ist …" with the name and address of the Impressum, taken from the Impressum's own constant. The version of the terms is unchanged: the line says who the other party is and changes no right or duty, so the notice about the terms does not come again.
- `lib/legal-pages.test.js` pins the twenty corrections word for word in every language and the operator line.

### Fixed: every request to NOAA's aviation weather service names us
- Four of the five places that ask aviationweather.gov sent our User-Agent; the hourly station comparison did not. It does now. Test: `lib/noaa-user-agent.test.js`.

### Changed: MET Norway is asked the way its terms ask
- MET Norway's terms of service: "Never repeat requests until the time indicated in the Expires response header." and "Use the If-Modified-Since request header to avoid repeatedly downloading the same data." The forecast and the 7-day outlook each asked with a plain request at every rebuild of a place (every 15 minutes, after 2 minutes when a source had failed), while an answer is valid for about half an hour.
- `lib/met-norway.js` keeps a place's answer until its Expires, asks with If-Modified-Since after it and keeps the answer on a 304, and serves the forecast and the outlook from one request. The answer is kept in the memory of one server instance (60 places), so two instances can still each ask once inside one window; the file says so. No value a visitor sees changes: an answer asked again before its Expires is the same answer. Tests: `lib/met-norway.test.js` (8).

### Added: a failed check of our weather server writes its reason to the log
- On 12 December `/api/health/meteo` answered 503 for a minute and nothing recorded why: our server had answered in 0.13 s, so it was a state of its data, and the state word stood only in the answers the monitors received.
- A check that fails now writes the answer it gives to the server log, one line starting `[health meteo]`, once per check (the address asks our server once a minute at most). A check that is fine writes nothing; the line holds nothing about where the server is. Test: `lib/health-meteo.test.js`.

### Changed: heights for a route sent without them have a day's budget
- A route that comes without heights (a GPX recorded without them) gets them from the terrain model, one Open-Meteo call a point. That lookup now has a budget: 1,000 new points in 24 hours for an address, counted in memory like the other limits per address, and 2,000 new points a UTC day for everyone (`OPEN_METEO_WEATHER_POINTS`), a fifth of Open-Meteo's day. The alerts for planned hikes ask through the same cap.
- Past either limit the route comes back as any route without heights does: its distance, no walking time, status 200. Never an error.
- A block of points that was looked up is answered from memory for a day, so the same route opened again for another day, pace or start costs nothing and asks nobody. The privacy notice already says that the height service's answers are kept up to a day.
- Every lookup that goes out is charged: requests for the same block at the same moment share one lookup, a lookup that gave nothing is charged again when it is tried again, and an address pays in the same step in which it is checked and gets back what the day's cap then refuses. One address uses up no more of the day's cap than its own budget.
- Points our own weather server answers are not in the request counter (it holds what the public service was asked). The new cap therefore also counts, on each server copy, what that copy let through; the budgets of the listed and the saved routes follow the counter alone, as before. A new UTC day now starts every budget at once, not up to a minute later.
- `lib/route/weather-heights.js`, `createBudget` in `lib/ratelimit.js`, `everyAnswer` in `dailyBudget`. Tests: `lib/route/weather-heights.test.js` (13, the route called for real), `lib/route/weather-heights-alerts.test.js` (the alerts job called for real), and additions to `lib/ratelimit.test.js` and `lib/route/height-store.test.js`.

### Changed: one address, 20 weather reports an hour
- Beside the limit of one report per city and hour, an address may send 20 reports an hour over all cities. The 21st gets status 429 and is not written. Nothing changes for a normal reporter. Test: `lib/feedback-per-address.test.js`.

### Fixed: an offline copy saved before this change shows no value of Visual Crossing
- The copy of a forecast that the browser keeps for use without a connection has no end date. A copy saved before this deploy still held Visual Crossing's values and could hold WeatherAPI's entry, and without a connection the Sources list showed them (found by the Design session's reviewer, 13 December). A copy is now read back in the form the answer has today: Visual Crossing named without its values, WeatherAPI's entry left out. The stored copy itself is replaced the next time the place loads with a connection. Test: `lib/visual-crossing-display.test.js`.

### Changed: our weather server has its own queue, and the public service a cap when it stands in
- A server instance sent at most four Open-Meteo requests at a time, to our own server and to the public service together. Our own server now has eight places of its own and the public service keeps its four, so a slow answer of the one no longer holds up the other. The wait for a turn stays at 10 seconds. Measured in the load test of 13 December at 100 visits a minute: our server answered 3,251 requests in 54 ms on average at under 20 % of its processor.
- When our server fails, gives an answer without any value or is left out after failures, the same request goes to the public service. Those requests may now use 150 weighted calls an hour, all server instances together; past that they are not sent, and the forecast is the last full one or a thin one. An instance reads the hour's count once a minute and again after every tenth of the cap it let through, and gives a reading up after a second. A normal day uses 3,900 to 5,000 of the public service's 10,000 calls; 150 an hour adds at most 3,600. `OPEN_METEO_FALLBACK_CAP=off` and a redeploy of the same build take the cap away; a number sets another cap, 0 allows none.
- Such requests are counted as `fallback:<kind>` in the request counter, where they were under their usual kind. Not capped: places outside our server's area, models it does not hold or has lost, its 400 and 404 answers, and the height lookups with their daily budgets. Every other answer of our server that is not ok is capped.
- The switch that lets our server answer first is a row in the database, read once a minute. When that reading fails, the row as last read now stays in use for up to ten minutes from its reading; before, one failed reading sent every request to the public service for a minute. An instance that never read the row stays off. Tests: three in `lib/open-meteo-first.test.js`.
- Tests: `lib/open-meteo-fallback.test.js` (18, among them 400 requests at the same moment, two instances side by side, and a counter that cannot be read); two expectations in `lib/open-meteo-self.test.js` and `lib/open-meteo-first.test.js` follow the new counting. `docs/home-server.md` step 12 and `.env.example` describe both.

## 2026-12-11

### Fixed: the search slide on the iPhone
- **The search slides in on the iPhone too.** On the owner's iPhone the sheet stood almost in place in the first frame after the tap and only the dimming faded; the close ran in about 80 ms. The keyboard that the tap's focus raises holds back the next frames, and the CSS transition, timed from the tap, had nearly ended by the first frame drawn. The slide now runs in script (Web Animations, `slideSheet` in `lib/home-search.js`): the sheet and the dimming wait at their starting place and move from the second frame after the tap, so the whole slide is drawn however late that frame comes; a slide under way turns back from where it stands. Timed like the iOS keyboard: down in 300 ms, up in 220 ms, both on `cubic-bezier(0.32, 0.72, 0, 1)`, the dimming on the same curve. The focus still goes into the field inside the tap. The style sheet keeps only the two resting states. Measured in WebKit at 390 px with the frame after the tap held back 150 ms (a model of the keyboard): before, the first frame that moved was drawn 182 ms into the 220 ms transition, 98 % down; after, 29 ms into the 300 ms slide, and the sheet then passes through 10 positions (WebKit here draws about 30 frames a second); held back 300 ms, the same. The place's name stays at 80 px and the page does not scroll.
- **With Reduce Motion the cursor goes into the field again.** The rule that cuts all motion gives every property of every element a 0.001 ms transition, `visibility` too, so the sheet's field was still hidden when the tap focused it, and WebKit refused the focus: no cursor, no keyboard (measured on the live site in WebKit). Nothing in the sheet transitions under Reduce Motion now; the sheet comes and goes at once, as before.
- The form bar above the iOS keyboard (arrows and a tick) stays: hiding it needs `@capacitor/keyboard`, which the app build does not carry (a native change, iOS 1.0 is frozen).

### Update: the search slides in
- In the app, the place search now slides down from the top of the screen and back up, over the forecast instead of pushing it down. Close it with Cancel, a tap outside it, or Escape.

### Changed: the update above in detail
- **The search slides in.** Where the search folds away (the app, once you have a place), the magnifier and the place's name opened the search at once above the forecast and pushed the whole page down by about 180 px; closing it pulled the page back up. The search now lies over the page: it slides down in 220 ms and back up in 180 ms, and a dimmed layer under it closes it on a tap; a Cancel button beside the field (all 13 languages, 44 px) and Escape close it too. Nothing behind it moves. The cursor goes into the field with the tap itself, so the keyboard rises while the panel slides (an iPhone raises the keyboard only for a focus made in the tap), and the page does not scroll to it. With "Reduce motion" on it comes and goes at once. With an error or in compare the search stays in the page as before. Website and first start unchanged.

### Update: clearer terms of use and privacy notice
- The terms of use now say plainly that MetaBlend is a free service that is still being developed, and what applies when it changes or ends.
- The privacy notice says more exactly what is kept on your device and why, and which services are involved.
- You will see the terms notice once more, because the terms have changed.
- In all 13 languages. The German text is the one that applies.

## 2026-12-10

### Update: the widgets show the summit window's own weather, and clearer labels
- The Next hike widget shows the highest wind and rain chance inside the summit window. Until now it showed the day's highest, which can be from the night before: 97% at 04:00 and 34 km/h at 07:00 stood beside a window from 09:00 to 13:20 whose own hours had 12 to 27%. On a day without a window it shows the day's values, as before.
- The hours in the Weather widget read "16" instead of "16:00". In the medium widget the longer label was as wide as its column, so the hours touched or were cut off.
- The wind there reads "3km/h", without the space, so a light wind is no longer cut off. A two-digit wind beside a two-digit rain chance can still lose its unit; that needs an app update.
- iPhone and Android, no app update needed.

### Update: search in the app, a calmer week view, fresher summit windows
- The week's best day shows only its own model spread.
- A search button beside your place in the app.
- Changing the language in the app no longer reloads it.
- Page text no longer scrolls under the clock in the app.
- The three peaks for your first hike show fresher summit windows.
- The route map shows a map sooner when the topographic one is slow.
- Calmer agreement dots in the week list.

### Changed: the updates above in detail
- **The week's best day shows only its own model spread.**
  - The "Best day of the week" card now says how far the models disagree only for that day itself. It no longer shows another day's disagreement, which could read as if it were about the best day.
  - The notes under the days where the models disagree are now in the plain text colour instead of yellow, so gold marks only the week's answer, the best day.
- **A search button beside your place in the app.**
  - In the app, a magnifier next to refresh and share opens the place search; tapping the place's name still works too.
- **Changing the language in the app no longer reloads it.**
  - More → Language now switches the app in place, as the language menu on the website already did. The full reload made the tab bar vanish for a moment and the notification and app icon settings jump into place one after another.
  - Notifications and widgets take the new language at once, as they did after a restart.
- **Page text no longer scrolls under the clock in the app.**
  - The app draws up to the top edge of the screen. Scrolled text used to pass behind the clock and the status icons; a strip of the page's own sky now stays under them, so the screen looks the same at rest and text slides beneath it.
- **The three peaks for your first hike show fresher summit windows.**
  - A first visit to the Hiking tab shows the Großglockner, the Zugspitze and the Drei Zinnen with their summit windows. Those windows came from the last time someone opened each peak's summit page, which for the Drei Zinnen could be half a day earlier, and after a day the peak dropped off the list. Their forecasts are now renewed every morning and afternoon.
- **The route map shows a map sooner when the topographic one is slow.**
  - When the topographic map has not loaded within 5 seconds, the route map switches to the standard OpenStreetMap map, as it already did when the topographic map failed.
- **Calmer agreement dots in the week list.**
  - The dots that show how well the sources agree on a day are now one quiet grey: filled for agreement, hollow where they disagree. No more green or yellow there.

### Changed: the press kit carries the final store screenshots and this morning's app shots
- `public/press/metablend-press-kit.zip` (9.9 MB, was 10.5 MB) taken again on 6 December at 08:13 Vienna from production (owner, 2026-12-05: "Go: store/final-run 43e8ca36 with the press kit branch. Run on the PC on the first morning with a fair forecast."): the ten English store screenshots and the feature graphic are the ones uploaded on 1 December (`fastlane/` from store/final-run); the three app shots show Vienna, the Schafberg page and the Gaisberg's AV Weg 13 in today's look; the README says 17 December and lists the German film first in German. Logos, app icon and films are unchanged.
- The route shot scrolls just far enough that its start line clears the app's tab bar, with the route's name still on screen (`routeScroll` in `scripts/brand/press-kit-guard.mjs`, tested): since the Save route button came, the start line ended under the tab bar on the 932 px screen.
- Packed again on 9 December from this deploy's `fastlane/`: the Google Play screen 2 is the one taken again on 7 December, whose best-day card names only that day's own model spread (fix/week-best-day). The three app shots were kept from 6 December, and the App Store screenshots are unchanged because iOS 1.0 stays as submitted until launch. No page was loaded for the repack.

### Changed: the email logo shows the current app icon
- `/email/logo.png` (added 7 November for email signatures) still showed the dusk icon with clouds; it is now the Slate icon with rounded corners, 192 px, drawn by `scripts/brand/generate.mjs` with the other icons so it follows the next icon change.

### Fixed: a background job can no longer leave our own Open-Meteo server out for visitors
- The gate judged every request to our server alike: two time limits in a row from any of them left it out for ten minutes, three failures for one. On 5 December the hourly station comparison's own requests did that at 19:17 UTC, and every visitor went to the public service for ten minutes.
- A request of a background job (the kind `shadow`, the station comparison's summit requests) is not judged any more: its time limits and failures start no pause, and its answers do not start a visitor's row again. Only a request a visitor waits for decides. During a pause the job is sent to the public service like everything else, as before.
- The job has its own time limit for our server, 4 s as before, and the visitors' setting (`OPEN_METEO_SELF_TIMEOUT_MS`) no longer moves it: a shorter wait set for visitors does not send the job to the public service early.
- `lib/open-meteo.js` (`BACKGROUND_KINDS`, `BACKGROUND_SELF_MS`); three tests in `lib/open-meteo-self.test.js`, one in `lib/open-meteo-first.test.js`. No SQL. Open-Meteo: no request more or fewer; fewer pauses mean fewer page requests on the public service, not counted.

### Fixed: the test notification arrives under "Weather alerts" on Android
- "Send a test notification" was sent in the channel "Hike alerts" since the first version. A phone with that channel muted got nothing, although the app said "Sent. It should arrive in a few seconds."
- It now goes where the weather alerts go. That channel exists in every app build, so no app update is needed. iPhones have no channels and are unchanged.

## 2026-12-05

### Fixed: the hourly station comparison no longer asks for the free air at the summits
- The shadow value of 5 December asked our own Open-Meteo server for the pressure levels around each of the five summits, once an hour. None of those levels is on that server's disk: it reads them from S3 inside the request, files of 150 to 200 MB whenever a new run has landed. At 19:17 UTC of 5 December two of the five requests ran into the 4 s limit in a row, and the gate left our server out for ten minutes for every visitor; it would have repeated with every new run.
- The job asks no free-air request and a summit row holds the models only, as before 5 December. The summit rows written in between keep their two extra entries (`variant:free-air`, `variant:half-icon-free-air`); `docs/shadow-run.md` says which rows those are.
- `lib/shadow.js` keeps the functions for the free air with their tests. They come back into the job when the levels are synced to that server's disk and a background request can no longer start a pause. Nothing a visitor sees changes either way.
- No SQL. Open-Meteo: 120 requests and 216 weighted calls a day fewer than with the shadow, about 72 of them on the public service (estimates, the shadow ran for too short a time to count a day).

### Changed: the German press page shows the German film first
- /press in German leads with the German film, described in full, and the English one follows as "derselbe Film mit englischen Texten"; the English page is unchanged (owner, 2026-12-05). The press kit's README lists them in the same order.

### Changed: the hourly station comparison keeps the free air at the five summits, shown nowhere
- The peak view is too cold: 3.4 °C on average at the five summit stations from 7 November to 5 December, 7.8 °C on 1 to 5 December; six German mountain stations show the same (2.2 °C and 5.5 °C). The cause: Open-Meteo brings each model's value from the model's own ground up to the summit with a fixed 6.5 °C per km, and that ground lies 100 to 1,700 m below the tops, while the air cooled by 2 to 4 °C per km in those weeks.
- Shadow only (owner, 2026-12-05: "as shadow only, tests first, nothing visible"): each summit row of `station_errors` keeps two more entries in `errors`, each as its error against the station: `variant:free-air`, the air's temperature at the summit's height between two pressure levels of ECMWF, GFS and ICON, and `variant:half-icon-free-air`, "half ICON as today, half free air". In the replay the second was 1.1 °C off on average in Austria and 0.9 °C in Germany. Nothing the app shows changes; switching is the owner's decision on 15 December.
- `lib/shadow.js` (`airLevels`, `freeAirUrl`, `freeAirAt`, `summitVariants`) and `app/api/station-calibrate/route.js`; tests in `lib/shadow.test.js` and `lib/station-calibrate-summit.test.js`; `docs/shadow-run.md` names the two entries. No SQL: they are two more keys in a jsonb column no code reads.
- Open-Meteo: one request more per summit and hour, 120 requests a day; six variables for three models are 1.8 weighted calls each, 216 a day, counted as `shadow`. Our own server holds the levels for ECMWF and GFS; ICON's (`icon_seamless`) are filled from the public service, about 72 weighted calls a day there: an estimate, not counted.

### Fixed: the press page names the launch date as 17 December
- /press, English and German: the key facts and "Get the app" say 17 December 2026 instead of the 15th (owner, 2026-12-04: the launch moves to Thursday 17 December). The press kit's README takes the same lines at its next build.

### Changed: the health check of our own Open-Meteo server tells a model that is short at its source from a gap of ours
- `/api/health/meteo`: a model whose data ends within 6 hours, or that has no value for the current hour, raises the alarm only when the gap is ours: one of its folders is old on our server, or Open-Meteo's own run file reaches further than our data. Otherwise the model is named under `shortAtSource` with its hours and its run, and the address stays 200. Two or more such models at once are the alarm ("models short at the source"): that points to the public service, not to one model.
- On 4 December CMA GRAPES' runs had become short at Open-Meteo itself (24 hours of data). The address answered 503 "data running out" for 7 h 37 min while our server was well and held exactly what the public service held.
- The answer names the model behind `hoursAhead` (`aheadModel`).
- A part whose newer run reached the source less than 90 minutes ago is `catchingUp` and raises no alarm: our sync is on its way.

### Changed: a page waits 1.5 seconds for our own server, and two requests in a row that run into their time limit leave it out for ten minutes
- The forecast's and a summit's questions wait 1.5 s for our server before the public service is asked (4 s before; a healthy answer takes 0.1 to 0.3 s). The outlook keeps its longer wait, everything else 4 s.
- Two requests in a row that run into their time limit leave our server out for ten minutes, counted as `self-pause:<kind>`; an answer in between starts the row again. One alone counts as one of the three failures in a row that leave it out for one minute. On 2 December the tunnel dropped requests for about ten minutes after each full hour, each waited 4 s, and no pause ever started.
- Why two and not one (owner, 2026-12-04): on 3 December, of 1,210 forecast requests to our server, 90 % were answered within 0.8 s and 95 % within 2.1 s (Vercel's timing of the site's requests), so 5 to 10 % took longer than 1.5 s, spread over 11 of the day's 24 hours. One slow answer is not a stall; two back to back are.
- Open-Meteo: a page request slower than 1.5 s now goes to the public service. Estimated from that one day's timing, not counted: 60 to 120 forecast requests a day, about 120 to 240 weighted calls (about 2 weighted calls for a page request, 26 to 28 November), on top of 1,609 to 1,843 requests and 3,559 to 3,885 weighted calls a day on 1 to 3 December. The count per 24 hours follows after the deploy.

### Fixed: /api/health no longer calls the warnings job late in an hour without a changed feed
- The job is judged by when the database last checked a warnings feed (late after 60 minutes) and by a changed feed that has waited over 30 minutes, read from `warning_feeds` (times only, never the feeds). Its rows in `job_runs` exist only when a feed changed, which made the check answer 503 on 2 December while the job ran on time.
- No SQL. Open-Meteo: shorter waits; during a ten-minute pause that server's requests go to the public service.

### Changed: one global model without a value no longer makes a forecast a thin blend
- `/api/forecast`: when one of the four global models (GEM, JMA, CMA, AIFS) has no value while the shared request answered, the model is left out and the blend counts as full: kept 15 minutes, `partial` false, no log line. Two or more missing are a thin blend as before (2 minutes, logged). On 4 December CMA GRAPES had run out at its source, and 17 forecasts in 12 places were logged as thin for it alone, lines that `/api/health` counts as failed requests to outside services.

### Changed: the launch day's page and the checklist say Thursday 17 December
- `docs/launch-day.md` and `docs/launch-checklist.md`: release on both stores at about 12:00 Vienna, then both store pages on a phone and the website's store badges, the launch post at 18:30, the press release that evening or the next morning (it was 15 December).

### Changed: the press kit says which part of a shot never turned ready, waits longer for the map, and keeps its good shots
- `scripts/brand/press-kit.mjs`: a shot that never turns ready names the part still missing (the app or website view, the map tile, the start line), and the route adds what its map and start line show, with the tile servers asked. Before, two runs on the Mac stopped with "did not show in the app view" and nothing more (3 and 4 December).
- The route waits 60 s instead of 30 for its map; its tiles come from OpenTopoMap, not from us.
- The route shot is the Gaisberg's AV Weg 13 instead of the Schafberg's Purtschellersteig, whose map showed a straight 612 m line to the summit: the route list joins the summit on where a marked route ends short of it (owner, 2026-12-05).
- Each good shot is saved at once in `.press-shots/` (not in git). `KEEP=1-forecast,2-summit` keeps those from there (it prints when they were taken), else from the last kit's zip as before, so a run that stops at the route no longer loses the shots before it.

### Changed: the press kit refuses an evening shot by what is on screen
- `scripts/brand/press-kit.mjs` refuses a shot whose data is as of another day, that says "No daylight left" or "No favourable", that has the Tomorrow or Week tab selected, or whose route stands on a day after today (`scripts/brand/press-kit-guard.mjs`, with a test from the evening screens of 1 December). Before, it knew only "No favourable" and the tabs, so the kit of 1 December, taken at about 20:00, passed. A route without a favourable start today is now refused instead of shown for tomorrow. One request before the shots renews the stored summit page, so a morning run shows today's "As of".

### Changed: the Mac store run no longer tells anyone to copy the env file
- `scripts/store-run.sh` used to say "copy it over from the PC" when `.env.local` was missing. It now says never to copy it from the PC or another checkout, and to ask the owner how the Mac gets its env values (owner's rule of 1 December). Only the message changes; the check stays.

## 2026-12-03

### Update: the privacy notice names the approximate location in our visit statistics
- The privacy notice now says which approximate location our visit statistics keep with a page view: country, region and city (Plausible, which derives it from the IP address and does not store the address, and Vercel Web Analytics) and the country (Vercel Speed Insights). What is collected has not changed; the notice now says it, in all 13 languages.

### Changed: the analytics passage of /privacy and the store forms' facts line
- `app/privacy/content.jsx`: the analytics passage gains two sentences in each language. The German is the owner's approved wording of 2026-12-03, the other 12 are translated from it. `lib/legal-pages.test.js` holds all 13 word for word, and the German at the end of its passage.
- `store/compliance.md`: the facts line said Vercel's analytics keep the country. Vercel's own pages (read 2026-12-03) say Web Analytics may store country, region and city with a data point and Speed Insights the country. No form answer changes: both forms already name country, region and city for analytics.
- No route, no SQL, nothing new collected. Open-Meteo: no change.

### Added: guides for key rotation and for launch day
- `docs/key-rotation.md`: for every secret, where it is used, where it is stored, the order to replace it and how to check the new one. Names and places only.
- `docs/launch-day.md`: one page for 15 December: the release order, what to watch with last week's figures as the normal, the rollback, and the day's one planned redeploy.

### Changed: the home server guide names less
- `docs/home-server.md`: the firewall rule's address range and port, the tunnel's outbound port, the token's and the tunnel's names and a folder path are placeholders now. The steps are the same.

### Changed: the stalled-sync check looks only at the folders of the models the site asks our server for
- Nothing changes for visitors. With the row's `"status": true`, `/api/health/meteo` now judges only the data folders of the models in the switch's row, not every folder our server keeps: a folder of a model that is not in the row (air quality, the ensembles nobody asks for) never raises an alarm.
- DWD's regular ICON grids and their native twins count as one part, as fresh as the fresher of the two, so DWD stopping the regular grids (30 November) raises no alarm while the native ones arrive.
- A row model with no folder in the status file is an alarm and named; a row model the check has no folders for is named and raises none. A status file older than 30 minutes stays an alarm.
- The check also watches the two air-quality folders (CAMS Europe and global): our server answers air quality whatever the row's models.
- A run counts as old after twice its model's interval, but never before 3 hours: the hourly models (KNMI, ICON-D2's rapid update, AROME's quarter-hour data, MET Nordic) would otherwise raise the alarm whenever the sync runs an hour late.
- The folder table was checked against Open-Meteo's source at our server's version (1.8.0) on 3 December. `best_match` now names every folder it reads itself: ICON-EU and the ICON ensembles had been left to `icon_seamless`, which left the row on 1 December, so no model of the row watched them. ICON-D2's rapid update counts as two parts, hourly and 15-minute, so one that stalls is no longer hidden by the other.

### Changed: our own Open-Meteo server gets more time for the 7-day outlook, and the public service is no longer asked for models that have nothing at the place
- An outlook request waits for our server as long as its caller waits anyway (8 seconds for all models, 7 for the three-model fallback) before the public service is asked; everything else keeps 4 seconds. In the first fifteen hours 18 outlooks waited the full 4 seconds and then went to the public service whole.
- When our server leaves a model empty because the place lies outside that model's area, the public service is not asked for it either: it has nothing there and answered such requests with an error (127 in the morning of 30 November, from the two-hour rain's AROME France, MET Nordic and US models and the station check's MET Nordic). ICON-D2, AROME France HD and RRFS now have their areas.
- Each pause of our server after three failures in a row is counted once (`self-pause:<kind>`), so a report can count them instead of estimating.
- The weather along a route is answered by our server: a request for several places gets a list, one answer per place, and that list was taken as empty, so every route also went to the public service whole. A list is now our answer when every place in it is answered; when one place lacks a model, the public service answers the whole list, as before.

## 2026-12-02

### Update: the app shows the short film too
- Open "What is consensus forecasting?" on the app's start page to see the 28-second film that explains it. It was on the website only until now. German readers see the German film, everyone else the English one.
- It plays muted and starts only when you open that section. With Reduce Motion it waits for you to press play, and you can pause it at any time.

### Changed: the film in the app, square at every width
- `app/components/PromoVideo.jsx` is no longer `web-only`. `lib/promo-film.js` picks the file: the 16:9 film only on the website from 64rem, the square film everywhere else and in the app at every width (a tablet in landscape keeps the square box, which the app's CSS already holds square). The app is read after hydration, so the first render stays the server's (`lib/promo-film.test.js`, rendered with react-dom/server).
- A square film is about 1.2 MB. It loads only once the folded section is open and the film is in view, as on the website. Open-Meteo: no change.

## 2026-12-01

### Changed: the iPhone app's privacy manifest names Analytics as a second purpose of the approximate location
- The app's privacy manifest (`PrivacyInfo.xcprivacy`) now matches the App Store form as filled in on 30 November: Coarse Location for App Functionality and Analytics (Plausible keeps country, region and city per visit, Vercel's analytics the country). It reaches phones with the next iPhone build.
- `store/compliance.md` records the forms as filled in: Play's approximate location not ephemeral, for App functionality and Analytics; App interactions and Diagnostics required; the delete data URL https://metablend.app/privacy. A test now holds every data type's purposes in the manifest to the App Store answers.

## 2026-11-29

### Added: our own Open-Meteo server can answer first, switched from the database, with a health address of its own
- Nothing changes for visitors yet: the switch is off and production has no address set.
- An answer from our server without values counts as not answered (the fix that had to come before it ever answers first). A model it has no values for, because the place lies outside the data it syncs, it does not hold the model, or its data has run out at the current hour, is asked from the public service alone and put into the same answer; an answer that is empty altogether sends the whole request there. Counted as `self-fill:<kind>` and `self-empty:<kind>`.
- The switch is a row in the database (`supabase/settings.sql`, table `settings`, row `open_meteo_self`), read once a minute: on, off and the models our server holds, each without a deploy. A Vercel environment variable only reaches a new deployment. No row, or a table that cannot be read, means off.
- The row also holds the box our server's sync covers (`"box": [34, -25, 72, 45]`, lat1, lon1, lat2, lon2). A request with a place outside it goes straight to the public service: our server is not asked, so nothing counts as its failure. On dev, New York's forecast took 5.6 seconds on first contact without the box, and our server was then left out for a minute; with the box 1.8 seconds, and Vienna's requests right after it stayed on our server.
- `GET /api/health/meteo` for an outside monitor: 200 while our server answers with a value for the current hour from every model it holds and its data reaches at least 6 hours on, 503 otherwise. It is not part of `/api/health`. A regional model that does not cover the place asked (Vienna) is named and not counted as a fault.
- The same address can watch for a sync that has stopped, within hours. The server writes a small status file by cron (`/sync-status.json`: when the file was written and, per data folder, when its newest run began and arrived and how often the model comes) and serves it through the same tunnel and token; the row's `"status": true` makes the check read it. 503 when no newer run has arrived for twice the model's own interval while the public service has one (a model late at its source is named, no alarm), and when the file is missing, lists nothing or is itself more than 30 minutes old. Until the server has that file the row leaves it off.
- Two places read a blank as a number, whichever server sent it: a model with a temperature and no wind was counted with 0 km/h in the "right now" blend, and a current-conditions answer without a temperature would have made the blend's result NaN. Both now count as a missing source.
- Needs `supabase/settings.sql` on dev and on production before the merge. Open-Meteo: no change while the switch is off. With it on, a request our server answers costs the public service nothing, and a model filled from there costs its own small request.

### Changed: the store texts say rain or snow, and that a hike can be planned without alerts
- The App Store and Google Play descriptions, in all 13 languages: the alerts line names rain or snow, in the words of the app's switch, and the Mountains section gains "Plan a hike, with or without alerts". Every field stays within the stores' limits.

### Changed: a headline keeps its hour range on one line and fades when the present changes it
- A headline's hour range ("Regen wahrscheinlich heute 17:00-19:00", "Gipfelfenster heute 11:00-14:00") no longer breaks after its hyphen on a narrow screen: "17:00-" above "19:00" read as two times. The range now moves to the next line whole.
- When the two-hour forecast arrives a moment after the page and turns today's headline from "Regen wahrscheinlich …" into "Es regnet …" (or back), the sentence fades across in 0.3 seconds. Before, the whole box left and played its entrance again. With Reduce Motion it is a plain swap.
- No new texts, no API change. Open-Meteo: no change.

### Fixed: a rainy summit day shows the rain cloud, not the showers cloud
- The showers icon is a cloud with six short dashes; the snow icon is the same cloud with six dots. At the size of a row in a summit's 7-day forecast the two are almost the same picture, so a day with showers at noon looked like snow beside "94% rain". A day now never keeps the showers cloud beside its word: rain and rain and snow mixed get the rain cloud, snow the snow cloud.
- A correction to the entry "a summit day's icon agrees with the word beside its chance": the row seen on Ben Nevis had the showers cloud, not a snow cloud.
- /api/hike keeps its fields. A day's icon can differ from before.

### Fixed: the headline says "it is raining" only when it is
- Today's headline read "Rain now, easing around 01:00" ("Es regnet, lässt gegen 01:00 nach") whenever the current hour's rain chance was 50% or more, also at 51% with half the sources dry, and it could stand directly above "Dry for the next 2 hours" (Sydney, 29 November). It now says so only when the present confirms it: at least half the sources report precipitation right now, or short-range models have the current quarter of an hour wet. Otherwise it reads "Rain likely 00:00-01:00 today" ("Regen wahrscheinlich heute 00:00-01:00"), the sentence a later rain window already had.
- Where no short-range model covers a place, the two-hour line is one coarse model's estimate. Its "Dry for the next 2 hours" is no longer shown while the headline calls rain within those two hours.
- A city page's outlook sentence follows the same rule by the sources it shows, the morning briefing by short-range models.
- No new texts. /api/outlook: a "rain now" headline also carries its window (from, to), nothing removed.
- Open-Meteo: no change.

### Fixed: the Wetter icon's test runs on a plain install
- Nothing changes for users. `lib/weather-icon.test.js` failed wherever the icon scripts' hand-installed `opentype.js` was missing ("Cannot find module 'opentype.js'", 1,556 of 1,557); the icon's shapes now live in `scripts/brand/weather-icon.mjs`, which the test and `icons.mjs` both read, and the one step that loads `icons.mjs` is skipped without `opentype.js`. Every icon's art is unchanged, byte for byte.

### Fixed: the phone layout check no longer goes red when snow falls on a summit
- Nothing changes for users. The workflow that checks the live site after every deploy failed three times from 28 November with one finding, "live summit forecast: its shape differs from the recording (.windows.days[].w.next.precip is new)". A summit window's next stop says what falls only when that is snow or rain and snow, so the field comes and goes with the weather; `scripts/lib/shape.mjs` now lists it that way. The 133 page checks themselves were not affected.

## 2026-11-28

### Changed: the "Wetter" app icon
- The "Wetter" choice among the app icons is a wide, flat white cloud with a large gold sun rising behind it, on Slate, with room around it; the old one's cloud nearly touched the edges, its sun was squeezed into the corner and its small letters clashed with the sun's gold. On iPhone with its dark and tinted looks, on Android with its two layers. It reaches phones with the next app build (owner, 28 November).

### Fixed: a summit day's icon agrees with the word beside its chance
- A summit's 7-day forecast could read "94% rain" beside a snow cloud: the icon was noon's, the word is what most of the day's chance falls as. From a 30% chance on (the chance at which the summit window itself calls an hour precipitation) the day's icon is the word's: the snow cloud for snow, the rain cloud for rain and for rain and snow mixed.
- Under 30% the day keeps noon's condition. A precipitation cloud at noon still takes the word's kind, so "rain" never stands beside a snow cloud. A thunderstorm at noon stays a thunderstorm.
- /api/hike keeps its fields. A day's icon can differ from before.
- Open-Meteo: no change.

### Fixed: "sources report rain now" says what they report, and the snow rule goes by the degrees shown
- The line beside the current temperature counted every source that reports precipitation, snow included, and called it rain: "6 of 14 sources report rain now" at -9°. It now quotes the sources: "… report snow now" ("… melden gerade Schnee") when most of them say snow, "… rain and snow now" when most say sleet, "… rain now" when most say rain or drizzle, at any temperature.
- Where no source names a kind (showers, hail, thunder, or the sources that report are not among those the page is given), or as many say snow as say rain, the temperature beside the line decides. "Precipitation" ("Niederschlag") only when there is no temperature either.
- Wherever a precipitation chance, a headline, the two-hour card, the rain alert or a summit window says snow, rain and snow, or rain by the temperature, the rule now goes by the whole degrees the screen shows: "-1°" or colder is snow, "0°" and "1°" rain and snow, "2°" or warmer rain. Before, -0.4° read "0°" and said snow. A day that shows only its low and its high takes the middle of those two numbers.
- The rain prompt answers "Done. You'll hear from us before rain or snow." ("Erledigt. Du hörst von uns, bevor es regnet oder schneit."), and the settings' summary line starts "Rain or snow soon, …" ("Bald Regen oder Schnee, …"), in all 13 languages.
- Three new sentences for the line in all 13 languages. When the line shows, and its two numbers, are unchanged.
- /api/hike and /api/outlook keep their fields. A kind can differ from before where a temperature lies within half a degree of 0° or 2°.
- Open-Meteo: no change.

## 2026-11-27

### Fixed: the forecast says snow when it will snow
- The headline, the two-hour card and the rain alert said "rain" for any precipitation. They now say what falls: "Snow likely 14:00-16:00 today" ("Schnee wahrscheinlich heute 14:00-16:00"), "Snow from ~13:30 · light", and the alert's title "Snow in Lienz" or "Rain and snow in Lienz" ("Schnee in Lienz", "Schneeregen in Lienz"). The morning briefing and the widget's line follow.
- What falls is read from the forecast's hours, by the temperature (below 0° snow, 0° to under 2° rain and snow, warmer rain) and the sources' weather code: freezing rain is rain, and a snow code makes it snow up to under 2°. From 2° on the temperature decides, since a source's code is for its own grid height. An event over several hours takes the kind that carries most of their chance.
- The two-hour card's own data is an amount of precipitation and cannot tell snow from rain; it takes the kind from the forecast hours its wet quarters fall in. Where there are none it says "Precipitation" ("Niederschlag").
- The alert is the same switch as before and is sent at the same moments: snow and mixed precipitation always counted, only the wording was rain.
- Rain reads as before, in every language. The new sentences are in all 13 languages; in Chinese the card's intensity words no longer name rain.
- The switch and the prompt that turns it on say what it sends: "Rain or snow soon" ("Bald Regen oder Schnee") and "Get a heads-up before rain or snow in …?" ("Vor Regen oder Schnee in … Bescheid bekommen?").
- Not changed: "sources report rain now" beside the current temperature, the prompt's answer ("You'll hear from us before rain"), "No rain data".
- Open-Meteo: no change.

### Fixed: no precipitation chance is called rain below freezing
- Every place that names a precipitation chance now goes by the temperature it stands beside, with the summit pages' rule: below 0° snow, 0° to under 2° rain and snow, warmer rain.
- The hour strips (a city's and a summit's), the week list and a route's stages have no room for a word in each cell, so the legend under them names the drop by what is shown: "Chance of rain" when every value is mild, "Chance of snow" ("Schneewahrscheinlichkeit") when every value is below freezing, otherwise "Chance of precipitation" ("Niederschlagswahrscheinlichkeit").
- The city pages: the value beside the temperature is named the same way, the table's column is headed "Precipitation" ("Niederschlag"), and each day says its word ("60% snow"), by the mean of the day's low and high. A day without temperatures shows its chance alone.
- The week's best day says what falls ("-3°, 20% snow"); the compare cards say "Precipitation" where it is not rain.
- Screen readers hear the same: an hour reads "14:00, -6°, 80% snow", and a chart's summary says "precipitation chance" unless every hour with a chance is mild.
- New texts in all 13 languages (the snow and the neutral name of the chance, the chart sentence, the best day's line); two texts with no reader left are removed.
- Not changed: sentences about rain as an event (the forecast's headlines, the rain alert, the two-hour rain card). They come from the weather sources' own codes or from radar, not from a chance beside a temperature.
- Open-Meteo: no change.

### Added: "Become a tester" in the website's header
- The website's header names the testers page after Aviation ("Tester werden" in German, in all 13 languages), in the menu on a small screen, until the app is in both stores; it stood only at the bottom of the start page and beside the store badges on hiking (owner, 27 November).

### Fixed: a summit page's precipitation chance says what falls
- The summit pages' 7-day forecast headed its precipitation chance "Rain" (German "Regen") at any temperature, beside a day of -6° whose window says "snow from 09:00". Each day now says what falls: "100% snow", "98% rain and snow", "56% rain" (German "100% Schnee", "98% Schneeregen", "56% Regen"), by the summit's temperature in the hours that carry most of that day's chance: below 0° snow, 0° to under 2° rain and snow, warmer rain. (Not the one hour with the highest chance: a day that snows from morning on would read "rain" after a mild hour past midnight.) In all 13 languages, with the words the rows already use.
- On a wide screen the table's column is headed "Precipitation" ("Niederschlag"); one heading cannot say three things, so the word stands in each row. The heading is a word of its own (`colPrecip`): the existing "Precipitation" label heads an amount in mm and says so in Japanese and Korean. The table was measured at 640 px, the narrowest width that shows it, with the longest word in every row in all 13 languages.
- On a phone the day's line under the temperatures reads "100% snow" in place of a drop and "100%", and the legend under the list no longer has "Chance of rain". A long word wraps under the number; the list was measured at 320 px with all three words in all 13 languages.
- A day whose forecast does not say what falls (an answer kept from before this change, shown while the weather source is out) shows its chance alone, "56%", never "rain".
- Not changed: the hour strip and a route's stages still name their drop "Chance of rain" in the legend under them.
- Open-Meteo: no change.

## 2026-11-26

### Fixed: every page's browser title in your language
- The browser tab of Rankings, the Heatmap, the Planner, Aviation and its airport pages, Cities and each city, Mountains and each summit, Privacy, Terms, Legal notice, Press, Support, the testers page and the start page says its title in your language, in all 13 languages; they said it in English whatever your language (owner, 22 November). In English, and for search engines, the titles stay as they were.

### Changed: the rain alerts prompt waits while an official warning is shown
- When the official warnings list a warning for the place, the app's rain prompt waits for a visit without one: the warning comes first, and below it the prompt sat at the edge of the tab bar (owner, 22 November).

### Changed: the privacy notice says what the app keeps on the phone, and names the widgets
- /privacy, German first and in all 12 translations, gains three passages; nothing is removed or reworded.
- What stays on your device: in the app, the phone remembers which of the two sections, Forecast or Mountains, was used last and which peak or route was open there, so the app starts there next time (for the app opening on the last tab).
- Notifications (app), at the end: a hike planned while notifications are off stays only on the phone, in the app's storage (the peak's name, coordinates and height, the day, and for a route a simplified copy of at most 150 points with its name and the chosen pace); we do not store it and it brings no alerts; when the Next hike widget shows it, the peak and the day are in the address of the widget's request and so, as with every request, in our host's server log files for up to 30 days; the app deletes it after its day or when it is cancelled and keeps at most 30; turned-on notifications move these plans to our server (for planning without notifications).
- Third-party services, our own server: a widget on the home screen fetches its forecast from our server at regular intervals and names the language, the unit and the place it shows (the weather widget the city's name; the Next hike widget the peak's name, coordinates and height and the day), also for a plan kept only on the phone. The widgets have done this since they exist; the notice had not named them.
- Store forms (store/compliance.md): no answer changes; planned hikes are declared, and nothing new is collected.

### Fixed: a summit below freezing gets snow, not rain
- A summit's Week rows said "Rain from 08:00" at -12° on the Schneeberg (2076 m, freezing level 380 to 760 m). Precipitation now says what falls at that height: below freezing "snow", from freezing to 2° above it "rain and snow" (German "Schnee", "Schneeregen"), warmer "rain" as before. In all 13 languages.
- Where it shows: the peak's Today, Tomorrow and Week, the summit pages, My peaks, the alerts for a planned hike, and on a route the stage's flag ("snow possible, 60%"), its "why not" line and its alert.
- The hour's and the day's weather icon on a summit: a model's rain is drawn as snow where the summit is below freezing. A model's weather code is for its own grid height, in the mountains often the valley's.
- How it decides: the blended temperature at the summit, or at the stage's height on a route (`lib/hike/physics.js` precipKind). An answer made before this change reads as it did.
- Not changed: the precipitation chance is still labelled "Rain" in the tables and value keys, at any temperature.
- Open-Meteo: no change.

### Fixed: a city page has one address
- A city link with trailing or repeated hyphens, like `/weather/wien---`, was a page of its own: the hyphens became spaces in the city's name, and the page named itself as its canonical address. Such an address now moves permanently (308) to the one address, `/weather/wien`. The same for capital letters and spaces: `/weather/Wien` and `/weather/new%20york` move to `/weather/wien` and `/weather/new-york`.
- An address with nothing in it (`/weather/---`) or one that cannot be read answers "not found".
- The move happens before a forecast is asked for, so such addresses no longer cost a forecast build.
- Summit and airport pages were checked: they take only an exact id or code and answer "not found" for a stray hyphen, so nothing changes there.
- Open-Meteo: no new request; fewer for addresses that now move.

### Changed: a hike can be planned without notifications
- In the app, "Plan a hike" works without notifications, for someone who only wants the "Next hike" widget. The plan then stays on the phone (nothing goes to the server) and shows in the Mountains tab and in the widget; the plan screen says in one line that hike alerts need notifications, with "Turn on" beside it (owner, 22 November). Turning them on, there or in More, moves the phone's plans to the server, so they get their alerts.
- A plan kept on the phone is deleted after its day, like the server's; switching notifications off in More leaves the phone's own plans in place.
- With notifications on, nothing changes. A plan kept on the phone shows a calendar tick instead of the bell, since no alert comes for it; with alerts off the buttons say "Plan for Saturday" with a calendar instead of "Remind me for Saturday" with the bell. In all 13 languages.

### Changed: the app opens on the tab used last
- A hiker who closed the app on a peak or a route starts the next time on that peak or route, not on a city. Forecast and Hiking count as the tab used last; More does not. A city link still opens its city.
- The start page stays out of sight on the way there and asks for no forecast; on a slow connection its small loader shows meanwhile.

## 2026-11-22

### Fixed: the More page's title in your language
- The browser tab of the More page says "Mehr · MetaBlend" in German, and its own word in each of the 13 languages; it said "More · MetaBlend" in every language (owner, 22 November).

### Changed: the rain alerts prompt asks for what it says
- "Turn on" in the app's rain prompt switches on rain alerts only. Storm, severe weather and heat stay off until you turn them on in the notification settings.
- The prompt names the place that is open and registers that place, not the one you looked at most.
- When you are offline, the line under the place's name says "Showing last known forecast. You are offline" in grey, with the offline icon in the warning colour; the box above the page is gone, so nothing moves down and the prompt no longer slips under the tab bar (owner, 22 November).
- In Spanish, Portuguese, Japanese and Korean that line is shorter ("Last known forecast. You are offline", as in the other languages), so it fits one line on a small phone; a summit page's note when the weather source is down opens with the same words.

### Fixed: colours that did not read in the light theme
- The aviation page's warning boxes keep their red or amber, now on a pale tint with dark text; they were a dark box with pale text on the white page.
- A saved peak's star button is a light grey pill with dark text, like the other chosen buttons; it was a dark block.
- On a summit page on a wide screen, the week sits in a white card like the rest of the page; it was a dark card. In the dark theme the card is the same glass as the other cards now.
- The week's best day and a peak's summit window, the Planner's best months and "Turn on" in the rain alerts prompt read in a deeper gold in the light theme; the gold on its pale tint was too faint. The dark theme does not change.
- The testers form's focus ring and tick box are dark instead of bright green, and a route row's hover is a light grey instead of a dark one.
- A new test checks that every colour class and colour token the app uses has a light-theme value that reads (4.5:1 for text, 3:1 for a focus mark), so a colour new to the code cannot ship without one again (owner, 22 November, after Build's fix of the More pickers).

### Fixed: notifications show as on only once the server has the phone
- In the app, the rain prompt's "Turn on" now says "That didn't work" in the reader's language when turning notifications on fails (no push token from Android or Apple, or the server refused), and stays, so it can be tried again. It says "Done" only once the rain alerts and the city are saved too. Before, it went away without a word and never asked again. A refused permission still ends it.
- The notification settings already showed "on" only with the server's answer; a test now holds that.
- The device checklist (mobile/README.md): a new worktree or clone needs google-services.json in mobile/android/app/ before an Android build, or push silently does not work (the A52 build of 22 November).
- Nothing changes on the server. Open-Meteo: no change.

### Fixed: the weather feedback answers in your language
- After "Send feedback", the panel said what the server answered in English ("You have already submitted feedback for this city in the last hour.", "Thank you! Weights updated."), in every language. It now shows a translated message for each answer: thanks, the weights updated, already sent this hour, sunny at night, a temperature far off the forecast, a value to check, or not sent. In all 13 languages; the server's answers are unchanged (owner, 22 November).

### Changed: gold marks one thing per screen, the answer
- Gold now marks only each screen's main answer: the consensus temperature (and its line over the day), the week's best day, a peak's summit window, a route's favourable start (or its next favourable day), the source trusted most in Rankings, the best months in the Planner, and on the Mountains tab the first favourable window on a saved peak. A screen without an answer keeps gold for its one main button only. The logo stays gold (UX review X3, owner 20 November).
- Everything else is neutral: selected tabs, chips, toggles and the current tab in the tab bar get a plain highlight; section labels are grey; links are underlined in the text colour; the hiking caution keeps the warning colour with a warning sign. A dry day's headline is no longer green and "no window" no longer blue: without an answer the card is neutral.
- On a route's map the route itself stays gold, as a map element, now with a thin dark edge so it stands out on light rock and on green forest alike.
- Confirmations keep the status green: "Thank you" after sending feedback and "Updated just now" after a refresh.

### Fixed: on Android 14 and older the app runs behind the status bar and the navigation bar, as on iPhone
- On Android 14 and older (the A52) the status bar was a grey band above the app, and the tab bar sat on a grey navigation bar with its labels pushed down: the page was kept clear of the bars twice, once by the system and once by its own spacing.
- The app now draws edge to edge on every Android version: the app background (Slate in dark, the light background in light) runs behind both bars, the status bar icons are light on dark and dark on light, and the page and tab bar keep clear of the bars once.
- Android 15 and newer already drew it this way; nothing changes there. Gesture and 3-button navigation alike.
- Native app only (a new Android build); the website does not change. Open-Meteo: no change.

### Fixed: in the light theme the chosen temperature unit and appearance in More are readable again
- Since 20 November the chosen button ("°C", "Light") was dark grey with dark text in the light theme, almost unreadable, on the website and in the app alike.
- Now it is a light grey pill with the dark text, the light theme's match of the grey pill in dark. Dark theme unchanged.
- Website and app (the app shows the website): one style rule, no native build. Open-Meteo: no change.

### Fixed: planning a hike after a new app build no longer answers "Unknown device"
- In the app, "Plan a hike" on a phone whose notifications are on answered "Unknown device", in English whatever the language, when the server no longer knew the phone: after a new app build replaced the old one (Apple then refuses the old token and the server lets the phone go), or after the app lost its key. The phone now registers again by itself and the plan goes through, as turning notifications off and on did by hand.
- Only a phone whose notifications are on in the app: one switched off in More stays off.
- No server or error text shows on the plan screen or in the notification settings any more; if something still fails, the translated "That didn't work" message shows, in all 13 languages.
- Nothing changes on the server: the same registration address, its limits and token checks as before.
- Open-Meteo: no change.

### Fixed: two texts in the next native build (iPhone and Android)
- A widget that could not refresh shows when its stored answer was fetched; when that was on an earlier day, it now shows the date too ("Nov 19, 5:27 PM" instead of "5:27 PM"), so an answer from last night does not read as today's after midnight. An answer from today keeps the bare time. On Android the date appears with the next refresh attempt, at most 30 minutes after midnight; the iPhone city widget switches at the hour (code audit, owner 2026-11-20).
- The German text of the iPhone's location question no longer has a dash: "Wird verwendet, um Berggipfel in deiner Nähe zu finden, nur während du MetaBlend nutzt." A test now keeps dashes out of every app text outside the language packs (iPhone permission texts and widget catalog, Android strings).

### Changed: the home-screen widgets' new look (next native build, iPhone and Android)
- The widgets follow the phone's appearance: Slate in dark mode with the sun's faint gold sheen, white in light mode. The blue "living sky" and the Style setting (Living sky / System) are gone on both platforms (docs/widgets-spec.md, approved 2026-11-16).
- The app icon chosen under More gives the widgets its theme when it is Mono, Winter or Sky; every other icon keeps the default. Winter has its snow specks and a snow band, Sky its evening gradient and two clouds.
- The website's drawn icons replace the emoji (sun, moon, cloud, rain, snow, storm, fog, the peak, wind, rain drop, storm risk), each in its theme colour: gold only on the sun, green only on a favourable window.
- The hike widget is aligned to the top, and a window carries its words ("Summit window") above it, so its colour is never the only sign. A day with no favourable window shows the sentence alone; a day beyond tomorrow shows no window block.
- Rain and wind sit in their own row in the medium and large city widgets, read from the new fields of /api/app-widget (feat/widget-data, which must be live before this build ships).
- Every drawn icon has a spoken label for VoiceOver and TalkBack, in the app's own words in all 13 languages (owner, 2026-11-16): the weather drawing reads as its condition ("Partly cloudy"), the drop and the wind with their values ("Rain 32%", "Wind 3 km/h"), each value once, the storm row as its text ("Storm risk: low"), the peak as "Summit". Under the emoji, screen readers had read the emoji's name. The city widget's drawing stays silent when the line under it says the same words, so the condition is read once ("Lienz, 7°, Partly cloudy"); with a rain nowcast or a later hour's rain in that line it keeps its label (owner, 2026-11-16).
- Every widget text and the Android settings screen are in all 13 languages (only 5 had them). The offline message loses its dash: "No connection. Tap to open MetaBlend." The Android hike widget no longer opens an empty settings screen.
- The iPhone widgets' background scenery (snow specks, snow band, clouds, the sheen) is silent for VoiceOver; an unlabelled picture would have been read by its file name. Android's scenery was already silent.
- For checking the spoken labels without an iPhone: debug-only Xcode previews of each widget layout at its iPhone size (the Simulator shows a widget on the home screen as one closed element). Release builds do not contain them.
- One script makes the native colours, texts, icons and scenery from the spec and its drawings (scripts/brand/widget-native.mjs); a test holds both apps to the same words in all 13 languages, with no dash.

### Changed: the app opens on the forecast, not on the search
- In the app, a returning user's start page opens at the place and its forecast: the search field, its three buttons and the saved and recent places open with a tap on the place's name ("Vienna, Austria" with a small arrow) and close again once a place is picked. An error or the compare mode keeps them open. The tagline under the logo shows on the first start only. The website keeps its search in view. In all 13 languages.
- The place's name is a button only where the search folds away (the app, a returning user); there a screen reader hears "Vienna, Austria, Change place" and whether the search is open, also when an error or compare keeps it open. On the website and at a first start the name stays plain text, as before.

### Fixed: the app icon option is back in the app builds from before 10 November, and stands among the settings again
- TestFlight build 3 (version 1.0) shows its app icon option again: Automatic, Light, Dark and Sky on iPhone (Sky, Light and Dark on Android builds of that time), with their own previews and the hint "Automatic follows light and dark mode." The eleven icons of 10 November had hidden the option for every build made before them, because those builds do not list their icons; now the website offers such a build the icons it was built with. Builds from 10 November on keep all eleven. In all 13 languages.
- In the app (iPhone and Android), More → App-Symbol stands right after the notification settings again. Since the deploy of 22 November it stood at the very end, below the legal links. Nothing else changes; the website has no icon option.
- Review rule: a website change must keep working with the previous app build (owner, 22 November; in the project's review checklist).

### Fixed: two things a German phone showed
- The cities to try name themselves in the reader's language ("Wien", "Tokio") instead of always in English, on the first start and under a place that was not found.
- The sentence about how far the sources agree keeps a range like "0-2°" on one line instead of breaking it at the hyphen.

### Changed: your places take one row, and a search always answers
- Saved and recent places stand in one row that scrolls sideways, saved first with a star, instead of two rows that pushed the forecast down. A saved place is as big as a recent one and has its own × to remove it. After an ×, keyboard focus moves to the × now in that place, or to the search field when the row is empty, for saved places too. A saved place goes with one tap, and for six seconds a toast "Removed from saved places." offers Undo, which puts it back where it stood (owner, 22 November).
- After a search the field shows the place as the title names it ("Buon Ma Thuot" when "Buôn Ma Thuột" was typed).
- When nothing matches, the suggestions say "No place found. Check the spelling or try a town nearby." instead of vanishing, and a place that was not found offers cities to try under the message. In all 13 languages.

### Changed: the rain prompt stands where it is seen
- "Get a heads-up before rain in Vienna?" now appears right under the headline card of the tab on screen instead of two screens down between the rain radar and the sources. Its close button is 44 px and a screen reader calls it "Not now" instead of "×". In all 13 languages.
- The close button keeps its 44 px width beside a long place name; at 320 px it shrank to 31 px in German with "Klosterneuburg".
- On Today it stands below the official weather warnings, which come first (owner, 22 November).
- "Turn on" is the quiet main button, the surface with a hairline and gold text, in both themes; in the light theme it was a pale gold block, the look of the screen's one answer.

### Added: a first-time hiker sees three peaks with today's summit window
- In the app, the Hiking tab of a phone with no saved or recently opened peak shows "Popular peaks": Großglockner, Zugspitze and the Drei Zinnen, each with today's favourable summit window from its summit page's stored forecast. They give way to My peaks once a peak is opened. In all 13 languages.
- Only a phone with no saved or recent peak asks for them. The names show at once, the windows as they arrive; a peak whose summit page has no kept forecast (none younger than 24 hours) is left out.
- Open-Meteo: no new request. The phone asks `/api/hike?...&stored=only`, which answers only from the forecast the summit pages keep in the database and never asks Open-Meteo, or 404 when none is kept (owner, 22 November; the plain address would have made a cold copy again, 5.1 weighted calls a peak, as the review found). Its answer is cached 10 minutes.

### Changed: the notification settings look like settings
- The notification switches are no longer bright green: they take the text colour, as every toggle does now (green is for status), and each row is big enough for a thumb. "Change" beside the home city is a plain underlined word and the city field's outline turns grey, not the accent colour, when it is in use (owner, 22 November).
- Without a home city, the settings show the city search at once with a hint ("Search a city") instead of a dash, "Change" and an empty field. In all 13 languages.

### Fixed: the nightly scoring compares a reading with the measurement of its own hour
- Nothing a visitor sees changes at once. The sources' weights now learn from a fair comparison.
- Every night each source's last stored temperature of a place was scored against the mean of the whole day. On 20 November in Lienz a reading of 4° at 15:00 was 5° off that day's mean of -1° and would have been marked down, though 4.2° was measured at that hour. Now each reading is scored against the measured temperature of the hour it was read, with the thresholds of a same-moment comparison.
- What it costs: Visual Crossing counts a day asked with its hours as 24 records, not 1 (seen in its own answer). Its free plan has 1,000 a day for the live forecasts and this run together, and a live forecast costs 1 (measured). The forecasts come first: the night takes what the forecasts of the last 24 hours leave, less a reserve of 150, and never more than 720. In the week to 21 November the forecasts asked between 199 and 447 times on a full day, so a night scores between 16 and 27 places, where it scored 50. The job's summary says its budget, the forecasts it counted, the records it used and how many places it did not reach.
- Not changed: the job still runs at 06:00 UTC, when yesterday is not over on the American west coast; readings stored there after that hour are not scored.

### Changed: only main and merge branches are built at Vercel
- Nothing a visitor sees changes.
- A push of a feature, ux or docs branch no longer starts a Vercel build (`vercel.json`, `git.deploymentEnabled` off for every branch prefix this repository has used). Since 21 November those branches stay on the owner's PC anyway; this is the net for a push by mistake. Of this billing cycle's 486 deployments, 324 were builds of such branches.
- A branch with a new prefix would still build: add the prefix to the list.
- Open-Meteo: no change.

### Added: the shadow run keeps what the app shows on a summit, and the day's weights
- Nothing a visitor sees changes. Both are for the weighting report of 5 December.
- Each hourly summit row of the shadow run now holds the temperature the app's peak view shows for that hour (the same blend, the same weights), so the report can score it. Rows before this deploy have none.
- The nightly job keeps the weights of the day, one row per region, in a new table, `weights_daily`. Needs `supabase/weights-daily.sql` on dev and then production; without it the job runs as before and keeps nothing.
- Database: the summit value fills a column that stood empty (5 summits an hour); the weights are about 7 rows and 5 KB a day, about 0.15 MB a month.
- Open-Meteo: no new request. One more database read per hourly run and one read and one write per night.

### Fixed: the weather word is never cut off
- On a narrow phone the weather word beside the big temperature lost its end in French, Spanish, Italian, Polish and Portuguese ("Partiellement nuag..."). A long word now wraps onto a second line.

### Fixed: two accessibility misses
- In "How is the weather where you are?" a screen reader now names the Condition and temperature fields; their labels were not tied to them.
- In the light theme the red of error messages is a little darker, so it reads clearly on its pink box (5.5:1, it was 4.2:1).

### Changed: the week list shows that a day opens
- The line that explains the agreement dots now stands above the week list instead of under it, and every day that has hours ends in a chevron that turns while the day is open.

### Changed: a summit page built during an outage says so
- When the weather source did not answer and a summit page was built from the last good forecast, it now says "Showing last known forecast. The weather source is not answering right now." above the summit window, in the look of the start page's offline line. Before, only an older "As of" time told. In all 13 languages.

### Changed: the More tab is sorted
- Tools, Help and Legal are three groups instead of one list of eight rows, and each tool says what it is ("Planner: the best months for a trip", "Aviation: METAR and TAF, in English"). Support joins Send feedback under Help.
- In the app, notifications come right after the language, unit and appearance settings; the app icons come last instead of a screen-tall grid above them.
- The unit and appearance pickers show the choice in a neutral grey, not in gold. In all 13 languages.

### Changed: the rain radar says when and what
- The radar picture shows its time on the map ("Radar 00:10") and a legend under it: light, moderate and heavy rain in the radar's own colours.
- The maps look like the rest of the app: zoom buttons in the theme's colours, a plain dot for the place instead of the bright blue pin, and on the radar one credit line instead of a credit box over the map. The heatmap's credit drops the optional "Leaflet" prefix. In all 13 languages.

### Changed: a summit page's week fits a phone
- On a phone the 7-day summit forecast shows the app's compact Week rows with one legend, the rain chance included, instead of a block per day repeating five labels. From tablet width up the table stays.

### Changed: My routes tells routes apart
- Each saved route shows a second line under its name with the route screen's own figures: "5.9 km · ↑≈997 m · there and back". They are worked out on the phone, with no request.

### Changed: the last emoji leave the screens
- A weather warning's level shows as one to three drawn triangles beside its word, in the warning strip and the warning card. Phones drew the typed sign as a coloured emoji.
- The planned hikes under More, Notifications no longer start with a mountain emoji.
- 18 texts no screen used any more are gone from all 13 languages: the old start page's emoji titles and the welcome texts the first start replaced.

### Changed: planned hikes show where they are made
- A peak or route with a planned hike says "Planned for Saturday" above the Plan button, with Cancel plan next to it. The day already planned is not offered again.
- The Hiking tab lists the planned hikes at the top, each opening its peak. They were only under More, Notifications. In all 13 languages.
- The list is read once per app start, and only with notifications on; More, Notifications and the peaks show the same list.

### Changed: the route screen
- The map's credit is a line under the map instead of a box over a fifth of it; every name and licence stays, and it names the layer that is shown.
- A stage past the favourable limit says why ("rain possible, 30%") and shows the rain icon when rain is the reason, on a calmer tint.
- Save and Plan stand beside the route's title instead of after the whole table, 44 px each, Save as a bookmark. Plan is neutral like Save, on the route and on the peak: gold stays with the favourable start.
- Plan names the day already picked on the route ("Remind me for Sunday") instead of asking "Which day?" again; for today, which cannot be planned, the usual day choice stays. In all 13 languages. Under that button stands what a plan brings, until the plan is made.

### Changed: a peak's routes say where they start
- Each route under a peak shows its start: "Start at 2801 m", or "From Lucknerhaus, 1918 m" where OpenStreetMap names the place. A route without a name reads "Unnamed marked route".
- One line under the list tells the two grade scales apart: routes on the SAC hiking scale (T1-T6), the peak on the SAC alpine scale (L-EX). In all 13 languages.

### Changed: a tap on a peak or a route answers at once
- In the app's mountain section, a peak or a route opens the moment it is tapped, with its name on screen while its forecast loads. On a poor line the screen waited for the server first (about 0.7 s; a route's title came after 2 s).
- A route opened from a peak's list is taken from that list, so its title and map show at once.

### Changed: the website's header on a phone is one row
- On a phone the website's header is now the logo and a Menu button. The menu holds the five pages as rows big enough for a thumb, and the unit, theme and language settings. It took three rows before any weather. From laptop width up the header is unchanged. In all 13 languages.

### Changed: every button is big enough for a thumb
- On a touch screen every button, tab, picker and chip is now at least 44 px high, as the Recent chips already were: the range tabs, the pace and day choices on a route, the pickers under More, Live with all models on the summit pages, the summit chips on the mountain list and the map's zoom buttons among them. Small text links in running text stay as they are.

### Changed: the mountain section has one name
- The app's tab, the website's menu and the section's page title now all say "Mountains" (German "Berge"), the word the footer already used. They said "Hiking" and "Mountain weather". In all 13 languages; the tester page and the notes for App Review name the tab the same way.
- Kept as they are: "a hike", "Plan a hike" and "Hike alerts" (the activity, not the section), and the search titles of the pages. The device checklist and docs/how-it-works.md name the tab "Mountains" too (owner kept the name, 2026-11-21).

### Changed: the caption of store screen 3 (owner 2026-11-21)
- App Store and Google Play, screen 3: "195 peaks, from famous to nearby", German "195 Gipfel, von berühmt bis um die Ecke", the other 11 languages in the same spirit (store/captions.json). "Popular peaks" now stands above "Near you" on that screen, so "nearest first" no longer fits.
- The pictures follow at the store run of 28 November; the store texts are unchanged.

### Changed: the store descriptions' mountain block (for the final store text check before 30 November)
- App Store and Google Play, all 13 languages: the block's heading is the tab's name, "Mountains" (German "Berge"; it said "Mountains and hiking", "Berge und Wandern"), since the owner kept that name on 2026-11-21.
- The peak line says "from famous to nearby" (German "von berühmt bis um die Ecke"), the words of store screen 3's caption, instead of "the nearest first"; "Popular peaks" now stands above "Near you". It drops "worldwide", which the summit line above it already says.
- Spanish: "Rutas de senderismo señalizadas", so the Google Play listing still holds the word people search for.

## 2026-11-21

### Added: the database's size is measured every night, and has a health address of its own
- Nothing a visitor sees changes.
- The database's plan holds 500 MB; past that the project is switched to read-only. It stood at 274.7 MB on 30 October and 348 MB on 20 November, and nothing reported it.
- The nightly job (05:00 UTC) reads the size and writes it into its summary (`databaseMb` in the job log), so the growth per day can be read there.
- New address `/api/health/db`: 200 below 400 MB, 503 from 400 MB on and when the size cannot be read. Its answer holds the size in MB, the two limits and the time, nothing else; it is kept a minute per server and never cached outside. A second outside monitor asks it.
- The main health check `/api/health` does not know the size, on purpose (owner, 20 November): a main check that fails for it spoils the uptime figures and can set off the deploy guard and a rollback.
- Needs `supabase/database-size.sql` (one small function, not callable by the public roles); run on dev and production on 20 November.
- Open-Meteo: no change.

### Changed: Visual Crossing's temperature is shown again in the list of sources
- The Sources panel lists Visual Crossing's temperature, its distance from the blend and its share like every other source, where it said "Value not shown (licence)" since 7 November. Website and app.
- Why now: the owner read Visual Crossing's attribution page and its free-plan page on 20 November. The value may be shown when the credit stands near it. It does: "Weather data provided by Visual Crossing Weather", linked, is the credit line right under that list. The passages are on file word for word in `docs/source-licences.md`.
- What leaves our server of Visual Crossing: that one temperature, in the forecast answer. Its feels-like, rain, wind and condition words do not. The landing page's example names it without a value, since no credit stands beside that example.
- The line "Value not shown (licence)" leaves all 13 languages.
### Fixed: after midnight the hike widget shows each day its own summit window
- A planned hike's widget, read at night from a summit forecast made before midnight, showed "No daylight left today" for the new day and gave the day after it the new day's window, in green. Each window now stays with its own day. A day the stored forecast has no window for shows the day's weather without a verdict until the forecast is renewed (at most about two hours).
- Server only: the widgets on the phones need no update.
### Fixed: in the app, a peak's "Today" is the reader's day, not the day the forecast was made
- When a summit forecast was kept through an outage, or made before midnight and opened after it, the app's peak view called the day before "Today" and showed what was left of that day's window. The summit pages were corrected for this on 17 November; the app's view was not.
- Today and Tomorrow now go by the day it is at the summit. Each day shows its own window; the Week tab starts at today. After midnight the peak opens on Today with its window, where it opened on the day after.
- A phone set to a date the forecast does not cover is not believed: the forecast is then shown as it is.
### Fixed: no server code in the browser's part of a peak
- Nothing a visitor sees changes. Opening a peak downloaded code the browser never needs: the Open-Meteo gate, the database client and the error log came along with one small helper. Nothing leaked (the browser only ever has the public key and every table is closed to it), but it was weight for every visitor and one wrong grant away from a real problem.
- The two weather-code tables moved to a file without imports (`lib/weather-codes.js`); the server's callers find them where they were.
- A new test walks the imports of every client file and fails when one reaches the database client, the error log, the job log or the Open-Meteo gate.
### Fixed: GeoSphere no longer says "Clear" whenever it is dry
- In Austria on an overcast or foggy dry day, the main condition no longer gets a "clear" vote from GeoSphere. Its analysis has no cloud value, so a dry hour said nothing about the sky and was still reported as "Clear". It is now "Dry", which is no kind of sky and gives no vote.
- GeoSphere still counts as a source that reports no rain: the line "n of m sources report rain" and the rain share keep their totals.
- Golden test: two entries changed by hand, GeoSphere's condition in the answer and in its stored row ("Clear" to "Dry"). The blend, the rain share and every other value are unchanged.
### Fixed: "feels like" is no longer pulled towards the air temperature
- On a cold windy day the "feels like" under the temperature was too mild: sources that give no such value were counted with their air temperature.
- Now only the sources that give a feels-like count, and what they add to or take from their own temperature is put on the blended temperature. One source at -2 that feels like -10 beside one at -2 without the value: the page said -6, it now says -10.
- When no source has the value, the line shows the air temperature, as before.
- Golden test, every difference: the blend's feels-like 4 to 3.8 (and the same in its stored row), MET Norway's and GeoSphere's own feels-like from their air temperature to none. The temperature, the order of the sources and every other value are unchanged.
### Added: the height model's notice in the list of sources on /terms
- Since 19 November a hiking route's ascent, walking time and height profile are made from the Copernicus height model (GLO-90). Its notice was missing where the public can read it. It now stands in the list of sources on /terms in all 13 languages, in its licence's own words: "produced using Copernicus WorldDEM™-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved", followed by what it is used for in the page's language and by the sentence the licence asks to stand with it: "The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM™-90".
- The wording was read on 21 November in the licence itself (Licence for the use of the Copernicus WorldDEM™-90, Article 6) and is on file in `docs/source-licences.md`; `docs/how-it-works.md` no longer says that no heights are published.
- Open-Meteo: no change.

### Fixed: every limit counts an IPv6 line as one address, and the site's own readers count for their visitor
- Nothing a visitor sees changes.
- The per-minute limits of every address of the site counted each IPv6 address singly. An IPv6 line is a block of addresses whose owner can ask from any of them, so those limits meant little to anyone with IPv6. The line is now the key everywhere (the kept answers counted this way since 14 November).
- The widget feed and the share card ask our own forecast addresses with the server's key. Counted as the site's own, all their visitors shared one count. They now pass on the address of the visitor who asked, and what is counted by address (stored forecasts, new places, kept answers) is counted for that visitor. The header is read only together with the server's key (both points from the automated security review of 20 November).

### Fixed: a made-up address can never count as the site's own jobs
- Nothing a visitor sees changes.
- Limits that count by visitor address give the site's own jobs a count of their own, under a fixed name. The address comes from a request header, which the platform writes on Vercel. A value in it that is no address now counts under one fixed name of its own and can never equal the jobs' name (found by the automated security review of 20 November).
- Open-Meteo: no change.

### Changed: a place nobody asked for before is budgeted at Open-Meteo
- For a visitor: a place we have no climate table for yet may show its outlook without the comparison with the normal for a day or more, and the planner may answer "The climate figures for this place are not ready yet. Please try again tomorrow." (in all 13 languages) where it tried to fetch them at once. A place that has its table is not touched.
- Why: such a place costs one 10-year archive request, about 104 weighted calls. About 86 new places in a day used up the whole day's 10,000 at Open-Meteo, for every visitor and every source that comes from there. Nothing limited it.
- The limits: all new places together 2,100 weighted calls a day (about 20 places; `OPEN_METEO_CLIMATE_CALLS` changes it), read from our own request counter; and five new places per address and day, counted in memory per server copy. The site's own jobs count against the day's budget only. A refused place borrows the table of a kept place within 25 km and 300 m of height where there is one, as before, and gets its own on a later day. A script the owner runs (the prefill) is not budgeted.
- Open-Meteo: new places 20 requests and 2,100 weighted calls a day at most, where there was no limit (18 November: 5 requests, 522 weighted calls; 19 November: 1 and 104).

### Changed: one address fills the database with at most 100 forecasts a day
- For a visitor nothing changes: every forecast is answered as before.
- Every forecast our server has to build writes about 20 rows for the scoring and one for the feed. One address may have 100 such forecasts written in a day; beyond that its forecasts are still answered and nothing is written for them. Counted in memory per server copy and forgotten after a day. The site's own readers (widget feed, share card, alert run) share a count of 1,000.
- Why: the database's plan holds 500 MB and stood at 348 MB on 20 November; one address asking for a new town 40 times a minute wrote about 0.4 MB a minute.
- Open-Meteo: no change.

### Changed: the privacy notice, two sentences (German first, then the 12 translations)
- "Technical data": our server counts the requests from an IP address in memory "for at most one day at a time"; it said "one hour". Two counts of this deploy run for a day (new places per address, stored forecasts per address); every other count still runs a minute or an hour. The address is still not stored.
- "What stays on your device": saved and recently opened peaks, with the summit window of the forecast last viewed, join the list. They are kept in the browser's storage, not in cookies, so they do not reach our server.
- `lib/legal-pages.test.js` pins both sentences word for word in all 13 languages.

### Changed: notifications carry no emoji
- The alerts for rain, thunderstorms, severe weather, official warnings and heat, the warning line of a hike alert and the test message no longer carry an emoji, in all 13 languages (owner, 20 November). Each phone drew them its own way, and a screen reader read them out.
- A planned hike's alert is titled "Hike: Großglockner" ("Tour: Großglockner" in German, each language's own word), where it was a mountain sign and the name alone.
- The morning briefing on a hot day is titled like the heat alert ("Hot day in Vienna"), where it had a thermometer in front of "Vienna today". The heat is said in words.
- Open-Meteo: no change.

### Added: privacy manifests for the iPhone app and its widget extension
- Nothing changes on metablend.app or in an installed app. Ships with the next native build (the submission of 3 December).
- Apple asks an app that uses UserDefaults to say why, in a `PrivacyInfo.xcprivacy` file, in the app and in every extension that uses it. The app now declares its own settings (reason `CA92.1`) and the app group it shares with the widgets (`1C8F.1`); the widget extension declares the app group (`1C8F.1`). Neither declares tracking. The app's file names the six data types of the App Privacy form (`store/compliance.md`), linked or not as there.
- The app's file is added to the App target in the Xcode project; the widgets' file lies in the folder the extension is synchronised with. Written on Windows and not compiled: the first Xcode build is the test, and `docs/launch-checklist.md` says what to look at in Xcode.
- `lib/privacy-manifest.test.js` (6 tests, 5 of them seen failing before the files existed) holds the two files, the project file and the form's data types together.

### Changed: the app's first screen shows the product, not a pitch
- After "Continue", the app with no place of its own shows the location card, the search field with "Try a city" right under it, a line to the mountains ("Going up a mountain? Summit weather for 195 peaks") and the example forecast for Vienna, marked as an example. The headline, the sparkle icon and the three feature cards are gone.
- "Use my location" is offered once: the location button under the search field steps aside while the card offers the same.
- A returning app user no longer sees the example forecast and Try a city for a moment before their own place opens: the app marks its returning users before the first frame, as the website does, and they see the small loader instead.

### Changed: the buttons around the search field say what they do (tester's three points)
- On a phone the three buttons under the search field carry a word: "Location", "Compare" and "Save" ("Saved" once the place is saved), in all 13 languages. Compare has a new icon, two columns, instead of the swap arrows.
- Beside the place name only refresh and share remain, each 44 px, a size a thumb hits. Embed left that row: in the app it is gone (a code for another website is of no use there), on the website it is a fold of its own after Sources and Feedback.
- Recent places hold each place once: two spellings of one town ("Buôn Ma Thuột", "Buon Ma Thuot") count as one, and lists saved before clean themselves up when read. The same town in two languages ("Wien", "Vienna") can still stand twice.

### Changed: the app's offline screen looks like the app and speaks the phone's language
- When the app starts without a connection, its screen now uses the app's type and two-colour logo instead of a typewriter face, follows the phone's light or dark appearance, and says "No connection. MetaBlend needs the internet to show the forecast." in the phone's language, in all 13 of the app's languages (English and German only until now). The Retry button is a 44 px target and the one gold thing on the screen.
- The screen ships inside the app, so phones get it with the next native build.

### Changed: no emoji in the interface, no dashes on the aviation pages
- The region buttons under Rankings lose their flags and globes, and the weather choices in Feedback their weather emoji ("Sunny" instead of "☀️ Sunny"), in all 13 languages.
- Under More, an empty list of planned hikes now says "No planned hikes. Open a peak and tap “Plan a hike”." instead of showing a bell emoji.
- The warning before a day where the models split by more than 4°, the app's rain and thunderstorm warning and the airport page's "Significant weather" use the app's own icons instead of ⚠, ⛈ and 🌧 as text.
- The aviation pages use full stops and commas instead of dashes, and say "not reported" where a value is missing instead of a lone dash. A report without a weather group says "none reported" under Weather: in a METAR that usually means no significant weather, but an automatic station with its weather sensor out reports none either.

### Changed: the way back at the top of a page is a real target and names where it goes
- The back link at the top of Rankings, Heatmap, Planner, Aviation, an airport, the legal pages, a peak and a route is now 44 px high instead of a 20 px line of text, easier to hit with a thumb.
- It names where it leads: in the app, the pages opened from More lead back to More and say "More" (they led to the forecast and said "Back"); an airport says "Aviation"; a peak says "Hiking".
- A route opened from a peak says the peak's name ("Großglockner") instead of "All peaks"; an imported route says "Hiking".

### Changed: Plan a hike says what it does, and a removed route can be brought back
- Plan a hike now says what a plan brings before a day is picked: "The summit window comes the evening before at 18:00, or at 06:00 on the day." Until now that sentence came only after the choice. The day buttons are 44 px high.
- Removing a route under My routes no longer happens at once: the row goes, "Route removed." with Undo stands in its place for a few seconds, and only then is the route deleted. The bin is a 44 px target.

### Added: save a peak, and the peaks you opened stay one tap away
- A star beside a peak's name keeps it under "My peaks" at the top of the Hiking tab; the peaks opened lately stand under "Recently opened". Kept on the phone, up to 12 saved and 5 recent, in all 13 languages.
- Each row shows the peak's next favourable summit window from the last forecast you looked at, with the time that forecast was made, while it still speaks of today or tomorrow. A favourable window is in the accent colour; a window judged without storm data says so in the warning colour; no window stays plain. The Hiking tab makes no forecast request of its own for these rows; a tap opens the peak with a fresh forecast.

### Changed: when a forecast cannot be loaded, the box offers Try again and knows "offline"
- The red box on the start page now has a Try again button (44 px) that loads the same place again.
- Without a connection and with no forecast stored for the place, it says so: "You are offline. No forecast is stored for this place yet." instead of "The forecast could not be loaded.", in all 13 languages. A place with a stored forecast still shows it with the offline banner, as before.

### Changed: the app says what notifications bring before asking for them
- Under "Turn on notifications" the app now lists what can come: "Rain soon, thunderstorms, severe weather, heat, a morning briefing and your planned hikes. You choose which." Until now the list showed only after saying yes. The quiet-hours line follows, in all 13 languages.

### Added: the peak's Week tab says which day works
- The Week tab of a peak now opens with a verdict: "Best day: Saturday, summit window 08:00-13:00", or "No favourable summit window this week". Every day in the list says its window or why it has none ("rain from 08:00"), in all 13 languages.
- Today, tomorrow and the day after get times to the hour; later days say their window as a tendency ("About 09:00-12:00, a tendency") and are the best day only when no nearer day has a window. A day whose storm risk is unknown says so and never beats a day where it is known.

### Added: the summit forecast holds the favourable window of every day of the week
- Nothing a visitor sees changes yet. The peak view's Week tab will use it to say which day has a window (UX review, entry P1; the screen itself follows on a branch of its own).
- `/api/hike` now answers with `windows.days`: one entry `{ date, w, stormUnknown, n }` for every day the forecast covers to its evening. `w` is the same answer `windows.today` and `windows.tomorrow` are (a window, or the reason there is none). `stormUnknown` says that an hour of that day's window has no storm value, so the day is not to be shown as favourable without saying so; a week out fewer models report it. `n` is the fewest models behind an hour of the window.
- A last day whose hours stop before its evening has no entry: a cut-off forecast is not a verdict.
- Open-Meteo: no new request and no new variable. The answer grows by about seven small entries.

## 2026-11-20

### Fixed: only real phones can be registered for alerts, and the alert run always finishes in time
- On a real phone nothing changes. When more than ten new phones switch on notifications from one network within an hour, the next one reads "Too many new phones from this network in an hour. Please try again later." and can try again.
- A push token must have the shape Apple or Google gives it: an iPhone token is hex of 64 to 200 characters, an Android token has FCM's two parts and at most 4,096 characters. Any other text is refused with "Invalid token". All nine phones seen in production since 1 October have these shapes.
- One address may register ten new phones an hour (counted in memory per server copy, an IPv6 line as one address). A phone that is already known registers again at every app start and is not counted.
- The hourly and the quarter-hourly alert run handle phones oldest first and give each part its time within the function's 300 seconds: places until 150 s, planned hikes until 210 s, sending until 270 s. What a run did not reach is counted in its summary (`leftPlaces`, `leftPlans`, `leftSends`), noted in the error log, and tried by the next run. A message that was not sent is not logged as sent.
- Open-Meteo: no new request. Registering a phone asks the database once more than before (is this phone known).

### Changed: a summit page built during an Open-Meteo outage is kept 30 minutes, not six hours
- When Open-Meteo is down, a summit page is built from the peak's last good forecast and says from when it is ("As of ..."). Since 19 November such a page was kept six hours like any other, so it could go on showing the old forecast for hours after Open-Meteo was back. It is now built again after 30 minutes. A normal page keeps its six hours.
- Open-Meteo: no change on a normal day. During an outage a visited summit page asks our forecast address again every 30 minutes (the stored copy's request, three models, 5.1 weighted calls once it reaches Open-Meteo again).
- Behind it: a page is rebuilt at the shortest storage time among its own requests, and that time cannot be set after the answers are in. So when the forecast comes marked as the last good answer, the page asks the same address once more under 30 minutes and uses that answer (lib/hike/summit-fetch.js). Two tests: the request itself, and the page built for real with such an answer, which fails when no request names 30 minutes.
- Seen on the built site, with a stand-in that marks one peak's forecast as the last good answer: that page is served with `s-maxage=1800`, a normal one with `s-maxage=21600`, and the marked page's second request was answered from the copy just fetched (one request reached the forecast address, not two).

### Changed: a peak's route list is kept 30 days before OpenStreetMap is asked again
- The marked routes up a peak are looked up from OpenStreetMap once and then kept. Until now a list counted for a week; it now counts for 30 days (owner, 20 November). Marked routes rarely change, and a public service should be asked as little as possible: the site sent about 16 requests a day to the OpenStreetMap API (125 in eight days), and a peak that is visited every week is now looked up once a month instead of four times.
- The price: a route that really changed (moved, new or removed in OpenStreetMap) shows up to 30 days late, where it was up to 7. The CDN may add up to 8 days, as before. Closures were never read and are not affected.
- A lookup in which one route did not answer is still tried again after one day.
- The nightly cleanup now keeps a list 60 days where it kept 30: 30 days fresh and 30 more as the copy that stands in when OpenStreetMap is down. With the old 30 days it would have deleted a list on the night it became due, and a list waiting for its one-day retry on the night after it was stored. The table is small (204 lists on 19 November).
- The lists loaded on 19 November now count until 19 December.
- Tests: the route is called for real with a list 8, 29 and 31 days old and with a lookup in which a route fails; the cleanup's cut-off is read from its own request (lib/routes-kept.test.js). All four failed before the change.

### Docs: the project skill names the gold rule for main buttons
- Nothing changes on metablend.app.
- The owner's answer of 20 November to the UX review's open question: on a screen without an answer the one main button keeps gold, since it is that screen's one job; tabs, toggles and chips stay neutral. One sentence in the skill's colour rule.

### Added: the UX walk, and the review criteria in the project skill
- Nothing changes on metablend.app.
- `scripts/ux/` holds the tools of the UX review of 20 November: `walk.mjs` walks every screen of a local build in one configuration (view, width, theme, language) and saves pictures and measures (control sizes, names for screen readers, contrast, text sizes, cut-off text, what is gold, response time after a tap); `report-build.mjs` builds a review and its page from one data file; `summary.mjs` lists the measured items. `ONLY=faults` runs the measures against a page of planted faults. The walk writes outside the repository (the system's temp folder).
- The project skill gained the owner's rules of 20 November: gold marks the main answer of a screen and nothing else (selected tabs, toggles and chips get a neutral highlight); the weekend hiker is the main persona, the day decider the second; every animation has its Reduce Motion version; a review measures the answer to a tap (0.4 s), the choices on a first screen, target size and thumb reach, and order by use.

### Tools: route lists and route heights worked out locally
- `scripts/routes/local.mjs` works out the marked routes of featured peaks and their heights on a developer's machine: the routes from Geofabrik extracts read on disk, the heights from Copernicus GLO-90 tiles, and the site's own route finder and height store make the rows. No request to the OpenStreetMap API and none to Open-Meteo. It writes files and stores nothing, so nothing a visitor sees changes.
- Checked on 15 peaks whose list the live site already holds: the same 46 routes, 45 of them the same line point for point. Against the values worked out with Open-Meteo's heights, the ascent differs by 15 m in the median (1.7 %) and the walking time by 7 minutes (1.5 %); the largest difference is on a 64 km trail (5,690 m to 5,371 m of ascent). 21 of the 46 routes show no ascent and no time on the site today and get both.
- Why: 175 featured peaks have no route list yet. Looking them up on the live site would be up to 1,575 requests to the OpenStreetMap API and up to 100 Open-Meteo calls a route.
- A route that leaves its extract (a long-distance trail) is left out and counted, not stored in part.
- `scripts/routes/load.mjs` puts those files into the database: the dev project, or production after the project ref is typed (the owner runs that). It only adds: a peak that has a route list keeps it, heights already stored for a route's line stay as they are, nothing is replaced or deleted, and a second run changes nothing. Only whole lists go in, dated from the day they were read, so the site looks them up again after 30 days, as after its own lookup (the keeping time of a list went from a week to 30 days in this same deploy). A peak with a route its extract cut gets no list from the loader: the site looks it up itself at the first visit and finds the heights of its whole routes stored. The heights stay for good.
- The run for the 175 featured peaks without a list (57 extracts, 18 GB, one download at a time, none refused): 131 have marked routes (530 routes, 462 of them within the 40 km the site lists, all 462 with ascent and walking time, 35,985 heights), 41 have none within a kilometre of the summit, and on 3 every route was cut. 54 routes on 26 peaks leave their extract and were left out.
- Loaded into the dev database first. The local site then answered seven of those peaks from the database, with the files' routes, ascent and walking times, and counted no Open-Meteo request.

### Docs: a setup guide for our own Open-Meteo server at home
- `docs/home-server.md`: step by step for the mini-ITX system (i5-7500, 16 GB, 500 GB NVMe, Ubuntu Server): Docker, the Open-Meteo containers, the 40 data folders and 56 variables the site's requests read today with the download a day and the disk each needs, the Cloudflare tunnel locked with a service token, updates, and what the site does when the server is down. Nothing a visitor sees changes: the site asks the public service until the settings named in the guide are set in Vercel.
- 500 GB is enough either way (about 65 GB for a Europe box, about 125 GB for the world). The limits are the line (131 or 282 GB a day) and the NVMe's rated life (48 or 103 TB written a year).
- `scripts/home-server/check.sh` asks a server the twelve requests the site makes today, twice each, with the answer code and the seconds.
- Decided on 2026-11-19 and written into step 10: before our server answers first, the empty answers for places outside a Europe box are fixed, by a worldwide sync of the global models or by the switch passing an empty answer on to the public service.

## 2026-11-19

### Fixed: a test that stopped passing on 19 November
- Nothing changes on metablend.app. One test read a recorded MET Norway answer that ends on 19 November 2026; from that day on the answer held no hour ahead and the test failed, which stops every push. The test now runs on the recording's own clock (lib/open-meteo-missing.test.js).

### Changed: a summit page reads the avalanche danger when it opens
- The avalanche danger on a summit page is read fresh each time the page opens, from the official bulletins, instead of being kept with the stored page. A bulletin that changed after the page was stored shows its new level at once; until now the stored level stood until the page was rebuilt, and for the first visitor after a quiet spell a stored copy of any age.
- The levels come a moment after the page; the section keeps its place meanwhile, so nothing below it moves.
- When the avalanche source is down or takes longer than 6 seconds, the section says so ("The avalanche danger could not be read just now. The official bulletins have the current level."), in all 13 languages, with the link to the official bulletins. Never an old level.
- A slow avalanche source no longer holds up a summit page being built: after 3 seconds it is built without the danger's room.
- The note under it no longer gives the forecast's time ("As of ..."), which was never the bulletin's. The stored page itself (crawlers, readers without scripts) has the section's heading but no level.
- Open-Meteo: no change. The danger was never an Open-Meteo request; a summit page still makes at most one (three models) when it is built, and none when it opens.
- Behind it: when today's bulletin cannot be read, /api/avalanche says so (`unavailable`) and keeps that answer one minute instead of 30. The danger no longer decides how long a summit page is kept (today every 30 minutes, set by its forecast request, not the 6 hours its code said); that time can now be raised without keeping the danger longer.

### Fixed: the hiking page's teaser on a local server
- Nothing changes on metablend.app. Run locally on another port than 3000, the hiking page asked port 3000 for its teaser all the same and showed "The live summit forecast is taking a break". It now reads the same setting as the summit and city pages (SELF_BASE), so a local check sees the teaser's window.

### Changed: the Czech ALADIN model's credit names its author, and the credit line leads to the licences
- On /terms the credit for the ALADIN model reads "Author: Czech Hydrometeorological Institute (ČHMÚ)" where it said "Source:", and links the data's own address (opendata.chmi.cz, received through Open-Meteo). The licence (CC BY 4.0, linked) and the note that blended data are changed were there already, in all 13 languages. The README carries the same line.
- The credit line under the Sources panel, in the footer and on the app's More screen ends with a new link, "Sources and licences" (13 languages), to the list on /terms. Until now that line named each provider but did not lead to its licence or to the note on changes, which CC BY 4.0 asks for. The link serves every source in the list, not only CHMI.
- `docs/source-licences.md` (new) records CHMI's written confirmation of 18 November 2026 with its two key passages word for word: its open data are under CC BY 4.0, commercial use included, and attribution is the only obligation. CHMI's data folders carry no licence text, so the confirmation is the proof on file.

### Changed: a summit page is really kept six hours
- A summit page was meant to be stored six hours, but it was rebuilt every 30 minutes: a page is rebuilt at the shortest storage time among its own requests, and its forecast request said 30 minutes. That request now says six hours, like the page.
- Why: about nine in ten requests to a summit page found the copy past its 30 minutes and rebuilt it, and each rebuild asks Open-Meteo once (18 November: 474 requests, 2,417 weighted calls, a quarter of the day). About 85 % of those page requests come from crawlers and AI assistants. Replayed on the page requests of 18 and 19 November, six hours gives about 274 rebuilds a day where there were 413, about 700 weighted calls a day less.
- What a reader notices: little. A visit after a gap was answered with the stored copy before as well (about 4 hours old in the median; now about 5). The page says when its forecast was made, the button fetches the live one, and the avalanche danger is read when the page opens.
- Open-Meteo: unchanged at most one request (three models) when a page is built; there are fewer builds.
- Known limit: a page built during an Open-Meteo outage from the peak's last good answer, which is marked with its time, is kept six hours like any other.

## 2026-11-17

### Fixed: a summit page no longer calls yesterday "Today"
- A summit page is stored for hours, and it took "Today" from the stored copy. A page stored in the evening and read after midnight called yesterday "Today" and showed yesterday's favourable window and avalanche danger under it, until it was rebuilt (up to 6 hours later, and once more for the first visitor after that).
- Now the day comes from the reader's clock, in the summit's own time zone: after midnight yesterday's row is gone, the copy's "tomorrow" is today (window and avalanche danger), and a page left open over midnight follows within a minute.
- The stored page itself calls no day "Today" any more: until the browser has read its clock (and for a reader without scripts, or a crawler) every day stands with its weekday or date, and "No daylight left today" is not said.
- The teaser on the hiking page reads the same stored copy and follows the same rule; with a copy from two days ago it shows no window instead of a wrong one.
- What changes on a normal visit: for a moment after loading, the window reads with its weekday ("Summit window Tuesday 10:00-15:00") before it reads "today", and the avalanche danger and the first table row with their dates before "Today".

### Changed: list pages no longer preload the pages they link to
- On the lists of summits, cities and airports a page is now fetched when its link is opened. Until now the browser fetched every linked page as soon as its link scrolled into view, so a page was already there at the tap. Nothing else changes for a visitor.
- Why: a preload of a stored page that is past its storage time rebuilds that page, and a summit page's rebuild asks Open-Meteo. On 16 November one visit of the summit list set off about 90 rebuilds within seconds, Open-Meteo refused 43 of them, and /api/health answered 503 from 14:34 to 14:50 UTC.
- Measured on a local build, each page scrolled from top to bottom: the summit list sent 208 preloads before and 13 after, the city list 64 and 13, the airport list 43 and 13. The 13 that remain are the links of the header and the footer.
- The "more in this region" list on a summit page and the "other cities" list on a city page carry the same setting. They sent no preloads before either (14 before and 14 after, header and footer).
- A test fails when a link list to these pages preloads again (lib/list-preloads.test.js).

### Changed: Exa's crawler and the SEO tools' crawlers are asked to stay out
- robots.txt now asks ExaSearchBot (Exa), AhrefsBot and SemrushBot (with SemrushBot-BA) not to fetch any page. Search engines and OpenAI's search crawler are not affected.
- Why: a stored page that a crawler fetches can cost a rebuild with requests to the weather services. Exa's crawler asked about 145 city pages a day, each rebuild about 21 weighted Open-Meteo calls: roughly 3,000 a day, a fifth of the total (an estimate from the averages of 14 to 16 November). Ahrefs and Semrush crawl for their own SEO tools.
- All three say they obey robots.txt (crawler.exa.ai, ahrefs.com/robot, semrush.com/bot); Exa's crawler reads ours about once a day. It stops new fetches; it does not remove pages from their indexes.

### Changed: the Content Security Policy is enforced
- The policy lists the hosts a page may load from. Since 8 November it only reported, and it has no report address, so a refused request showed in that visitor's browser console and nowhere else. It is now enforced on every page (owner, 2026-11-16): the browser refuses scripts, pictures, frames and requests from hosts that are not on the list in next.config.mjs, form posts to other sites, and plugins. Inline scripts stay allowed, because Next's own start-up code needs them; the policy limits where a page loads from and sends to, it does not stop an injected inline script.
- Checked on metablend.app before: 26 page loads (20 website pages, 4 in the app view, the forecast with the rain radar open, one route page in the app view) asked for nothing the policy refuses. The hosts in use are OpenStreetMap and OpenTopoMap tiles, RainViewer and Plausible, all on the list.
- /widget keeps its exception: other sites may frame it. Every other page carries the same policy and may not be framed.
- The phone layout check now fails when a page it opens asks for something the policy refuses, before a merge and after every deploy. Proved on a build whose policy lacked the OpenTopoMap hosts: the two route checks failed and named the refused map tiles, the other 131 passed.
- After a deploy that changes the policy the app is walked by hand, right after Ready: mobile/README.md, "After a change to the Content Security Policy". Anything refused means rollback.
- On Vercel preview pages the Vercel toolbar no longer loads (its host is not on the list). Production is not affected.

### Added: what the new widgets need from the website (nothing changes in today's app)
- The widgets' feed (`/api/app-widget`) also sends the rain chance and the wind on their own (`now.rain`, `now.wind`) and, for a summit window, its words (`label`: "Summit window", "Gipfelfenster", in all 13 languages), so the next native build shows them without taking text apart and never shows a window by its colour alone. Everything the feed sent before stays, so today's app is unchanged (owner, 2026-11-16; `docs/widgets-spec.md`, section 9).
- The app tells its widgets which look to take: the Mono, Winter or Sky app icon gives them that theme, every other icon the default (`theme` in the widget settings), and switching the icon under More updates them at once.

### Added: the spec for the widgets' new look (nothing changes in the app yet)
- The home-screen widgets get a new look with the next native build: Slate in dark mode and white in light mode, following the phone, with the faint gold sheen of the sun in dark; the Mono, Winter and Sky app icons give the widgets their own theme; the hike widget's layout starts at the top; the website's drawn icons instead of emoji (owner, 2026-11-16). The spec for the build is `docs/widgets-spec.md`, the mockups and their assets are in `store/design/widgets/` (`node scripts/brand/widget-mockups.mjs`).
- The spec also lists every widget text in all 13 languages (the widgets' messages and Android's widget settings speak 5 today) and drops the dash from the offline message.

### Docs: the project skill gains rules from the skill review of 16 November
- Nothing changes for visitors. `.claude/skills/metablend/SKILL.md`: code that needs new SQL waits for the owner's word that it ran on dev and on production; a fault seen on the live site goes to the owner before any diagnosis; several approved branches go out as one deploy; an Open-Meteo request is costed in weighted calls with the plain count beside it; the layout check writes to a file; and a new Tests section (the shared `fetch` fake, what to list before the golden test is rebaselined).

## 2026-11-16

### Fixed: the outlook's nightly check scores the predictions it left waiting
- Nothing changes for visitors. Where the nearest airport reports only by day, a day's check never had its 18 reports and ran out unscored, though the next airport in range reports all night: Rome (Urbe with 9 to 12 reports a day, beside Ciampino with 48), Tokyo, Johannesburg, Cloppenburg. Each check now goes to the nearest airport that has what it needs (`scoreCheck` in lib/outlook/verify.js, with a test).
- A request the airport service does not answer is asked once more at the end of the run, at the same pace and inside the same 180 seconds. On 16 November 5 of 22 test requests came back as 502 or 504 and were answered on the second try minutes later; until now such a request cost both its airports the night. The night's record now counts the second tries and the airports left without an answer (`outlookRetries`, `outlookStationsFailed`).
- The airports are asked in the order of need: the place whose oldest check that can still be scored is nearest to running out comes first (`stationOrder` in lib/outlook/job.js, with a test). A day's check has two nights before it runs out, so what the budget leaves must get its turn the next night. The first night with two requests at a time (16 November) asked 164 of 260 airports in its 180 seconds; the backlog fell from 4,600 to 2,983, and 1,587 predictions ran out.
- A correction to the first reading of that night (commit aae9cfa says the asking order cost the last places half of their checks): most of what ran out belongs to places that cannot be scored at all, 35 stored before 12 November with no airport within 60 km and 14 whose airports send nothing usable. The order alone would have put those places first every night; it goes live only together with the two fixes above.

### Fixed: the morning briefing's temperature range says "to"
- The morning briefing showed today's low and high as "-1-9°", which reads as minus one minus nine. It now puts the language's word between them: "-1 bis 9°" in German, "-1 to 9°" in English, "od -1 do 9°" in Polish, "-1から9°" in Japanese, in all 13 languages (owner, 2026-11-16). A day with the same low and high shows one number. No other notification or widget text shows a range: the widgets show the high and the low with arrows.

## 2026-11-15

### Fixed: a planned hike's date in Hike alerts is in the app's language
- More → Notifications → Hike alerts showed a planned hike's date as "2026-11-16" in every language. It now reads like the app's other dates: "Mo., 16. Nov." in German, "Mon, Nov 16" in English (owner, 2026-11-15). The widgets and the hike alerts themselves already say "Tomorrow" or the weekday.

### Fixed: towns whose stored point lies off the place (East Tyrol first)
- Sillian's point in our towns list lay on the slope, 654 m from the village and 178 m above it. Every source that works from the height of the point it is asked for then forecasts about a degree too cold, for every visitor. The point comes from GeoNames, which rounds many coordinates of small places.
- Each East Tyrol town was held against OpenStreetMap's place node of the same name (Austria extract of 2026-11-15) and against the height at both points, read from Copernicus height tiles on disk (GLO-90; no service is asked). 90 of the district's 367 places have their stored point more than 100 m above or below their place node, the two at most 3 km apart: Sillian +132 m, Dölsach +149 m, most of them hamlets on the slopes (up to +758 m). They are on a list of corrected points (`lib/places/town-points.json`) and take the node's position. Six more whose node of that name lies over 3 km away are left out, and two whose node is nearer to another entry of ours.
- All of Austria, for the record: of 20,906 places 17,596 have a place node of the same name within 10 km; 1,290 have their stored point more than 100 m above or below it (517 more than 200 m), 16 of them with 1,000 people or more. Whether the build should take the node's position for every town is decided after launch (owner).
- The places build applies the list (owner, 2026-11-15), so the half-yearly refresh keeps the corrected points. The database rows are changed by the owner's SQL.

### Changed: the outlook's nightly check asks all of the night's airports again
- Nothing changes for visitors. The nightly check of the 7-day outlook's predictions asked the airports' reports one request at a time with a pause and ran out of its 150 seconds with about half of them unasked: 124 of 254 on 2026-11-15 (48 of 262 and 116 of 252 the nights before). A prediction whose airport was not asked waits a night and runs out unscored after 70 hours: 1,739 ran out that night beside 6,511 scored.
- It now sends two requests at a time, a new pair no sooner than 2.4 seconds after the last one started, within a budget of 180 seconds (owner, 2026-11-15). That is at most 50 requests a minute, half the service's limit of 100, and room for about 300 airports a night. The whole job stays near 200 of its 300 seconds.

### Changed: the source list goes by weight
- "Sources & who's right now" (website and app, 13 languages): MetaBlend Local stays at the top and its weight cell reads "Local correction" instead of a 0 % bar; it is the correction made from the blend, not a source in it (owner 2026-11-15).
- The other sources follow by the weight shown, highest first; equal weights in alphabetical order, so the list keeps its order between visits. Visual Crossing, whose values are not shown (licence), sorts by its weight like the rest; a source that did not answer comes last.
- The order compares the whole percent the reader sees (`sortSources` in lib/sources.js, with a test). No store screenshot shows the list.

### Changed: places without an airport are checked against their own weather station
- The hourly check compared each place's forecasts with airport reports within 60 km. East Tyrol has no airport that near, so Lienz, Sillian and their neighbours were never checked: no "MetaBlend Local" line learned from measurements there, and their readings never reached the weights.
- Where no airport is within 60 km, the town's own official station (GeoSphere Austria, 10-minute readings) is now the truth, when one stands within 3 km of the place (owner, 2026-11-14) and the forecast point lies within 100 m of the station's height (owner, 2026-11-15). Temperature only; a station gives no wind to score. An airport stays the truth wherever there is one.
- Of the places the comparison log knows, seven qualify: Lienz, Debant, Nußdorf, Heinfels, Großkirchheim, Virgen and Spittal an der Drau. Not Sillianberg (a hamlet 312 m above Sillian's station) and not Dölsach (its point 202 m above Lienz's station). Not Sillian either, for now: its stored point lies on the slope, 180 m above the village and the station in it.
- Not used farther away: Ainet's nearest station is Lienz's, 9.9 km down the valley, and Matrei's stands 267 m higher in the next valley.
- The height of a forecast point comes from Open-Meteo's height model, the one its forecasts for the point use: one request per hourly run, only for places that have a station near enough (one weighted call per such place). The station list carries each station's published height.
- The three texts that say what forecasts are checked against ("How it works", the support answer, the city page) now add "or, in Austria where none is near, the town's official weather station", in all 13 languages (owner, 2026-11-15: so far only Austria has stations in our list).
- What a reader sees: after three checks the place's source list gains the "MetaBlend Local" line, the blend corrected by its recent miss against the station (0 % of the blend, as everywhere). The headline temperature does not change.
- From the comparison of 8 to 14 November (201 comparisons in five East Tyrol places): the blend was within 1° of the station in 43 % of them, the blend with this correction in 61 %.
- One request to GeoSphere per run, as before: the shadow run's request now serves both.

### Fixed: a summit opened from the search box is no longer scored against a valley
- Since summits can be opened from the forecast's search box (2026-11-13), their forecasts were kept for scoring like a town's. The hourly check then compared the Wildspitze (3768 m, about −11°) with an airport 55 km away and 3,000 m lower: every source counted as 13° off, and the summit began to learn a "correction" of +13°. After three such checks its source list would have shown a "MetaBlend Local" line several degrees too warm.
- A summit's forecast is now answered as before but not kept for scoring, and it gets no MetaBlend Local line: nothing we have can check a summit. Towns are unchanged.
- Found on production: one correction row with one sample ("Wildspitze 3768 m, Tyrol"), never shown (a line needs three). The owner removes it by SQL.

### Changed: Google Play screens 1 and 2 retaken in all 13 languages
- They show the forecast page as it is live since 2026-11-14: the search button inside the search field, refresh beside share and embed, Current details above the tabs; German screen 2 carries its caption without the comma. Vienna's forecast from production, taken 15 November in the afternoon (Vienna time). The iPhone set follows from the Mac run.

## 2026-11-14

### Changed: the German caption of store screen 2 (owner 2026-11-14)
- App Store and Google Play, German screen 2: "Die Woche voraus und wo sich die Quellen einig sind", without the comma before "und" (store/captions.json); the screen is retaken with screens 1 and 2.

### Fixed: "Mont Blanc" offers the Mont Blanc in every language
- A German or English reader who typed "Mont Blanc" into the search box was offered hills of that exact name in Quebec and Texas, and not the Mont Blanc. Our table holds it as "Mont Blanc / Monte Bianco" with a French name only, and a summit whose name is letter for letter the text comes first. In French it was already offered.
- A summit whose name carries two is now called by each of them: "Mont Blanc" and "Monte Bianco" both offer it first, ahead of the hills, by how well known it is.
- The parts of a summit's main name count too where the reader sees another name: "Sněžka" typed by a German reader offered only Malá Sněžka; it now offers the Schneekoppe (the table's "Śnieżka / Sněžka") first.
- Only the search box's suggestions change (`/api/places/search`); no database change. The tests read what the dev database answers for "Mont Blanc", "Monte Bianco", "Sněžka" and "Schneekoppe".

### Fixed: the weighting shadow run keeps its four weeks
- Nothing changes for visitors. The station comparison log (`station_errors`) is kept 30 days again (owner, 2026-11-14). The cut to 14 days on 2026-11-12 overlooked that the shadow run's final report of 2026-12-05 reads four weeks of it (docs/shadow-run.md): from 2026-11-21 the nightly cleanup would have deleted the run's first days, and the report would have covered two weeks.
- The 16 more days are about 6,300 rows, about 3 MB (measured 2026-11-14: 3,016 rows in 8 days take 1.5 MB).

### Fixed: a featured summit on a border names the same country on every page
- Nine featured summits stand on a border line or metres beside it. Since the summits were filed by position, the search box and the forecast named one country and the summit's own page another: Hochvogel (Austria there, Germany on its page), Mont Blanc (Italy, France), Piz Buin (Switzerland, Austria), Similaun (Italy, Austria), Hoher Göll (Austria, Germany), Sněžka (Poland, Czechia), Vignemale (Spain, France), Kasprowy Wierch (Slovakia, Poland), Korab (Albania, North Macedonia). The summit pages also asked the official warnings of their own country only.
- For the 200 peaks and huts of the featured list the country set there by hand now wins everywhere (owner, 2026-11-14): the build writes it into the table, with the region of the nearest town of that country. Nine rows change; the other 191 already agreed.
- Data only: `node scripts/places/build.mjs --refile`, then the load. The refresh checks Mont Blanc (France) beside the others.

### Fixed: a summit's country is the one it lies in
- Wildspitze, Großvenediger and Zuckerhütl were filed under Italy, Birkkarspitze and Hochvogel under Germany: a summit took the country and region of the nearest town of our list, and across a ridge the next village is often the neighbour's. With the wrong country the official warnings of the right one were not found.
- We now follow OpenStreetMap's country boundaries. Every summit and hut is looked up in the outlines of all countries and territories (point in polygon); its region is that of the nearest town of its own country. Of 568,262 summits and huts 26,739 change country (25,274 peaks, 1,465 huts; 2,185 of them well-known peaks), 5,601 get a country for the first time, 10,410 keep their country and get its region. The largest shifts: Bosnia to Croatia 1,945, Canada to the USA 1,510, Norway to Sweden 1,137, Italy to Austria 981, Slovenia to Croatia 860, Germany to Austria 822.
- A summit on a border line (within a metre of it) goes to the smaller of its two countries: the Matterhorn and Piz Buin stay Swiss, the Hochvogel becomes Austrian. A territory comes before the state around it.
- Disputed areas (owner, 2026-11-14): where OpenStreetMap files an area under a country, so do we (Crimea under Ukraine, Northern Cyprus under Cyprus, Abkhazia and South Ossetia under Georgia, Kashmir along the lines of control, Taiwan and Kosovo as themselves); that is where the lines are drawn there, not a statement of ours. In an area the boundary file marks as disputed (the Golan, the southern Kurils, Senkaku, the Liancourt Rocks, the pockets on the China/India border, Bir Tawil) a summit shows no country and no region, only its name and height: 200 summits and huts, which the nearest town had filed under Russia (96), Syria (40), India (23), South Korea (14), Japan (12), Israel (7) and four more. Western Sahara is EH, West Bank and Gaza PS, Sint Eustatius and Saba BQ, Jan Mayen SJ.
- Search suggestions show a summit's region and country again after its height ("3768 m, Tirol, Österreich"), and a summit opened from the search box carries its country again.
- Where the outlines come from: a published file made of OpenStreetMap's boundary relations (Overture Maps, divisions, release 2026-10-21, ODbL), about 90 MB, downloaded by `scripts/places/boundaries.py`. No query service is asked: on 2026-11-14 the public Overpass servers were overloaded and one most likely blocked this address. Compared with what Overpass had answered for 47 countries, 97,159 of our rows agree; of the 472 that differ, 362 lie on a border line and 65 were never asked; 7 are real differences within 150 m of a line.
- Credits: "© OpenStreetMap contributors, Overture Maps Foundation (ODbL)" in the terms' list of data sources (13 languages) and in the README.
- The half-yearly refresh downloads the outlines in its build job, checks three peaks (Zuckerhütl and Birkkarspitze in Austria, one on the Golan without a country) and is not ready when the outlines are more than 100 days old. `node scripts/places/build.mjs --refile` files a run's summits again without downloading OpenStreetMap.
- Order: the data first (`node scripts/places/load.mjs --production` from the re-filed files), then this code. No SQL.

### Changed: on a desktop the consensus card spans the page and shows the 16:9 film (owner 2026-11-14)
- Website, 64rem (1024 px) and wider: "What is consensus forecasting?" (Was ist eine Konsens-Vorhersage?) is as wide as the other cards, with the 16:9 film across it and the three paragraphs below at a reading width. German readers get the German film, everyone else the English one.
- The 16:9 web films are back in public/promo (1920 x 1080, 28 seconds, about 1.1 MB each, the files removed on 2026-11-13); a desktop loads only the 16:9 film and poster, a phone or tablet only the square ones, which stay as they were. Muted, plays only while in view, the pause button, and the poster with a play button under reduced motion, as before. The app shows no film.

### Fixed: suggestions no longer offer towns the reader cannot connect with what was typed
- Typing "Inns" offered Innsbruck, then Kreith, Augsburg and Vinzons before Innisfil. Only Innsbruck begins so. The other rows were the database's look-alikes: a fuzzy match over every name and spelling a town has, inner words included (Kreith is filed with "Innsbruck" in a second name), which filled the list whenever fewer than five towns fit.
- A look-alike is now offered only when a name the reader can see explains it: a later word of the name begins with the text ("Wasserburg am Inn" for "Inn"), or, from six letters on, the name holds the text ("Heiligenblut am Großglockner" for "Glockner", the rule the summits already follow), or, from five letters on, the name begins with the text but for one slip of the finger (a letter wrong, missing, too many, or two swapped). The rule only sorts out what the database sends: for "Insbr" it sends Insberg and not Innsbruck, so that text still offers Insberg alone, as before.
- Checked against production's list for sixteen texts: "Inns" now offers Innsbruck alone; "Oslo" (English) Oslo and Osloß, no longer San Pablo Oztotepec; "Aost" (Italian) Aosta, no longer Morgex, Amsterdam-Oost, Aoshi and Andijk; "Bled" (Slovenian) no longer Ghomrassen, Elbląg and Bletchley; "Salz", "Kitz", "Inn", "Bolz", "Cortin", "Toled" and "Glockner" are unchanged.
- Unchanged: towns that begin with the text, in the reader's language or under their name in another of our languages, come first as before, and a town found by one of its other names or spellings, exactly or by its beginning, is still offered after them ("Bécs" finds Wien). No database change.
- Tests: the rule (`lib/places/alike.test.js`) and the route with the rows production answered for "Inns" (`lib/place-search-route.test.js`).

### Fixed: two ways around the limit on new places per address
- The limit of 10 new places an hour per visitor address (fallback table, below) counted a new place only after the database had answered. Requests sent at the same moment all saw "none yet": forty at once got forty rows. A place is now taken before the database is asked and given back when no new row came of it.
- Every address of an IPv6 line was counted on its own, and such a line has more addresses than anyone can use up. An IPv6 line (/64) now counts as one address. IPv4 is unchanged.
- Both were found by the automatic review of the push of 47d1653, after it was live. Neither made anything worse than before that deploy: without the limit the table could be filled by anyone.
- Still open, as the owner decided on 2026-11-14 (revisit after launch if the table ever fills): renewing a place is not limited, so one patient address can add 10 places an hour and keep them alive by asking again, about 240 a day and kind for each running copy of the server; the count is kept per running copy.
- Tests: forty requests at once, and IPv6 addresses of one line written four ways (`lib/last-answer.test.js`).

### Changed: a full-width search field on phones, keyboard-picked suggestions, the refresh button beside share and embed, Current details under right now (tester and owner, 2026-11-14)
- Forecast page, website and app: on a phone the search field has a line of its own, with location, compare and favourite under it as three equal buttons (the layout large text already had; now whenever the row is narrower than 26rem), so a long place name fits ("Buôn Ma Thuột", "Garmisch-Partenkirchen"). The search button is an icon inside the field at its right edge: Enter still searches, the phone keyboard shows a search key, and the icon is a button with its label in all 13 languages and a 44 x 44 px target.
- The suggestions can be picked with the keyboard: arrow down and up move the highlight (round from the last to the first), Enter takes the highlighted place, Escape closes the list and a second Escape clears the field as before. Screen readers follow the highlight (a combobox with aria-activedescendant). Taps and clicks work as before; the notification settings have no suggestions and are unchanged.
- Refresh stands with share and embed: same size, same spacing, all three level with the first line of the place name. When the name would take more than two lines beside them, the three move into a row under the name and the name gets the whole width (Garmisch-Partenkirchen on a 320 px phone in the app: three lines instead of four before and five beside the buttons).
- "Current details" (Aktuelle Details) is right below the current conditions, above the Today, Tomorrow and Week tabs, and still closed until opened. On a desktop the details stay beside the current conditions as before.
- The phone layout check opens and measures Current details in its new place, and fails if the search button leaves the field, is under 44 x 44 px, has typed text running under it or loses the keyboard search key, or if Current details stands below the tabs.

### Changed: the privacy notice names the limit on requests
- "Technische Daten" in the privacy notice gains two sentences, in the German original and the 12 translations: "Außerdem begrenzen wir die Zahl der Anfragen an unseren Server. Dafür zählt unser Server die Anfragen von Ihrer IP-Adresse, nur im Arbeitsspeicher und jeweils höchstens eine Stunde lang; gespeichert wird die IP-Adresse von uns nicht (Art. 6 Abs. 1 lit. f DSGVO, Schutz vor Missbrauch)." Until now the notice named only the feedback limit. The limits per minute on the site's addresses are older; the count of new places per address and hour (next section) is the first that runs for an hour.
- An address now leaves memory when its count is over: every count by address is swept once a minute while a copy of the server runs (`lib/ratelimit.js`). Before, an expired entry could stay until its list passed 1,000 entries or the copy was recycled.
- Tests: the sentence word for word in all 13 languages and its place in the German paragraph (`lib/legal-pages.test.js`); the sweep (`lib/ratelimit.test.js`, `lib/last-answer.test.js`).

### Fixed: nobody can fill the table of last good answers for everyone else
- The table that keeps each place's last good answer for an outage (`last_answers`) had one limit for everything: 3,000 rows, and a new place was refused while the table was full of answers younger than 24 hours. The rain and summit addresses take any coordinates, so anyone could write 3,000 made-up places through them, and from then on no new place was kept for a day, of any kind (found by the push review of 2026-11-14). Nobody did: production held 363 rows that day.
- Each kind now has its own room: 1,500 forecasts, 1,500 outlooks, 1,000 summit forecasts, 1,500 rain forecasts (about 17 MB at the very most, where 3,000 rows could reach about 20 MB). A flood through the rain address cannot touch forecasts, outlooks or summits.
- A new place is always kept. When its room is full it pushes one place out: first an answer older than 24 hours (none is served that old), else a place asked for only once, the one asked longest ago first, else the place in use whose answer is oldest. A place is in use when its answer was built again half an hour or more after it was first kept. A place visitors come back to does that at its next build; a flood of made-up places never does, so it pushes out only its own places and others asked for once.
- One visitor address can add at most 10 new places an hour of each kind. Beyond that its requests are answered as always and a place already kept is still renewed, but no new row is made. The address is counted in memory for that hour and stored nowhere (the privacy notice says so from this deploy on, see the section above; an earlier version of this line pointed to a sentence that belongs to the Android tester sign-up). Our own jobs and pages (widget, share card, push run) share one count.
- Why that limit: the rule above tells "once" from "again", not real from made up, so made-up places asked for a second time half an hour later count as in use (the automatic review of the first commit said so, rightly). With the limit one client gets at most 240 new places a day and kind per running copy of the server, against rooms of 1,000 and 1,500; filling a room now takes many addresses working for hours and day after day.
- What it costs: a place opened a single time looks like a made-up one and gives way to a flood from many addresses, where it used to stay. A whole office or mobile network behind one address shares the 10 new places an hour; what goes missing is only the spare copy for an outage of the places beyond that.
- Not closed: someone with dozens of addresses, patient enough to ask for every made-up place twice and again every day, can still take a room over. Places visitors keep coming back to have the newest answers and go last, but a new place then finds no lasting room. The limit is also kept per running copy of the server, like every limit here.
- `supabase/last-answers.sql` has to run on dev and production before the merge: one new column (`first_at`, since when a place has had its row) and the function replaced; the rows stay. The app of before works with the new function and this one with the old.
- The app no longer sends a row limit; the rooms are the database function's alone.
- Tests: `lib/last-answer-flood.test.js` takes one afternoon through the real addresses and a real Postgres, three times: with the function of before, made-up places through the rain address fill the table and a summit and a town's outlook asked for afterwards have no kept answer when the models fail; with today's function and a flood from many addresses both are served, as are the places in use; from one address the flood gets 10 places of each kind and nothing real gives way. `supabase/last-answers.test.js`: 5,000 made-up places against the real rooms, the order in which places give way, a caller without room, and the file run on a database as production holds it today. `lib/last-answer.test.js`: the count per address, kind and hour.

### Changed: the place search is our own
- The search box no longer sends what you type to Open-Meteo, and our server no longer asks Open-Meteo where a place is or what it is called. Every place name is answered by our own list of towns (GeoNames, CC BY 4.0). Open-Meteo's geocoder is not asked anywhere on the site or in the app, and the page's security policy no longer lets a browser reach it.
- Suggestions while typing come from our own server (`/api/places/search`). A town shows its name in the reader's language from the list itself, in all 13 languages; Chinese is shown in simplified characters and found in either script. Its region is shown in the reader's language where GeoNames marks a name as preferred or short (Tirol, Kärnten, Wien for German readers), else in English; unmarked names are left out, because some belong to a part of the region. "Trentino-Südtirol" is kept by hand.
- The five suggestions are picked for the reader: first the towns whose name, as this reader sees it, is or begins with what was typed, and with them a town typed under its main name or its name in another of our languages: "Wien" typed by an English reader offers Vienna first, "Munich" typed by a German reader München. Among those the biggest comes first, and a town called exactly so counts like one about thirty times its size: "Wil" (24,000 people) comes before Wilmington, three hamlets called "Inn" do not come before Innsbruck. The database offers the biggest towns one of whose names begins with the text (`supabase/place-search.sql`, second version of 2026-11-13, which also keeps "my location" from naming a place under 500 people).
- Summits are offered while typing in the forecast's search box, from our own summits table: first when no town fits the text ("Großglock" and "Glockner" offer the Großglockner), else below the towns that fit, two at most and only for a whole name or five letters and more. A summit shows its height. A summit whose name a town carries is not offered, because that name opens the town ("Schneeberg").
- A summit opened from the search box carries no country, in the suggestion and in the place line: the summits table takes it from the nearest town of an older list and files some well-known Austrian peaks under Italy (Wildspitze, Großvenediger, Zuckerhütl). With a wrong country the official warnings of the right one are not found; without one they are found by position.
- Small places are found: from 500 people in Austria, Germany, Switzerland, Italy and Slovenia, and every populated place of Austria whatever its size (111,331 towns: 23,441 small places of the five countries and 17,861 more of Austria; before, places from 5,000 people came from our list and smaller ones from Open-Meteo). The towns table grows from 37 to 66 MB (measured on the dev database).
- A name that no town carries is tried as a summit next: a peak of exactly that name from our own summits table, and the forecast opens at its position (of several peaks of one name: the nearest when the search says where it comes from, else the best known, then the highest). Then the beginning of a town's name. Only then "not found"; a misspelling finds nothing, where Open-Meteo's search used to guess. Of the 195 place names searched in the week to 2026-11-12, 178 are found (165 as before, 11 more as towns, 2 as summits); 17 names (31 of 3,788 forecasts) are not: glaciers and passes, a country name, an airport terminal, villages under 5,000 people outside the five countries.
- The list lives in our database, and nothing else knows where a place is any more. While the database does not answer, a place that is not already kept cannot be found, and the forecast says "Something went wrong. Please try again." (not "not found"); before, Open-Meteo's geocoder still answered then.
- "My location" names the place from the same list in the reader's language. In the five countries it finds a village of 500 people or more where it asked OpenStreetMap before.
- The peak search no longer asks a geocoder for a village too small for the list.
- Privacy notice, German original and 12 translations: the place search's text goes to our own server and to no geocoding provider; the browser does not contact Open-Meteo, which sees neither the IP address nor the typed text.
- One or two Open-Meteo requests fewer for every new place name (the counter's kind `geocoding` ends).
- Order: `supabase/place-search.sql` on dev and production first, then the towns loaded again (`node scripts/places/load.mjs --towns`), then this code. Until the towns are loaded the SQL changes no answer.
- Tests: the routes answer place names from the towns functions and check that no geocoder is asked; the SQL change runs on a copy of the database as it is today, twice, and is the same text as the full schema files.

### Fixed: a forecast no longer shrinks to a few sources when Open-Meteo is overloaded for a moment
- On 2026-11-13 at 12:37 UTC Open-Meteo answered all four requests of one Vienna forecast with 503 "The service is overloaded". The blend went out with 5 sources instead of 19 and stayed for 2 minutes; the next build was whole. Since 2026-11-09 a forecast lost every Open-Meteo source about once a day, three times for 3 places within a minute and once for 8.
- A request that Open-Meteo answers with 503 is now asked once more after 600 ms (or after the time Open-Meteo names, at most 2 seconds). One more ask, never a second; other failures are not asked again, as before.
- If every Open-Meteo source still gives nothing, the place's last full blend goes out instead of the thin one, as long as it is at most 2 hours old. It is kept only 2 minutes, so a recovered service shows at once, and nothing of the thin build is stored. Without a full blend from the last 2 hours the thin one goes out as before. A blend that lost only part of Open-Meteo is also unchanged.
- The line under the forecast ("updated 12 min ago") now counts from the blend, the numbers the page opens with. It counted from the 7-day outlook, which is kept up to two and a half hours, so "updated 104 min ago" stood over a blend built a minute before. A kept blend shows its real age there and does not flash "Updated just now" after a refresh. When the outlook itself is a kept one from an outage, the line says "As of" with its time, as before.
- `/api/health` reports a problem when more than 3 forecasts lost every Open-Meteo source within 15 minutes (`error_log`, scope `forecast.lost`, written whether a kept blend went out or a thin one). With that limit the one burst of 8 would have sent a mail in those five days; an outage that lasts passes it within six minutes for one place alone.
- Each full blend is kept per place in `last_answers` under a new kind `forecast` (measured: 4.2 KB as JSON, 1.6 KB kept; about 60 to 110 places a day, next to 283 rows today, limit 3,000), without the place's name or anything else from the request. `supabase/last-answers.sql` has to run again on dev and production before the merge: the table's rule on `kind` gains `forecast`.
- The phone layout check accepts `kept` on the city forecast as a key that comes and goes (`scripts/lib/shape.mjs`), like the summit forecast's.
- Tests: `lib/forecast-kept.test.js` takes one place through an afternoon (kept, served when all is refused twice, not served after 2 hours, rescued by the second ask, unchanged when only part fails); the retry in `lib/weather.test.js`; the limit in `lib/health.test.js`; the SQL file on a table with the old rule in `supabase/last-answers.test.js`.

### Changed: a time or temperature range never shows a hyphen with spaces around it
- An official warning that runs into another day read "heute 22:00 - morgen 08:00". A hyphen with spaces around it reads as a dash. It now says "heute 22:00 bis morgen 08:00" ("today 22:00 to tomorrow 08:00"), with each language's own word, on the warning strip, the warnings card and in the notification. A warning within one day keeps its plain hyphen ("heute 15:00-21:00").
- Polish, Czech and Slovenian put the end time before its day ("dziś 22:00 do 08:00 (jutro)"): their word for "to" would need the day in another case, and the day words come as they are.
- The same in three more places the new check found. A range of two temperatures below zero: "−3 to −1°" where it said "−3 - −1°" (above zero "7-8°" as before). The sun line on a city page: "07:02-16:21" where it said "07:02 - 16:21". The aviation page (English only): "to" between a forecast period's two times.
- `lib/wording.test.js` now fails on a hyphen with spaces in any text of the 13 language packs, and on code that puts one between two values or uses one as a separator. Tests pin the new wording in all 13 languages.

### Added: the 28-second film in "What is consensus forecasting?"
- On the website, the fold "What is consensus forecasting?" (Was ist eine Konsens-Vorhersage?) opens with the film: 17 weather sources give their temperature for Lienz and come together in one forecast. German visitors see the German film, everyone else the English one. The square film at every width: the card's full width on a phone, 24rem (384 px) and centred in the card from 640 px. Nothing loads until the film is in view (about 1.2 MB).
- Muted and looped, it plays only while in view. A button in its corner pauses it (and plays it again). With reduced motion it waits on its poster for that button. A label in each of the 13 languages describes it for screen readers. The app shows no film.
- /press: a Video section with the two 16:9 films as they go to the stores (English, German), one sentence each and a download, and both films in the press kit ZIP (now 10.5 MB, with the iPhone screenshots from the Mac run).

### Added: a press page and a press kit for the launch
- New page `/press` in English and German (German readers get German, everyone else English): what MetaBlend is, key facts (up to 20 sources, 13 languages, web, iPhone and Android, free with no ads and no account, one developer in Lienz), the press contact info@metablend.app, where to get the app (a note until the store links are set in `lib/hike/stores.js`), and the press kit with previews of the logos and the app icon. Linked from the footer next to Support, in all 13 languages; in the sitemap.
- The press kit is one ZIP (10.5 MB, 27 files): the wordmark and the MB mark for dark and light backgrounds as SVG and PNG, the app icon in Slate as SVG and 1024 px PNG, the five English store screenshots for each store with the Slate frame, the Google Play feature graphic, three screenshots without captions (the Vienna forecast and the Schafberg route Purtschellersteig as the app shows them, the Schafberg summit page as the website shows it, with its "Live with all models" button and "As of" line), and a README in English and German.
- `node scripts/brand/press-kit.mjs` builds it into `public/press/`. The wordmark is drawn from Hanken Grotesk 700 (`scripts/brand/wordmark.mjs`); the ZIP is written by `scripts/lib/zip.mjs` (node:zlib, no new dependency). The three screenshots come from metablend.app with the analytics blocked; the script refuses "No favourable" or a summit tab past Today, and a route with no favourable start today shows tomorrow's. It also refuses a shot that shows a dash or a safety word anywhere on screen, and `KEEP=2-summit,3-route` keeps chosen shots from the last kit (read back with `unzip` in `scripts/lib/zip.mjs`) while a page they show is about to change.
- Tests: the press texts in both languages pass the store wording rules (no dashes, no safety word, no reliability claim, no bargain word); the ZIP reads back byte for byte with its CRCs; the files the page shows exist and the SVGs hold no broken path data.
- Store screenshots for Google Play taken again (2026-11-12): screens 1 and 2 in the 12 languages besides English, which now show Vienna in the reader's language ("Wien, Österreich", "Vienne, Autriche"; Chinese shows the traditional 維也納, a naming bug of its own); captions: Korean breaks only at its marks like Japanese and Chinese (no more "195개 / 산"), German screen 2 has a comma before "und". Screens 3 to 5 in all 13 languages after the summit note lost its safety words: screen 4 is now Schafberg with tomorrow's summit window, screen 5 its route Purtschellersteig with tomorrow's start, as the app shows them with all 9 models. `scripts/store-shots.mjs` takes a summit window tomorrow when today has none (screen 4 on the Tomorrow tab), and two new settings: `PEAK=<candidate>` keeps every run on the same peak, `DEVICE=ios|android` takes one store's set (the iPhone set in SF Pro needs a Mac). The iPhone set follows from a Mac.

### Changed: the store descriptions before launch (owner 2026-11-13)
- App Store and Google Play, all 13 languages: the heading "Always up to date" is now "Alerts and widgets" (Hinweise und Widgets), "Summit forecasts for any peak" is now "Summit forecasts worldwide" (Gipfelprognosen weltweit; in Japanese, Chinese, Korean and Slovenian the wind item no longer repeats the summit word), and "The best time to be outside" is now the app's own name for it, "Best time out" (Beste Zeit draußen), in each language's words from the app.
- Spanish: the freezing level is "isoterma de 0 °C" (it said "cota de nieve", the snow line). French: "les sources qui voient juste régulièrement" keeps the track record, and the three link labels have a space before the colon like the rest. Chinese: "经常准" (often right) for "一直准" (always right).
- Google Play's What's New for the launch build (`changelogs/3.txt`, the next versionCode) says "First release." in every language, like the App Store.
- Dutch: the summit bullet lists "wind" (it said "wind op de top", which repeats the summit word of "Topverwachtingen"), like the French, Japanese, Chinese, Korean and Slovenian lines.

### Added: App Store and Google Play badges for launch day, switched off
- Nothing changes for visitors until the switch is on. Launch day, 15 December 2026, in Vercel and without a merge: `NEXT_PUBLIC_STORE_BADGES=on` and `NEXT_PUBLIC_APP_STORE_URL` set to the App Store listing, then a redeploy. Without the App Store URL only Google Play shows. The Google Play address comes from the app's id (`app.metablend`), in `lib/hike/stores.js`.
- The stores' own badges, unaltered, in the reader's language (all 13): Apple's from its marketing tools, Google's from play.google.com with the empty margin trimmed. App Store first and in black, both 40 px high, as both stores' rules ask.
- One pair per page, as Apple allows one App Store badge per page: on the home page under "What is consensus forecasting?", on the hiking and summit pages where the beta note stands today, and in the footer of every other page. Where a page shows the pair, its footer lists the stores as plain links. The footer adds Apple's and Google's trademark lines while the switch is on. Website only: the app shows no badges.
- The hiking and summit pages' own store buttons (with an Apple symbol) are replaced by the official badges.

### Fixed: nothing cut off on a 320 px phone in the source list and the rankings tabs
- Sources panel of the forecast: on a 320 px screen the weight column ran past the right edge in English, Spanish, French and Portuguese (up to 14 px, the French percentages could not be read), and German fit by 1 px. A long source name (OpenWeatherMap cannot break) and long column headings set the table's narrowest width. Names may now break where a capital starts a new part (Open, WeatherMap), only when the column runs out of room. Below 380 px the share stands above its bar instead of beside it, and the "Value not shown (licence)" line wraps in its own cells instead of taking room from the names. The text keeps its size. At 320 px the table now needs at most 237 px of the 254 px its card gives it (French; 177 to 237 px across the 13 languages), so it ends inside the card in every language, 50 px before the screen edge. At 380 px and wider nothing changes.
- Rankings on the website: the three tabs are words in one row with fixed gaps, and in French ("Maintenant", "Aujourd’hui et demain", "Semaine") the third ran 40 px off a 320 px screen (in English at 300 px). The row now wraps onto a second line when it does not fit, in every language; at 360 px and wider it stays one row. The same holds for the forecast's tabs, which fit already. The app's tabs are unchanged.
- The phone layout check now loads the forecast and the rankings at 320 px in all 13 languages, as app and as website, and fails on anything a reader sees that is cut off sideways there (the cut-off measurement below). Run against the build before this fix, it failed on exactly the reported places (the forecast in en, es, fr, pt as app and website, the rankings in fr on the website) and nowhere else; with the fix all 133 page checks pass. A local run takes about 11 minutes instead of 5.

### Added: a measurement of everything that is cut off sideways (report only)
- Nothing changes for visitors and nothing is fixed here. The phone layout check sees a page that is wider than the screen; it cannot see content that is cut off inside a page, because most pages clip sideways on their own outer element. With `MEASURE=<file.json>` the same script now lists every element that is cut off sideways, on every page of the site (25 pages, app and website), in each of the 13 languages, at 320, 360 and 390 px, with how far it sticks out. `scripts/layout-cut-off-report.mjs` makes the table per page file. Without `MEASURE` the check does and reports what it did.
- First run, 2026-11-13, 648 page loads: two things are cut off, both only at 320 px. The weight column of the forecast's source list (heading and all values, up to 14 px beyond the screen) in English, Spanish, French and Portuguese; and the third tab of the rankings ("Semaine", 40 px) in French on the website. Nothing at 360 or 390 px.
- Listed as well, cut off on purpose: map tiles inside their map frame (heatmap, route map) and text kept for screen readers (the summit page's table heading, the testers form's spam trap).
- Not measured: states the check does not open (menus, dialogs, the search suggestions, the Tomorrow tab, an error page), widths under 320 px, and other places than Vienna and Großglockner.
- The measuring function was first run on a page of known cases (cut off, shortened, scrolling, screen-reader text, fixed and absolutely placed elements); that found two faults in it before the first real run.

### Changed: the Google Play upload guide names no key path
- Nothing changes for visitors. `store/play-upload.md` named a key file in step 1 and step 4 that does not exist on the upload PC. Both now say where the key goes (outside the repository) and step 4's command takes a placeholder for its path.

## 2026-11-12

### Fixed: the phone layout check no longer turns red on a rainy day
- Nothing changes for visitors. The check that runs after every deploy asks two live forecasts (Vienna, Großglockner) and compares their shape with a recording. On 2026-11-12 heavy rain in Vienna switched the forecast's warning on. An active warning carries its kind (`warning.type`), the recording was made on a dry day, and the check read that as a changed API ("its shape differs from the recording (.warning.type is new)") and marked main red for 35b6cc5. All 81 page checks of that run had passed; no page was affected.
- `warning.type` now counts as a key that comes and goes with the weather, like the `cached` flag of an answer from the cache. The same for `kept` on the summit forecast (the last good answer served during an outage, added on 2026-11-12), which would have raised the same false alarm on the first outage.
- Test (`scripts/lib/shape.test.mjs`): the recorded Vienna answer with a warning switched on gives no difference, the same without the new option gives exactly what CI reported, and a renamed key still counts.
- Found on the way: the test of the cleanup's keeping times (`lib/retention-rules.test.js`, written on 2026-11-12) failed every evening from 22:48 UTC to midnight, because it rounded "90 days and the hours since midnight" to 91. The test now accepts 90 to 91 days; the cleanup itself was right and is unchanged.

### Changed: the automatic checks run on a named Ubuntu version and on current action versions
- Nothing changes for visitors. GitHub warned on the layout check's runs that `actions/checkout@v4` and `actions/setup-node@v4` run on Node 20, which it is retiring. The check now uses version 7 of both, which run on Node 24 (as do versions 5 and 6; version 7 is what the places refresh already used).
- All five workflows (layout check, backup, IndexNow, station calibration, places refresh) name their runner image, `ubuntu-26.04`, where they said `ubuntu-latest`. That label changes its version by itself. It already pointed to 26.04 in the last runs (the layout check's last three, the backup, IndexNow, the last places refresh), so the image stays the one in use and changes only when we change the line.

### Fixed: the weight shown for a source is its real share of the blend
- The Sources panel showed each source's saved weight as a percentage (5 % and 3 % in central Europe). The blend counts a source by that weight among the sources that answered, so the real shares were higher (6.0 % and 3.6 % with nineteen sources) and the numbers shown did not add up to 100.
- A source without a saved weight was shown as 25 %, while the blend counted it like an average source (about 5 %). The new CHMI ALADIN source would have appeared with 25 %.
- MetaBlend Local was shown with a weight although it has no share of the blend it is made from. It now shows 0 %.
- The panel and the city pages' "most trusted" line now take the share from the same function the blend itself uses (`lib/consensus.js`), so they cannot differ again. The rankings page keeps showing the saved weights, which is what it ranks.

### Changed: the rain forecast asks RRFS instead of HRRR in the United States
- NOAA ends its HRRR model on 30 November 2026; Open-Meteo's page says to move to the successor RRFS. The rain forecast for the next two hours named HRRR in its request and now names RRFS (`ncep_rrfs_conus`), which has 15-minute rain for the same area.
- Without the change nothing would have failed loudly: Open-Meteo answers a discontinued model without values, so places in the United States would have lost their fine model from 30 November.
- Nothing else needs a change for that date: `icon_seamless`, `icon_d2` and `gfs_seamless` keep their names, and Open-Meteo moves them to DWD's new grids and to RRFS itself.

### Changed: the Czech ALADIN model takes the place of UK Met Office
- UK Met Office is no longer one of the sources. Its model data comes under a share-alike licence (CC BY-SA 4.0), which does not fit a blend shown under our own terms. Its place is taken by the Czech Hydrometeorological Institute's ALADIN model (CHMI, 2.3 km grid, CC BY 4.0), shown as "CHMI ALADIN".
- Where: the forecast's source list, the 7-day outlook and the summit forecast. CHMI ALADIN covers central Europe (measured: from about 40° N to 56° N, from the Channel to the Black Sea) for the next three and a half days, at a finer grid than UK Met Office's 10 km. Inside that area the number of sources stays what it was.
- Outside that area there is one source fewer, because UK Met Office was global: the forecast's sources that answer everywhere are now Canada GEM, JMA, CMA GRAPES and ECMWF AIFS besides the main ones.
- The rain forecast for the next two hours no longer asks UK Met Office's 2 km model, which only covered the British Isles.
- Credits: /terms and the README name CHMI with its licence in place of UK Met Office; the footer's credit list gains "ČHMÚ (CHMI)".
- Old rows of UK Met Office in the rankings keep their name; its weight is no longer used. CHMI ALADIN starts as an average source and earns its weight like every other.
- Open-Meteo requests cost the same in central Europe and less elsewhere (an outlook outside Europe asks six models, 7.8 weighted calls, where it asked seven, 9.1).
- Tests: the recorded Lienz answer gives the same blend (5.5°, 80 %) with the entry renamed; no model id of UK Met Office is asked anywhere.

### Added: the last good forecast is kept for an outage
- When the weather models give nothing (our own Open-Meteo server down and the public service switched off), the 7-day outlook and a summit's forecast now show the place's last good answer, up to 24 hours old, and the rain forecast one up to 1 hour old. The page says when it was made ("Stand: 12. Nov., 13:31", in all 13 languages, the words the summit pages already use). Until now the outlook fell back to one source or an error, the summit view to its retry card, and the rain card disappeared.
- Order when the models give nothing: the kept answer with its time; else, for the outlook, MET Norway as before; else the error.
- A new table `last_answers` holds one row per place and kind, compressed (an outlook 4.6 KB, a summit forecast 6.5 KB, rain 0.2 KB). At most 3,000 rows, about 20 MB at the very most; a normal day has under 1,000. Rows older than 24 hours go at the nightly cleanup.
- A kept answer holds nothing a visitor typed: a place's name is taken from the asking request, and a peak's name is removed before keeping. The key is the town's or the peak's rounded position.
- The CDN keeps a served kept answer for 5 minutes only, so a recovered server shows quickly.
- Why a table and not the CDN alone: measured on a preview (2026-11-12), Vercel's CDN serves a failed route's last good copy only when that copy is past its "serve while rebuilding" window; inside it the copy is lost after one answer. Vercel's own key-value cache has no free amount on the Pro plan.
- Needs `supabase/last-answers.sql` on dev and production before the merge. Without the table the routes behave as before.

### Added, not switched on: a comparison run for our own Open-Meteo server (shadow mode)
- Nothing changes until a setting is set. `OPEN_METEO_SHADOW` is a share (0.2 is one request in five). With it and `OPEN_METEO_SELF` set, the public service answers every request as before, and that share is asked from our own server as well, after the public answer is in hand. Nothing a visitor sees comes from our server in this mode, and no visitor waits for it.
- Each pair of answers is compared value by value and counted: the same, differing (further apart than rounding explains), missing (a value the public service gave and ours did not, for example a model our server does not have) or failed (no usable answer). How long our server took is counted too: within 1, 2 or 4 seconds, or slower.
- The first twenty pairs of a day that are not the same go to the error log as notes, with what differed and where most. The place is kept to one decimal (about 10 km), as everywhere in that log; the notes go after 7 days and do not count as failures for the health address.
- At most two comparisons run at a time, outside the queue the visitors' requests use; more are skipped.
- Ignored while the public service is switched off: there is nothing to compare with.

### Added, not switched on: a switch to our own Open-Meteo server
- Nothing changes until a setting is set. Every server request to Open-Meteo already passes one place (`openMeteoFetch`, `lib/open-meteo.js`); the switch lives there.
- `OPEN_METEO_SELF` (an https address): forecasts, heights and air quality are asked from our own server first, same path and question. A failure (no answer in 4 seconds, an error, a refused token) sends the same request to the public service. After three failures in a row our server is left out for a minute.
- `OPEN_METEO_PUBLIC=off`: the public service is never asked, whatever happens. This is the setting for launch (the free public service is for non-commercial use). A request our server cannot answer then fails like any failed source; the place search and the archive, which our server does not have, are refused without a request.
- `OPEN_METEO_SELF_ID` and `OPEN_METEO_SELF_SECRET`: the access token of the tunnel in front of our server. It is sent to that address only, never to the public service, and a redirect is refused so it cannot follow one elsewhere. An address without https is not used.
- Requests to our own server are counted as `self:forecast`, `self:outlook` and so on, with their number only: weighted calls are the public service's bill and stay what they were.
- Fixed on the way: the check for an Open-Meteo address accepted any host ending in those letters ("evil-open-meteo.com"); now only open-meteo.com and its subdomains.
- Not in this step: serving the last good answer when our server is down, the comparison run (shadow mode), the place search from our own table. Each follows on its own branch.

### Prepared, not switched on: a smaller summits table for an emergency
- Nothing changes for anyone. `supabase/summits-lean.sql` is a prepared script for the case that the database passes 420 MB; it has not been run on dev or production and no job runs it.
- What it would do: keep every hut, every peak with a mark (Wikipedia, Wikidata or a summit cross) and every peak in AT, DE, CH, IT, SI, FR and LI; remove the unmarked peaks elsewhere. Counted on 2026-11-12: 316,865 of 568,262 rows would go; the table would shrink from 206 MB to about 87 MB (measured on a copy in the dev database).
- The price: an unmarked hill outside the seven countries would no longer be found by the search or by "Near you".
- The half-yearly places refresh has the same rule (`keepLean` in `lib/places/rows.js`), switched off (`LEAN = false`). It is switched on in the same hour the script runs on production, or the refresh would load the rows back.
- Test: the script's DELETE runs in a real Postgres and must remove exactly the rows the refresh rule would not keep; the search and "Near you" must still answer afterwards.

### Changed: the privacy notice names the shorter periods
- The privacy notice said the server's error log and the blend history ("consensus snapshots") are kept 30 days. Since today's cleanup change they are kept 14 and 7 days. The notice now says so, in both places and in all 13 languages: a failed request's address stays in the error log for 14 days; consensus snapshots are deleted after 7 days, server error logs after 14.
- German first, the 12 translations follow it. Nothing else in the notice changes.

### Changed: logs are kept a shorter time
- The nightly cleanup now deletes the blend history (`consensus_history`) after 7 days, the error log after 14 days and the station comparison log (`station_errors`) after 14 days. Each was 30 days.
- Notes in the error log that are not failures (`geocode.upstream`, `open-meteo.quota`, `warnings.database`) go after 7 days.
- Unchanged: stored forecasts and bookkeeping rows (up to 72 hours), the job log (14 days), the feedback lesson counters (30 days), the request counter (90 days).
- Why: nothing on the site reads blend history older than a day, the health address reads 15 minutes of the error log and the reports two weeks. It frees about 3 MB now and keeps the three tables from growing.
- The privacy notice still names 30 days for the blend history and the error log. Both now go sooner than it says; its wording is changed separately.

### Fixed: Chinese place names in simplified characters
- Chinese readers now see place names in simplified characters everywhere: the forecast's heading, the search suggestions, recent places and favourites, the notification home city and notification texts, the phone and embed widgets, and summit names on the hiking screens. Vienna is "维也纳", no longer "維也納". The geocoder (GeoNames) and OpenStreetMap often give Chinese names in traditional script; a listed city takes its own Chinese name from `lib/city-names.js`, anything else is converted character by character with OpenCC's table (`lib/zh-hans.js`, `lib/zh-hans-table.js`, Apache License 2.0, made by `scripts/zh-hans-table.mjs`).
- Only what is shown changes. The name a place goes by stays as the geocoder wrote it, because the page sends it back to find the place again and GeoNames files many places under the traditional name only (维也纳 finds Vienna, West Virginia). The forecast answer carries a new `cityShown` where the shown name differs; the search box shows it after a load and still asks by the original. Summit rows: simplified on the way out, and a new load takes `name:zh-Hans` first.
- Traditional-Chinese browsers (zh-TW, zh-HK, zh-MO, zh-Hant) read English, as before: the site has simplified Chinese only.
- The converter loads in the browser only for Chinese readers.

### Changed: the 7-day outlook's sources are scored again on most of their predictions
- The nightly check compares saved predictions with airport weather reports. It asked 40 airports in one request, and the service cuts an answer at 400 reports, so most predictions found no measurement: on 2026-11-12, 11,689 of 14,843 were overdue and two thirds of the decided ones had run out unscored. It now asks two airports per request (72 hours fit), paced, and stops after two and a half minutes; what is left waits for the next night.
- A place with no airport within 60 km is no longer saved for scoring: it could never be checked.
- At most 20 places per region and 6-hour slot are saved. In Europe a slot held 26 on average. This also keeps the table from growing with every new place.
- The night's counts (due, scored, run out, waiting, airports, requests) are now kept in the job log.

### Added: a health address for an outside monitor
- `/api/health` answers 200 when all is well and 503 with a list of problems when not. An outside monitor asks it every five minutes and sends the mail; the site itself sends none, and nothing is added to the pages.
- A problem is: more than 10 errors of our own routes in 15 minutes (a normal week has none; the forecast outage of 2026-11-09 had 22), more than 45 failed requests to outside services in 15 minutes (the week's highest was 30), a scheduled job that has not run in time or ended with an error (warnings and push: 60 minutes, station comparison: 150 minutes, the two daily jobs: 26 hours), or no answer from the database.

### Changed: a route's heights are asked once and kept
- Why: Open-Meteo's elevation service charges one call per point. Every peak's routes were looked up again each week and every point asked again (up to 300 a route, eight routes a peak). On 2026-11-12 a check that opened about twenty peaks cost 22,705 calls in one hour and ran into Open-Meteo's per-minute limit: seven summit forecasts, two rain forecasts and one outlook request failed in that hour.
- Now a route's line is sampled to at most 100 points and their heights are stored for good (new table `route_heights`, by route and by the line's fingerprint). A line the store knows asks nothing, also at the weekly lookup; heights the route cache already holds are taken over without a call. The points between the samples take their height from their neighbours.
- A line longer than 40 km one way is a long-distance trail that passes the peak, not a way up it (Nordalpenweg 01, about 700 km, stood in a peak's list). Such lines are no longer listed among a peak's routes and get no heights from the live service. They stay in the route cache.
- At most 3,000 route points a day are asked, all visitors together (`OPEN_METEO_ROUTE_POINTS`); beyond that a new route is listed without ascent and time until the next day.
- The saved-route repair (`/api/route-heights`) goes through the same store: at most 100 points of a saved route are asked, where it was up to 500. It has its own daily budget of 1,000 points (`OPEN_METEO_SAVED_POINTS`), so it cannot use up what the listed routes may ask.
- Only heights from the elevation service go into the store. A height that came with a request (the summit's, or a saved route's own values) is used for that answer and never stored, so nobody can plant wrong heights for others.
- Counted on their own as `route-heights` and `saved-heights`; `heights` stays for summits and single points.
- Needs `supabase/route-heights.sql` on dev and production before the merge.

### Changed: limits per address for the share card, the RSS feed, the heatmap and the rankings
- Share card (`/api/og/city`): ten new cards a minute per address. A card for a new name costs a forecast and an outlook; over the limit the plain card comes back (the name without weather), so a link preview still shows something. The card's own reads of the forecast and outlook now carry the site's key, so they no longer share one visitor limit between all cards.
- RSS (`/api/rss`): thirty a minute per address, then "429, try again in a minute" (feed readers understand that; an empty feed would read as "nothing happened"). The CDN now keeps a city's feed for 15 minutes, so readers of the same feed share one copy.
- Heatmap and rankings (`/api/heatmap`, `/api/leaderboard`): thirty a minute per address; over that the last answer built on that server comes back, not an error.
- Each limit is far above what a visitor does: the heatmap and rankings pages ask once per visit, and the share card is fetched by link previews, not by browsers. Only requests the CDN could not answer count.

### Added: the layout check measures the forecast's fold-out panels open, in German and English
- `scripts/check-phone-layout.mjs` (also run in CI) opens the Details and Sources panels of the forecast before it measures, and checks the forecast in English as well as in German. 81 page checks instead of 77.
- New measurement: content of an open panel that sticks out of its card is a finding. The forecast page clips anything wider than the screen, so such content was cut off without the page getting wider, and the page-width test could not see it. With a 600 px wide element put into the Sources panel, the check as it was passed and the extended one fails.

### Changed: no safety word in any text of the app
- Summit note (hiking and the summit pages), all 13 languages: "Das ist eine Prognose, keine Garantie." / "This is a forecast, not a guarantee." Before: "keine Sicherheitsgarantie" / "not a safety guarantee".
- Storm warning in English, Chinese and Korean: it ends "Take care." instead of "Stay safe."
- The wording guard now checks every text of all 13 language packs, for the adjective and for the noun with its compounds ("sicher", "Sicherheit…", "safe", "safety" and the equivalents in the other languages). Nothing is excepted. The legal pages (terms, privacy) keep their wording, and the notice WeatherAPI.com requires is quoted there word for word.
- Short WeatherAPI note in the Sources panel, all 13 languages: "… keine alleinige Grundlage für Entscheidungen, von denen Leben, Gesundheit oder Sachwerte abhängen (siehe Hinweis)." / "… not the sole basis for decisions that life, health or property depend on (see the notice)."

### Changed: summit pages show a stored forecast with its time, and a button for the live one
- The 195 summit pages (`/mountains/…`) and the summit teaser on `/hike` are built from a forecast of three weather models, and a built page is kept six hours. Before, each build asked every model and was kept 30 minutes. The page says when its forecast was fetched from the weather models, to the minute and in the summit's own time ("Stand: 12. Nov., 14:07"), and the same at the avalanche danger.
- A button, "Live mit allen Modellen" / "Live with all models", fetches the live forecast of all models and the current avalanche danger. Nothing is fetched without the click. If the live forecast cannot be reached, the stored one stays and the page says so. The page keeps room for the live result, so nothing moves when it arrives. All texts in 13 languages.
- Why: the pages are asked mostly by crawlers, round the clock, and every build cost a full summit forecast (750 requests and 12,215 Open-Meteo calls counted as `summit` on 2026-11-11). A build now costs 5.1 calls and happens at most four times a day per page: at most about 4,000 calls a day on a day without a deploy (195 × 4 × 5.1). A click on the button costs 15.3 calls for a peak in the Alps, unless that peak was asked within the hour.
- Counted apart: page builds as `summit-page`, the button as `summit-live`; the peak view in the app stays `summit`. The button asks the same address as the app, so both share the hourly copy.

### Changed: the footer line and the note under the forecast say what is at stake
- Footer line, all 13 languages (the German is the original): "Vorhersagen können falsch sein. Nicht für Entscheidungen, von denen Leben, Gesundheit oder Sachwerte abhängen: Dafür gelten die amtlichen Warnungen." In English: "Forecasts can be wrong. Not for decisions that life, health or property depend on. For those, follow the official warnings." Before: "Not for safety-critical decisions."
- Note under the forecast, all 13 languages: "Vorhersagen können danebenliegen. Verlass dich nicht allein darauf, wenn Leben, Gesundheit oder Sachwerte davon abhängen." In English: "Forecasts can be wrong. Don’t rely on them alone for decisions that life, health or property depend on." Before it named safety-critical decisions.
- The wording guard now covers both texts in every language. The storm warning, the hiking note and the notice WeatherAPI.com requires keep their words.

### Changed: regional weather models are asked only where they have data
- The forecast, the 7-day outlook and the live summit forecast ask Open-Meteo's regional models (KNMI, DMI, MET Nordic, MeteoSwiss, ItaliaMeteo, NOAA NBM) only inside the area each one covers. The global models are asked everywhere, as before. Nothing changes in what is shown: a model asked outside its area had no values (the recorded Lienz forecast gives the same answer without NBM in the request).
- Why: Open-Meteo charges variables × models, also for a model with nothing to say. Per request: the forecast's model part costs 4.5 calls in the Alps, 3 in New York and 2.5 in Perth instead of 5; the outlook 11.7 in Vienna and 9.1 in Perth instead of 13 (still 13 in Oslo, where all ten models cover); the summit forecast 15.3 on the Großglockner instead of 17.
- Over the places production was asked for in the last seven days, the average is 7.05 of 10 models for the forecast and 8.36 of 10 for the outlook: 3.5 instead of 5 and 10.9 instead of 13 calls.
- The areas were measured on 2026-11-12 by asking grids of places. Each box is the outermost places that answered plus one grid step on every side, so it errs towards asking (`MODEL_BOXES`, `lib/outlook/models.js`).
- Unchanged: the station comparison job (about 110 calls a day) and the rain nowcast (one call whatever the models).

### Added: the layout check follows links to a part of a page
- `scripts/check-phone-layout.mjs` (also run in CI) clicks the footer's copyright link and a disclaimer link, and opens the WeatherAPI notice by its address, on the website and in the app view. It fails when the page does not end on that part. With the fault of 2026-11-10 put back (such links ended at the top of the terms) it reports "the link ended 1722 px away from #copyright". Five more page checks, 77 in all.
- The link to the WeatherAPI notice is not clicked: it only shows while WeatherAPI answers, which a recording cannot promise. The disclaimer sits at the top of the terms, so only the copyright link tells a landing from the top of the page.

## 2026-11-11

### Changed: the privacy notice says what ending notifications does to the stored data
- Privacy notice, "Notifications (app)", all 13 languages (the German is the original): turning notifications off in the app deletes the data at once; turning them off only in the phone's settings deletes it at the next app start; on Android 12 and older the app cannot detect that, so the data stays until notifications are also turned off in the app or the 90 days have passed. Before, the notice only said that turning them off stops them.
- Store checklist (`store/compliance.md`): the deletion answer says the same.

### Added: an off switch for notifications in the app
- The app's notification settings get a "Notifications on" switch at the top. Turning it off deletes the phone's push record from our server at once (token, home city, settings, and with them the planned hikes and the send log), and the screen goes back to "Turn on notifications". A line under the switch says so, in all 13 languages. This works on every phone, Android 12 and older included, and like the rest of the notification settings it is website code, so every installed app gets it with the merge.

### Changed — ready for a plan without Open-Meteo's archive: a neighbour's climate, yesterday from the forecast
- "Warmer than yesterday" on the forecast now reads yesterday from the forecast service's past day, in the place's own time zone. It came from the archive, which Open-Meteo's Standard plan does not include. The value can differ from before: by up to 2° in three places compared on the preview (Vienna 7.0 instead of 5.2, Lienz 7.4 instead of 8.9, Perth the same).
- A place the archive gives nothing for borrows the climate record of the nearest kept place within 25 km and 300 m of height, so the planner and the outlook's normals keep working for new places near known ones. With no such neighbour the outlook shows no normals and the planner says the data is unavailable, as before.
- A climate record now carries the height it was asked for; records kept without one are asked once more.
- New setting `OPEN_METEO_ARCHIVE=off`, unset by default: with it the archive is not asked at all, so a new place costs no failing request first. It is for the day the plan changes.
- `scripts/climate-prefill.mjs` fills the records ahead of the plan change: set A (the sitemap's cities and places asked lately) or set B (A and the larger towns), a set number of places per run with a pause between requests, going on where the last run stopped, every request counted. Not run yet.

### Changed — the store texts: no dashes, no safety wording, the real ground truth
- App Store and Google Play, all 13 languages: no em or en dash left (the sources sentence now reads "including ECMWF, GFS, ICON, MET Norway and the NWS"; the promotional text and the Play release note use commas and brackets).
- The mountain note reads "Forecasts can be wrong. For mountain tours, always check the official mountain weather forecast and avalanche bulletin, and turn back when in doubt." instead of "a forecast, not a safety guarantee", so no store text says safe or safety in any language.
- What the source weights are checked against: "weather stations, airport reports and feedback from people on the ground" instead of "real airport measurements".
- A guard test over every text in `fastlane/metadata` (App Store and Play) fails on an em or en dash and on the safety words of the 13 languages.

### Changed: the app asks for the approximate location only, and turning notifications off deletes the phone's push data at once
- Android: the app no longer declares the precise location permission (`ACCESS_FINE_LOCATION`), so Android offers only the approximate one and the app's location settings lose the "Use precise location" switch. The position was rounded on the phone anyway. Ships with the next native build; a test keeps the precise permission out of the manifest.
- Notifications turned off in the phone's settings after saying yes in the app: at the next app start, or when the notification settings open, the server deletes the phone's push record (token, home city, settings) and with it its planned hikes and send log, instead of keeping them until 90 days unseen. New `DELETE /api/push/register`. This is website code, so it reaches every installed app build with the merge. Android 12 and older report notifications as allowed whatever the setting, so there the record stays as long as alerts go out to it (every send counts as the phone being seen); the off switch in the app (above) covers those phones.

### Changed — the store screenshots on Slate
- The App Store and Google Play screenshots have the link preview's look: the frame behind the phone is Slate with a faint gold glow, like the feature graphic, instead of the blue gradient. The phone pictures and captions are the approved ones, recomposed without a new capture (125 pictures, 13 languages). The Dutch screen 2 keeps its caption until the new capture on 28 November.
- Under the hood: `scripts/store-shots.mjs` frames with `ogBackground('day')` from `lib/og-look.js`. RECOMPOSE checks a lifted phone against the frame the picture was made on (today's or the blue one) and, where a new caption would need a new capture, keeps the picture's caption and changes only the frame.

### Added — the Google Play listing goes up from the PC
- `fastlane android upload_store` uploads the Play listing in all 13 languages: title, descriptions, the Slate icon, the feature graphic and the five phone screenshots of the current store set, which replace the old ones on Play. It never uploads an app bundle, never creates a release, never changes a track; `validate:true` only checks with Google. The service account key comes only from `SUPPLY_JSON_KEY`, a file outside the repository (the lane refuses one inside). Setup in Google Cloud and the Play Console, and the PowerShell commands, in German: `store/play-upload.md`. Test: the lane's safety settings, like the App Store lane's.

### Changed — a place's climate is asked from Open-Meteo once a year, and every request is counted
- On screen the outlook's normal highs and lows and its rainy days stay as they are. A planner month can differ by 0.1°: the place is now asked at the outlook's precision (0.01°), so both read one record.
- The 10-year climate request behind them is asked once per place and year and its result kept in the database (`place_climate`, about 4 KB a place); before, the outlook asked it once a day per place and the planner once a day per city. One request now serves both.
- The request count now includes every Open-Meteo host (the archive and the peak search's geocoding were left out), under the new kind `climate`, and weighs a request the way Open-Meteo's own calculator does: a 10-year request with 2 daily values is 52 calls, not 261.
- Needs `supabase/place-climate.sql` on dev and production first. Without the table the site works as before and asks once a day.

### Changed — the terms: acceptance by use on the website, mountain sports in the safety section, credits in each language
- Website: the one-time bar now reads "By using MetaBlend you accept the Terms of Use" in all 13 languages. The site works without a click, so the bar no longer ties acceptance to its button; the button stays and puts the bar away. The app's first-start notice is unchanged.
- Terms: a sentence near the start says that using the website means accepting the terms, and that the app asks once at first start with "Continue". All 13 languages, German first.
- Terms, "Not for safety-critical use": hiking, mountaineering and ski touring join the list, and a new sentence says to always check the official mountain weather forecast and the official avalanche bulletin of the region for mountain tours and avalanche danger. All 13 languages.
- Terms, "Data sources & attribution": what stands around the credit lines (what the data is used for, that it is blended with other sources) is in each page's language; it was English on every page. The credit lines themselves stay in the words their providers ask for.
- No em or en dash is left on the legal pages in any language: 45 went from the terms and 126 from the privacy notice (colons, commas, full stops; a plain hyphen in the authority's house numbers); the imprint and the support page had none. A test fails if one appears again.
- Privacy notice, Spanish: one verb in the tester sentence now uses the formal address like the rest of the notice.

### Fixed — a summit page no longer fails for half an hour after one bad moment, and stays in the app
- A summit page whose forecast was unavailable for a moment kept failing for up to 30 minutes for everyone, because the empty answer was kept with the page's data (Großglockner, 2026-11-10, about 22:20 to 22:50 UTC). It now asks once more, fresh, before it gives up.
- When the summit forecast really can't be had, the page shows the peak and the card the app's summit view shows ("The summit forecast could not be loaded." with Retry), instead of "Something went wrong". It still answers 500, so search engines come back and no empty page is kept.
- Inside the app, a page that fails on the server stays in the app: tab bar and app view, not the website's header. Before, such a page lost app mode because its start script never ran.
- Under the hood: `lib/hike/summit-fetch.js` (loadSummit: an unavailable answer is asked again under a key of its own, since Next keeps every 200 for 30 minutes and /api/hike sends "unavailable" with 200), `app/mountains/[peak]/error.js`, and `restoreAppMark` (lib/app-client.js) decides from the browser when the start script left no verdict. Tests: a kept unavailable answer gets the forecast on the second ask, a still unavailable one fails, and app mode without a verdict. Checked against a stand-in API that answers "unavailable" once: main's build stays at 500 and loses app mode, this branch answers 200 in the app.

## 2026-11-10

### Changed — Slate on the home screen, the splash screen and the store listing
- Adding metablend.app to a phone's home screen now gives the Slate icon (a white M and a gold B on dark slate), the same as the app's new default. Before, it was Sky.
- The app's splash screen is plain Slate with the white and gold letters, instead of the sky gradient with clouds (iPhone and Android; ships with the next native build).
- The Play listing's icon is Slate, and its feature graphic has the link preview's look: Slate with a faint gold glow from the top, no navy gradient. The App Store icon comes from the app's own icon set, which is Slate already.
- Under the hood: `generate.mjs` draws the website's icons and the splash from the default app icon (`icons.mjs`) instead of the Sky theme; the browser tab keeps its cloud. `store-shots.mjs` takes the feature graphic's colours from `lib/og-look.js`.

### Changed — the code is source-available under the Functional Source License
- MetaBlend's code is under the Functional Source License 1.1 with Apache 2.0 as its future licence (FSL-1.1-ALv2, a Fair Source licence) instead of "all rights reserved": it may be read, run, changed and shared for any purpose except a commercial product or service that competes with MetaBlend, and each version also becomes available under the Apache License 2.0 two years after it was published. `LICENSE` is the official text with the copyright line "Copyright 2026 Rene Kostmann"; both package files name the licence.
- `THIRD_PARTY_NOTICES.md` lists the software and fonts MetaBlend ships (33 components: the npm packages, Leaflet, Hanken Grotesk and Geist Mono, the apps' native libraries) with their licence texts; `node scripts/third-party-notices.mjs` writes it again after a dependency changes.
- `CONTRIBUTING.md`: no outside code for now, issues are welcome.
- The terms page says the same in all 13 languages (the German is the original): its copyright section names the licence, what it allows, the two years, and that the MetaBlend name and logo are not covered by it. Before, it said "all rights reserved" and that publishing the code granted no licence.
- The website's footer reads "© 2026 Rene Kostmann" in all 13 languages and leads to that section of the terms. "All rights reserved" is gone from it.
- A link to a part of a page opens at that part (the footer's copyright line; the WeatherAPI notice from the sources panel). Before, such a link from another page ended at the top of the page.

### Added — eleven app icons, Slate the new default (next native build)
- More → App icon offers eleven icons: Slate (the new default: a white M and a gold B on the site's dark slate), Glow, Gold, Light, Pale gold, Summit, Weather, Sources, Mono, Winter, and Sky, the icon until now. Automatic and Dark are gone: on iPhone every icon has its own dark and tinted version, which follow the Home Screen setting.
- Android: an icon picked before the update stays; everyone else gets Slate. Each icon is an adaptive icon: the scenery fills the whole layer, the letters sit inside the safe zone, and themed icons show the letters.
- The picker shows only in app builds that have the new icons. Builds from before keep their icon and show no picker until they update.
- Under the hood: `scripts/brand/icons.mjs` holds the eleven designs (each with its icon, iOS dark and iOS tinted look, split into scene and mark for Android); `generate.mjs` writes the iPhone sets (the primary AppIcon is Slate, the ten others are alternates), one Android launcher entry per icon and the picker's previews. The website's icons and the splash stay Sky. Both native plugins report the icons the build has. Tests: the choices, builds from before, and that every icon has its preview, label, iPhone set and Android launcher entry. Checked on the Android emulator (Pixel 6): the picker with eleven icons, a switch to Summit, and the launcher showing Summit. The iPhone side is not built here.

### Phone layout check: its browser profile goes after a failure too
- The check starts its browser through the same launcher as the accessibility check and the store screenshots (`scripts/lib/browser.mjs`), so its profile (about 400 MB) is removed also when the browser never opens its debugging port, the run hits its time limit, or the run ends in an error or with Ctrl+C. Before, only the normal end removed it.
- A live request that reaches nothing now says so with the network error ("answered nothing (ECONNREFUSED)") instead of "answered TypeError".

### Added — the imprint is linked from the app's terms notice
- The notice on the app's first start links to the imprint as well, next to the terms and the privacy notice, in all 13 languages: the imprint has to be reachable at all times, and until the notice is passed the More tab is not.
- Phone layout check: the app's notice without a link to the imprint is a finding.

### Fixed — contrast: the Rankings link in both themes, the coloured headlines in the light theme
- The "Rankings" link at the end of the most accurate sources (forecast page, website) is underlined, in both themes. Its gold read at 1.76:1 against the grey text around it in the light theme and 1.19:1 in the dark one; no gold reaches 3:1 against that text and 4.5:1 on the page at once, so the underline marks it. Its colour is unchanged.
- The green, blue and orange headlines (a good window, rain, a warning) are a touch darker in the light theme and read at 4.61:1 on their tinted box over the sky, where they read at 4.31, 4.27 and 4.24:1: green #127e4b to #117948, blue #1d6dca to #1c68c0, orange #bb4a00 to #b24600. Green still means agreement and dry; the same three colours read a little darker everywhere in the light theme. The dark theme keeps its colours.
- Accessibility check: no serious or critical finding left in either theme (18 pages, 4 dark skies and 2 light ones). Before: 14 in the light theme and 20 in the dark one.

### Fixed — the home page showed two headers
- The website's home page showed the site header twice whenever the host had rendered the page again after its hour. The page then believed its address was "/index", the host's own name for it, and the header that every other page gets did not recognise the home page. "/index" now counts as the home page, for that header and for the app's tab bar (where no tab was marked). Seen live on 2026-11-10 from 17:16 UTC; deployments a day old do the same when their home page is rendered again.

### Checks cost no weather quota, and only the live site counts visits
- Plausible, Vercel Web Analytics and Speed Insights load only on metablend.app (and in the apps, which open it), no longer on preview deployments or local builds (`app/components/SiteAnalytics.jsx`).
- The phone layout check takes the pages' data from a recording (`scripts/layout-fixtures.json`: every `/api/` answer and the search box's place suggestions) instead of production, so a run after a deploy asks the weather sources only for the two live requests it starts with (the Vienna city page's forecast and the Großglockner summit page's), which still turn it red when the production API is broken and which those two pages read next. `RECORD=1` records the answers again. It also fails when analytics load on another host than metablend.app, or none load on metablend.app.
- The two live answers are recorded too, and the check fails with "re-record fixtures" when a live answer's shape (its keys and their types) differs from its recording, so a renamed or removed field in the API cannot go unnoticed behind an old recording (`scripts/lib/shape.mjs`). Keys that are data (the forecast's weights and scores per source) and the `cached` flag are not counted as shape.
- The accessibility check and the store screenshot runs block the analytics like the layout check and fail if any got through (`scripts/lib/analytics-block.mjs`).
- Both also pick a free debugging port like the layout check (they were fixed at 9377 and 9371), so two runs at once never share a browser, and remove their browser profile when they end, also after an error or Ctrl+C (`scripts/lib/browser.mjs`); a profile is about 400 MB, and 85 left behind by earlier runs (4 GB) were removed from this PC.

### Added — MetaBlend on Instagram, TikTok and X
- Plain links to MetaBlend's Instagram, TikTok and X profiles in the website footer, on the support page and as a small row in the app's More tab. The marks are drawn on the page: no embed, script or share button from the networks, so nothing loads from them until someone follows a link. A test renders all three places and fails if a link is missing or anything from the networks is on the page.

### Added — a Terms of Use notice: the app's first start, and the website's one-time bar
- The app shows a notice once, on its first start: with "Continue" you accept the Terms of Use, the privacy notice is linked as information, and there is the one button. Until it is passed nothing else of the app shows; the terms, the privacy notice and the imprint can be read from it. In all 13 languages.
- On the website the one-time bar at the bottom of the forecast page carries the same two sentences and the same button instead of the cookie line. It blocks nothing.
- The device keeps the version of the terms the notice was passed for, in its own storage, which never reaches our server. When the terms change in substance, the version in `lib/terms.js` changes with them and the notice comes once more, saying that the terms have changed.
- Privacy notice, "What stays on your device", in all 13 languages: it names that kept version, and no longer a consent. The cookie that remembered the OK on the cookie line is not set any more and is removed from devices that still have it.
- Layout check, accessibility check and store screenshots mark the notice as passed, so pages are captured as before; the layout check and the accessibility check also look at the notice and the bar themselves.

### Changed — link previews in the current design
- The cards chats and social networks show for a MetaBlend link are on Slate with the faint gold glow where the sun is, white text and gold only for "Blend" and the address: the start page (which every page without its own card shows: cities, summits, airports, hiking), the language pages in all 13 languages (one design now, the start card is the English one) and a shared city (the glow by the city's time of day, none at night; the moon lavender, clouds neutral, as in the app). The old navy and sky gradients are gone.
- A shared city's card no longer leaves a gap after longer names ("Tokyo , Japan").
- Under the hood: lib/og-look.js holds the card colours and the glow; app/components/OgCard.jsx is the start and language card; the card font subset holds the English letters too, and its glyph test covers English.

### Changed — meta tags without dashes
- Search results and link previews show no em or en dash any more: page titles, descriptions, Open Graph and Twitter cards on every page type, the landing pages in all 13 languages ("MetaBlend · Eine Vorhersage aus bis zu 20 Wetterquellen") and the RSS feed titles. Subtitles take a colon ("Großglockner Weather: Summit Forecast (3798 m)"), the brand a middle dot. The site description is 150 characters instead of 178.
- Under the hood: the site-wide metadata moved to lib/site-metadata.js; a new test (lib/meta-wording.test.js) reads every page type's meta texts in every language a page has, with the layout's title template, and fails on an em or en dash or a safety word. The test hooks resolve next/og and next/headers.

### Fixed — phone layout check: two runs at once no longer share a browser
- Each run's browser picks a free debugging port (it was fixed at 9441), and the first line of the output names it. On 2026-11-10 two sessions ran the check at once on 9441: one run stalled for 25 minutes, the other saw a website page "opened as the app".
- The app pages and the website pages run in two fresh browser contexts, so nothing the app pages set (the app flag, cookies, storage) reaches the website pages.
- Time limits: every browser call 45 seconds, a page 2 minutes (the page is named and the run stops there), the whole run 20 minutes. A normal run takes 6 to 6.5 minutes on CI (346 to 380 s over 27 runs) and about 5 minutes on a PC through DATA (315 to 316 s, also with a second run going at the same time). The last line counts the page checks and gives the time.
- At the end the browser is closed over DevTools and its profile folder (about 400 MB) removed; a killed browser kept it locked, and every run left one behind in TEMP (34 folders, 13.8 GB on one PC by 2026-11-10).
- Proof against the local build of this branch with DATA: three runs, 68 of 68 page checks each, two of them at the same time on ports 61795 and 58954; a run against a closed port stops after one page and leaves no profile behind.

### README for launch
- The README is rewritten for visitors, journalists, store reviewers and developers: what MetaBlend is, how the consensus works, features, data sources and credits as on /terms, platforms and links, tech stack, local development, license (pending) and a note on AI-assisted development. No dashes; a wording test keeps em and en dashes and "safe" out of it.
- The README links MetaBlend on Instagram, TikTok and X, and "What is consensus forecasting?" on the start page, which now has the address metablend.app/#how-it-works.
- The README's technical sections moved unchanged to `docs/how-it-works.md`; `.env.example` lists every environment variable with no values.

### Changed — push alerts ask the rain nowcast only where it can lead to an alert
- The quarter-hourly rain run asks the rain nowcast for a home place only when someone there has rain alerts on, it is not the place's quiet hours (22:00 to 07:00, when no rain alert goes out) and the outlook shows a chance of rain in the next 3 hours: an hour with 10 % or more, or any source calling rain. Before, every home place was asked every quarter hour, 96 requests to Open-Meteo a day each, rain or shine.
- Rain is looked at every 30 minutes instead of every 15: a "rain soon" alert is for rain starting in 10 to 60 minutes, so every start still meets a run, and the alert comes up to 15 minutes later than before. Official warnings keep their quarter hour; the run between two rain runs sends only those.
- Homes in the same 0.1° cell (about 11 by 8 km) share one nowcast per run, asked at the cell's position, which is up to about 6 km from a home. The alert rules and texts are unchanged.
- The run's summary (job_runs) says how many nowcasts were asked and how many home places were skipped.

### Fixed — place names in your language
- The forecast shows the city in your language where Open-Meteo has the name ("Vienna" searched in German reads "Wien"), and the country in your language from its ISO code ("Österreich", "オーストリア"); before, every visitor read the country in English. Recent, Favourites and the share text take that name.
- The country is named from its code in the reader's language everywhere a place is shown: forecast header, search suggestions, city pages, planner, the home city picker in Notifications and the share preview image.
- A long city name in the header wraps between words only (Japanese, Chinese, Korean included), and the refresh button stays beside it.
- Under the hood: /api/forecast and /api/planner send `cc`, the ISO code; one of our towns is named in the visitor's language by an Open-Meteo id lookup, once per language, kept 30 days. Test: the route and the header line in German (Wien, Österreich), Japanese and English; the golden recording gains `cc`.

### Changed — the hours always start now; the outlook is kept 2 hours, the summit forecast 1 hour
- The hour strip, the Today, Tomorrow and 7 days tabs, the headlines and the best time outside always start at the current hour of the place: the page works out "now" itself, also when the hour turns on an open page and after midnight. Before, they started at the hour the server had built its answer for, which could be 90 minutes back.
- The outlook is kept 2 hours instead of 30 minutes, then 30 minutes more while a new copy is built: never older than two and a half hours. The models behind it change every few hours; the conditions right now (15 minutes) and the rain nowcast (10 minutes) are not affected. About a third fewer outlook requests to Open-Meteo at today's traffic (734 a day to about 470), and the push job's share falls from 48 to 12 a day per home place.
- The summit forecast is kept 1 hour instead of 30 minutes, then 30 minutes more: 90 minutes at most, as before.
- The city pages, the embed widget and the share image read the outlook the same way (`lib/outlook/at-now.js`); push alerts and the app's widgets already did.
- Phone layout check: it waits up to 30 seconds for the browser on the CI runner and says so when it does not start (run 29 failed after 10 seconds without loading a page).

### Added: a support page
- metablend.app/support in all 13 languages: the contact address, how to send feedback from the app, five common questions (where the forecasts come from, why MetaBlend differs from other apps, notifications, deleting your data, relying on it alone in the mountains) and the legal pages. The website footer links to it as "Support"; the app shows no footer and is unchanged.
- The App Store support URL is now https://metablend.app/support in all 12 languages (live with the next upload). The page is in the sitemap and in the phone layout check (17 pages); a test renders it in every language.
- Japanese footer: "All rights reserved" now reads 無断転載を禁じます. The other 12 footers were checked and are translated; a test keeps Japanese, Chinese and Korean footer lines from staying English.

### Changed — the app's header and the store listing
- The Beta badge next to the logo is gone for launch, in the app as on the website.
- On a phone in German, Czech or Japanese, the refresh button stays next to the city name; a long name wraps instead of pushing the button onto its own line.
- Store screenshots: captions with no dashes and no claims of safety, reliability or accuracy, screen 2 "The week ahead and where the sources agree", screen 4 "The best window for the summit"; the hiking screens stand in Lienz, so the list shows the Alps; screens 4 and 5 show an open summit window and a favourable start with real data; the Play feature graphic says "One forecast from up to 20 sources". The capture script refuses a caption that breaks these rules.
- Store screenshots in Japanese, Chinese and Korean no longer split a word across caption lines (Japanese and Chinese break only between words, Korean only at spaces), and their captions are set in Noto Sans on every machine. Screen 2 drops the comma before "and" in English, German, French, Spanish, Italian and Portuguese; Dutch follows with the final capture.

### Fixed — forecasts with missing sources: Open-Meteo through one gate
- At most four requests to Open-Meteo are in flight per server instance, whatever asks (forecast, outlook, rain nowcast, summits, route weather, planner, calibration); the rest wait their turn, and the same request asked twice at the same moment is sent once. A forecast miss sent eight at once and a burst of places many times that; Open-Meteo refused some of them and the blend went thin (Vienna with 10 of 20 sources for two minutes during the store run on 2026-11-10; 82 thin blends in a day). The summit forecast's own gate, which took its refusals from 47 a day to none, is now this shared one.
- A forecast request Open-Meteo refuses for being one too many at that instant is asked once more after 300 ms (the summit path already did); its limits per minute, hour and day are not asked again.
- Toronto, Vancouver, Prague and other places inside the area of NWS or Bright Sky that those services do not cover no longer count as a failed source: their forecasts were marked incomplete and refreshed every 2 minutes instead of 15.
- A request's time limit (5 seconds for a forecast source) starts when the request leaves the queue, not while it waits its turn: in a burst of twenty places the last in line waited longer than that and would have given up without having asked. The wait has its own limit of 10 seconds: a request still without a turn then counts as failed, so a flood of places cannot hold requests open without end.
- The thin-blend log (error_log, scope forecast.partial) now says what Open-Meteo answered to each failed request: status, reason and which request.
- The Open-Meteo count (open_meteo_calls) now covers everything asked of the forecast host: outlook, rain nowcast, summits, route weather and terrain heights, next to the forecast, the planner and the calibration. Figures from the day this goes live are higher than, and not comparable with, earlier days. The outlook's 10-year climate request and the peak search's name lookup are not counted.
- The count is kept per kind of request: forecast, geocoding (a city name looked up), outlook, summit, nowcast, route, heights, planner and shadow (the station calibration's five summits). Each row has the plain number of requests and the weighted calls; rows from before the split are `unsplit`. Needs the new `kind` column (supabase/open-meteo-calls.sql, run on dev and production before this went live).

### Legal and privacy
- “My location” no longer shows the device’s position to a third party. The phone rounds it to 0.1°, about 10 km, and asks our own server (`/api/place`), which names the town from our own list (of the towns within 10 km the one with the most people for its distance, in the visitor’s language) and asks OpenStreetMap’s Nominatim, with the same rounded position, only where no town of 5,000 and more is that close. BigDataCloud is gone from the site, the content policy and the notice.
- Maps load Leaflet from our own site (`public/vendor/leaflet-1.9.4`: the published 1.9.4 files, their hashes checked by a test) instead of unpkg.
- /privacy, German first, all 13 languages: the app’s cookie metablend_app and its 30 days; stored forecasts go after up to 72 hours (it said about 48); the list of summits near you rounds the position to about 5 km, the searches to about 10 km; map tiles, the rain radar and search suggestions come straight from the browser, so those providers see the IP address and the map area or the typed text; BigDataCloud and unpkg are no longer named; the retention paragraph has no dashes left. Store answers (`store/compliance.md`): precise location is not collected any more; untick it in Play’s Data safety form once this is live.

### Changed — nine Open-Meteo requests per forecast miss instead of twelve
- ECMWF IFS, NOAA GFS, DWD ICON and Météo-France share one Open-Meteo request instead of one each, and nothing a visitor sees changes: the shared request reads each model at Open-Meteo’s 15-minute step, the value its own request gave (compared live for Lienz and Perth, every field equal). UV, air quality, the current-conditions details and yesterday’s temperature are kept an hour per place in memory, so four of the nine are asked once an hour per place. By Open-Meteo’s counting (variables × models) a forecast miss costs 12 calls at most, 8 while the hourly values are kept, where it cost 14. A golden test (lib/forecast-golden.test.js, scripts/record-golden.mjs) replays a Lienz miss recorded through the old twelve requests and gets the same blend, source by source, from the new nine.

## 2026-11-09

### Store listing
- The App Store text and screenshots can go up from the PC with fastlane (`fastlane/Fastfile`): an en-US text-only lane for a first check and a lane for every language with screenshots. No build upload, no submission, no release; the App Store Connect API key comes only from environment variables and must live outside the repo. Google Play has a placeholder lane. A project test pins those settings.
- App Store keywords rewritten in all 12 languages (live with the next upload): no words the name or subtitle already carry, no "consensus" or ECMWF; rain radar, mountain weather, storms, avalanches and routes instead, each within 100 characters.
- App Store copyright set: "2026 Rene Kostmann" (`fastlane/metadata/copyright.txt`, one field for all languages).
- New store test: no store text or screenshot caption names an old source count (16 or 26; production has up to 20). The subtitles already say "up to 20" in all 12 App Store languages and stay within 30 characters (existing limits test); support and marketing URLs stay https://metablend.app.

### iPhone app (next native build)
- iPhone only, finished: the last iPad setting (the iPad's screen orientations) is gone from the app's Info.plist; the app and its widgets were already iPhone-only. iPads run the iPhone version. A project test keeps it so: no iPad keys in any Info.plist, and store screenshots for iPhone and Android phones only.

### Tests
- Play production access answers (`docs/play-production-access.md`) fit Google's 300-character limit per text field: seven answers, each with its count, plus the two choices. `lib/play-answers.test.js` fails if an answer is longer than 300 characters, its stated count is wrong, or it has an em or en dash or the word safe or reliable.
- Recent places: the home page's first load decides in one tested helper which place goes into Recent (a place typed into the error screen's search, never a link, the start city or a resumed load); the test renders the error screen's form instead of reading its source, and fails if the decision or the form's mark breaks.
- New guard (`lib/source-match.test.js`): a test may not check an app/ code line only by its source text. It flags tests that read an app/ file and match its text while rendering, calling or requesting nothing from app/; bans (text that must not appear) don't count, and an opt-out comment must give a reason. 18 existing tests flagged: one fixed with a render (the tile's classes), 17 opted out with their reasons, plus the Recent test above.
- Route behaviour tests for the scheduled jobs and the summit forecast, with every outside call faked (`lib/test-route-fakes.js`, the forecast route test's pattern): each of the five jobs writes one job_runs row under its own name and none when refused; the cleanup prunes job_runs after 14 days and WeatherAPI rows after an hour; the hourly station calibration purges them on both exits, after the weights are saved; /api/hike answers an Open-Meteo refusal with 200, unavailable and no-store, the summit page throws on it and the widget answers 502. Four source-match opt-outs gone (one stays for the peak view, which fetches in an effect). The test hooks load the app's JSON imports and give server pages notFound().
- The source-match guard reads test files with a parser: a test generated inside a loop is judged on its own, together with the loop that feeds it, and paths listed between tests no longer count against the test before them. The job-log route test is back to its plain form (a list of route paths, each imported inside its test). Over the whole suite with every opt-out removed, the old and the new guard flag the same 13 tests.

### Legal and privacy
- /terms: the liability section is rewritten, German first, all 13 languages, five paragraphs each. Forecasts are probability statements that can be off; MetaBlend is a planning aid that replaces no official warning, avalanche report or judgement on site; the Aviation pages are not for flight preparation; the exclusion covers slight negligence only, and intent, gross negligence and culpably caused injury to life, body or health are expressly not excluded (§ 6 Abs. 1 Z 9 KSchG); uninterrupted availability is not promised. A test checks in every language that all three exceptions stand in the not-excluded sentence, none of them in the exclusion, and that the availability sentence closes the paragraph, so no translation is wider than the German.
- /privacy: the ImprovMX sentence names the standard contractual clauses of its data processing agreement (version of 9 September 2026 with Annexes I–III, countersigned by both sides on 2026-11-09) and says that ImprovMX keeps only basic mail metadata (log level Minimum) for 7 days — German first, all 13 languages, add-only.
- /terms: the WeatherAPI.com end-user disclaimer now stands in WeatherAPI’s own words, with a German version beside it. The Sources panel shows one short line in the visitor’s language whenever WeatherAPI data is in the blend, linking to that notice (13 languages).
- /privacy: WeatherAPI named as a processor for the coordinates we send (data processing agreement signed 2026-11-09, Art. 28 GDPR) — German first, all 13 languages, add-only.
- Data retention, WeatherAPI: it feeds only current conditions, no forecast values are stored anywhere; its rows already go after the hourly scoring (60-minute cap), and the daily cleanup now purges any older than an hour should an hourly run be missed. The Vienna test fixture carries no WeatherAPI reading any more.
- WeatherAPI can be called through the EU-only hostname its data processing agreement offers (clause 9.6): WEATHERAPI_HOST names it, api.weatherapi.com stays the default.

### Fixed — a model missing from Open-Meteo’s shared answer makes the blend thin
- Sources that came back empty without failing (a global model absent from Open-Meteo’s multi-model answer, or that request refused) did not count toward partial, so a thin blend was kept 15 minutes: Vienna showed 10 of 18 sources with one failed source reported. Now the shared request is null when refused and the global models missing from its answer are named with the failed sources (partial: true, 2-minute copy, listed in the error log); regional models may be absent outside their area.

### Changed — a city search no longer needs Open-Meteo
- A searched city is found in our own towns first (GeoNames places of 5,000 and more, by any of their names, the most populous first, the nearest when the search came from somewhere; the visitor’s spelling is kept, “Wien” stays “Wien”), then in a 30-day cache of Open-Meteo’s geocoding answers, and only then at Open-Meteo, whose answer is cached and whose ask is logged (scope geocode.upstream). The English name a place is filed under is still Open-Meteo’s, looked up by id and cached 30 days. The geocoder moved to lib/geocode.js. Needs supabase/geocode-cache.sql on dev and production.

### Added — our own count of Open-Meteo requests
- Every request to Open-Meteo is counted per UTC day and hour, weighted the way Open-Meteo counts API calls (one per request; more than 10 variables or more than two weeks count fractionally; every location and every model counted on its own, which their page leaves open). The error log gets an entry at 70 % and 90 % of the free tier’s 10,000 a day. Needs supabase/open-meteo-calls.sql on dev and production; rows are kept 90 days.

### Fixed — a blend thinned by Open-Meteo’s daily limit is kept 15 minutes
- When Open-Meteo answers that its daily limit is used up, its sources stay away until midnight UTC, so a blend missing them keeps the full 15 minutes instead of the 2 minutes a thin blend otherwise gets; refetching every 2 minutes would only hit the limit again and load the other sources. The thin-blend log entry says when the limit was the cause.

### Changed — the rain nowcast is kept 10 minutes
- The next-two-hours rain answer for a place is kept 10 minutes instead of 5, in memory and on the CDN: half the Open-Meteo requests for the same places. The steps are 15 minutes apart, so the picture does not change within that time.

### Added — a run log for the scheduled jobs
- Cleanup, calibration, push dispatch, warnings refresh and the hourly station calibration each write one row per run to job_runs (started, duration, status, error, a summary with the station calibration’s skip reasons), kept 14 days, so a failed night run is visible the next morning. A thin forecast blend is logged too (scope forecast.partial). Needs supabase/job-runs.sql on dev and production.

### Fixed — a thin blend is not kept for long
- When a weather source that was asked fails, or Open-Meteo’s shared model request comes back empty, the forecast is kept for 2 minutes instead of 15, in memory and on the CDN, and carries partial: true; a full blend keeps its 15 minutes. Lienz had shown 10 of its 19 sources for a quarter of an hour. (A first version of this change broke the forecast route for two minutes on 2026-11-09 and was reverted.)

### Fixed — summit forecasts when Open-Meteo is busy
- Summit requests to Open-Meteo go through a gate: at most four in flight per server instance, the rest wait their turn, and visitors asking for the same peak at the same moment share one request. The bursts behind the "Too many concurrent requests" refusals came from parallel summit requests on cache misses.
- When Open-Meteo refuses a summit request with "Too many concurrent requests", the request waits a moment and tries again instead of giving up; the three-model fallback gets the same second try. If nothing comes back at all, the summit API no longer answers with a server error: the peak page shows its retry card, the summit pages are regenerated on the next visit, no plan notification goes out, and the widget says the forecast is unavailable. Until now every such moment was a 502.

### Changed — the beta banner is gone
- The amber "work in progress, early beta" banner on Rankings, Heatmap and Planner, and the matching line on the home page, are replaced by one calm sentence in all 13 languages: forecasts can be wrong, do not rely on them alone for safety-critical decisions. No beta wording anywhere in it.

### Changed — wording
- No em or en dashes in the app’s and website’s texts any more, in all 13 languages: a sentence dash is now a full stop or a comma, a time range a plain hyphen. A test keeps every language pack that way.

## 2026-11-08

### Changed — the moon in lavender
- At night the moon icon is a soft lavender-grey in dark mode; the pale blue-grey read as white next to the rain blue. Light mode shows the same lavender, darker (4.7:1 on its tile), so the moon is one colour family in both.

### Fixed — the peak page stays put (app)
- With the phone's "reduce motion" setting on, the app's peak page could be dragged sideways into empty space. The hour-by-hour row now scrolls only inside its own strip, on every page that has one.
- The summit hours, the summit week and the route stages show the coloured weather icons too; they still showed emoji.

### Added — a phone layout check on every push
- After each push to main is live, GitHub Actions loads 16 pages of metablend.app at phone width, as the website and as the app, with and without reduced motion, and fails if a page scrolls sideways or any text is below 13 px (`scripts/check-phone-layout.mjs`, also run before every merge).
- The check never counts as a visit: it sends its own user agent and loads no analytics (Plausible, Vercel Analytics, Speed Insights). Pushes that only change docs, the changelog or tests skip it.

### Fixed — the app opened on the website layout (iPhone build 3)
- The app showed the website layout without its tab bar once the "sources" fold had ever been opened: the fold read that remembered choice during the browser's first render, which then differed from the server's HTML, and React rebuilt the page without the app and theme marks the boot scripts had set. Remembered fold states now apply after hydration. The app mark and the theme are also put back after any rebuilt page, and a test renders the start page as the server and as a returning app user's browser and requires both to match (not WebKit-specific: the same happened in Chrome with that storage). The temporary diagnostic line and its error hook are removed again.

### Changed — weather in colour (website and app)
- Weather icons are in colour: the sun gold, the moon pale blue-grey, clouds neutral, rain, snow and storms in the rain colour; partly cloudy shows a gold sun beside a neutral cloud. The same everywhere: hour tiles, the temperature at the top, the Today, Tomorrow and Week lists, city and summit pages and the embed widget.
- In the app the weather icons were emoji; it now draws the same icons as the website.
- Every rain chance in the hour tiles is in the rain colour with its drop, at 13 px in the app too; from 20% it is also bold. In light mode it reaches 4.56:1 contrast (AA asks 4.5:1).
- Dark mode's sun glow is five points stronger: 17% at sunrise, 15% by day, 20% at sunset, still none at night. Grey text where it is brightest keeps 6.5:1 or more.

### Changed — 13 px is the smallest text in the app too
- The app shows the website's pages, so it now keeps the website's minimum: tab labels, the times and rain chances in the hour tiles, section labels, table headings, the summit, city and airport pages are all 13 px or larger (they were 10 to 12 px).

### Changed — the forecast page on a desktop
- From 1024 px wide, "right now" is one band: the temperature beside its details (wind, cloud, visibility and the rest), always open. The forecast runs full width below, and Sources and "How's the weather where you are?" sit side by side. Phones and the app are unchanged.

### Changed — the app matches the website
- The app's forecast opens on the website's hero: the temperature, the condition, how far the sources agree and one sentence on their spread. Wind, cloud, visibility and the rest are in the "Current details" row below, as on the website, instead of a dropdown under the hero.
- The app no longer counts down to the next refresh; it still refreshes on its own.
- In the app, the Sources panel, Rankings, the Planner's two charts and the summit pages' day table use the website's layouts.
- The Planner's temperature bars are the brand gold in the app too; in dark mode they were orange. Its rain bars use the same rain colour as the website.

### Fixed — the app's start screen
- When the app opened, its start screen showed the website's layout and ignored light mode. The start page is rendered on the server, and the app's old hero differed from it, so the page was rebuilt without the app's marks. Both now render the same, and a test keeps it that way.

### Fixed — light mode on the start page
- In light mode the start page switched to dark a moment after it loaded. The cached page said "updated 5 min ago" while the browser counted 15, the page was rebuilt over that one line, and the rebuild lost the light theme (in the app also its app layout). Clock text may now differ and corrects itself within a second; a test keeps it that way.

### Changed — hour by hour, easier to read (website and app)
- Every hour has its own small tile, a shade lighter than the card in dark mode and a shade darker in light mode, evenly spaced.
- The temperature leads each tile: largest, bold and in ink. The time above it is clearer, the weather icon a little larger.
- The current hour's tile has a fine gold edge, so "now" is clear at a glance.
- Rain chances below 20% stay quiet; from 20% they turn the rain colour and a little bolder. Every text in the strip reaches AA contrast in both themes (a tester's feedback).

### Changed — dark mode by day
- The gold sheen at the top of the page by day is twice as strong (10%), so it shows on a phone; text under it still reaches AA contrast.

### Fixed — Recent places
- A place typed into the search on the "page not found" or error screen (Los Angeles, for example) now goes into Recent like any other search. Links someone sent, widgets and notifications still stay out of it.

### Security
- A failed summit, outlook, rain-nowcast, route or route-weather request no longer tells the visitor which upstream service last failed and what it answered (that detail was the server's last failure from anyone's request); it still goes to the error log. Test: lib/public-errors.test.js.
- supabase/enable_rls.sql also takes every table grant away from the public anon and authenticated roles (RLS already denied them every row); ran on dev and production on 2026-11-08.
- Feedback lessons are capped at 24 per region per day in the database (supabase/feedback-lessons.sql, the owner runs it on dev and production), on top of one per city per half hour; until it has run, the route falls back to the old function.
- Preference cookies carry the Secure flag.
- A report-only Content Security Policy on every page: nothing is blocked yet, violations show in the browser console.
- The error log drops the phone's position from a failed request's address and rounds other coordinates to about 10 km.
- WeatherAPI's values are kept only until the next hourly calibration has scored them, within its 60-minute caching limit; the daily scoring jobs no longer see them.
- MET Norway is asked with four-decimal coordinates, as its terms require.
- Next 16.4.5, the November security release: seven moderate advisories (cache leaks and poisoning in `use cache`, an SVG rejection bypass in image optimisation, HttpOnly cookie exposure on Edge routes).

### Safety — summit window
- An hour whose rain or wind value is missing no longer counts as favourable: it ends the window with "no complete forecast" (fail closed); the route planner judges its stages by the same rule.
- Polar day: a day without a sunset (Open-Meteo marks it as a next-day 00:00 sunset) counts as daylight all day, so Kebnekaise in June gets a window instead of "no daylight"; polar night stays dark.

### Legal and privacy — pending review by a lawyer friend
- /privacy, German first and all 13 languages, add-only: the legal basis for weather feedback, notifications, the tester list and the analytics tools; the transfer basis for Apple and Google push and for the mail forwarders ImprovMX and Gmail; the error log keeps a failed request's address 30 days without any position.
- /terms: a notice of our own for the WeatherAPI.com data in the blend, covering the points its terms require, stands with the attribution.
- The ImprovMX sentence in /privacy describes receipt in the EU (France) and partial forwarding through servers in the USA; the standard contractual clauses of its data processing agreement follow on branch legal/improvmx-scc once the agreement is countersigned.
- Store compliance sheet: the tester e-mail address is declared for the App Store privacy labels and Play Data safety.
- LICENSE names the current data providers instead of the retired ones.

### App
- iPhone: Release builds sign with aps-environment production (AppRelease.entitlements); Debug keeps development. Ships with the next native build.
- Launch checklist: App Review notes listing the native features for Apple's guideline 4.2.
- Temporary diagnostic: inside a native shell that shows the website layout, a line at the top shows what the app detection saw at first paint (user agent, cookies, verdict) next to the page's state now; also on any page with ?debug=1. Goes once the iPhone cause is fixed.

## 2026-11-07

### Changed — dark mode
- Dark mode is a calm slate grey instead of the navy-to-purple sky, with a faint gold glow at the top where the sun is at the place you're looking at: east around sunrise, a light sheen by day, warmer in the west around sunset, none at night. Text stays readable everywhere, under the glow too.
- Cards have a fine edge; the cookie notice, the app's tab bar, the city suggestions, the language list and code boxes match the new grey.
- The band behind the forecast line is a neutral grey instead of a gold tint that read brown; the line itself stays gold.
- Buttons are a quiet grey with a fine edge and gold text or a gold icon instead of bright white blocks: the search buttons, the cookie notice's OK, Copy, Turn on notifications and the rest.
- The browser bar and the installed web app use the same slate; the app's launch background follows with the next app build (listed in the launch checklist with the other native changes waiting for it).
- Tests: the Android project check reads `.gitignore` with either line ending, so it passes on a fresh Windows checkout.

### Fixed — empty page, tiles, air quality
- A page with no city of its own (the logo after removing your last place or Clear all, a broken shared link) shows the Vienna example with its note instead of an empty page.
- One tile everywhere: the same surface and edge as the cards around it, real padding, equal heights; two per row on a phone, one row on a wide screen, and a tile without data leaves no gap.
- Air quality uses the words of the European index its number comes from: 42 is "Moderate", no longer "Unhealthy for Sensitive Groups" (a US index label). All 13 languages.

### Changed — the first visit
- A first visit on the website opens on the normal forecast page for Vienna, with a slim note under the header ("Example: Vienna · search your place below") and "Use my location". The search sits where it always does, so nothing jumps after the first search. How it works, the mountain block and a line about who builds MetaBlend follow further down.
- The same page in every other language at its own address (/de, /fr, /ja …), each with its own title, description and share image. Returning visitors and shared links go straight to their city.
- Dark mode has one fixed, calm background; the tint that followed the weather and the time of day is gone.
- "6 of 19 sources report rain right now" only shows when most sources do, so it can't contradict "dry today". In the evening the chart labels every hour and keeps its rain bars narrow.

### Added
- Recent places: each one has an × to remove it, and "Clear all" ends the list. With none left, the next visit starts as a first one. Keyboard and screen readers included, all 13 languages. Asked for by a user.
- A logo for email signatures at /email/logo.png.

### Changed — safety, credits and data
- Summit window: an hour also counts as too cold when the wind chill from the summit wind is −20° or colder, the window closes 3 h before sunset (4 h on alpine grades and peaks from 3,000 m) to leave daylight for the way down, and a window under an hour isn't shown. Mountain pages, the hiking view and hike alerts follow; the route planner gets the cold check.
- Credits: each data provider is named in its own words with a link, in the footer, under the Sources panel and on the app's More screen. /terms and /privacy are complete.
- Visual Crossing still counts in the blend, but its own readings are no longer shown or passed on: the Sources panel names it with its weight.
- Rankings: a regional source only appears, and only counts, in the region it covers (NWS only in North America; MET Nordic, SMHI, GeoSphere, DWD Bright Sky and Europe's high-resolution models only in Europe).

### Fixed — forecast page
- One source count everywhere: Visual Crossing still counts in the sentence under the temperature and in the landing example, and its row says "Value not shown (licence)".
- "What is consensus forecasting?" opens from anywhere on its row, like the other rows; so do the region rows of the hiking directory.
- Tiles show the number in the text colour; the status colour is only on the status word.
- Recent places: on touch screens each × and "Clear all" has a 44 px target; the icon is unchanged.

### Fixed — wording
- Czech "all sources agree" used a Polish verb form. French and Italian now use the usual term for a model run.

### Changed — sources and wording
- Rankings opens on your own region and no longer has the "Global" tab, which had stopped updating. Sources we no longer use are gone from the list and from each region's total. The Uptime column is gone from the website, and behind the scenes a source that fails to answer now counts as a failure.
- GeoSphere Austria now reads the nearest point of its newer INCA-v2 analysis, ahead of the old data set shutting down at the end of the year.
- Plainer claims. The tagline is "One forecast from up to 20 sources", the forecast sentence says what the sources agree on without calling the forecast reliable, and the explanation no longer says MetaBlend is steadier than any single app. Listings and captions say 195 peaks.

### Behind the scenes
- The weighting shadow run now also compares against official Austrian town stations and five summit stations, from 12:17 UTC. Its dates, and the GeoSphere switch that splits that source's data, are in docs/shadow-run.md.

### Fixed
- The page header no longer flashes English and °C before switching to your language and unit, and its language menu shows a language picked on the home page.
- Map popups show your °C or °F. The page-not-found screen has one logo instead of two. Hong Kong's city page says "Hong Kong".
- In the app, short pages no longer lose space at the bottom to the website's hidden header.

## 2026-11-06

### Changed — follow-ups across the website
- Every page now has the same header as the home page: Rankings, Heatmap, Planner, Hiking, Aviation, plus unit, theme and language. The "Back" links are gone from the website. The app keeps its tab bar and its Back links.
- The mountain and city pages are now in all 13 languages, at the same addresses, and the 54 listed cities show their local names ("Wetter in Wien"). Temperatures there follow your °C or °F setting. The aviation pages stay in English, as is usual in aviation, with the translated header.
- Hiking and summit pages say "Beta on iPhone & Android" instead of "Coming soon".
- The summit 7-day table fits a phone without sideways scrolling.
- Planner: temperature and rainy days are two charts, each with its own axis, so a cold month reads as cold.
- Rankings: one line explains Score and Reports, and "Recalibrate weights" is gone from the website and the app.
- Legal page titles have their missing spaces: "Terms & Copyright", "Privacy Notice". The text below them is unchanged.

### Changed — the light theme, website and app
- A new light theme replaces the lavender and blue one: a near-white sky, white cards with a soft edge, and the gold as the only accent, dark enough to read on white. Status colours are darkened just enough for AA contrast, the chart band is a light neutral, and the search and other filled buttons are a pale gold. The sky no longer changes with the weather in light. The app has the same colours and keeps its layout and sizes. The Android widget's light colours follow with the next app build.
- With the next app build, the Android notification tint and the Retry button on the app's no-connection page turn from the old green to the gold.

### Changed — the whole website
- Every page now follows the home page's design: one type scale, one card style, the page width, plain section titles, and gold as the only accent. Legal texts are word for word as before. The app keeps its own design.
- Rankings: one row per source with the same numbers, rank numbers instead of medals, and no emoji in the region buttons. The app keeps its cards.
- Planner: temperature bars in gold and rain in the rain colour, with labels in plain text.
- City and summit pages: whole degrees and drawn weather icons. The embedded widget has drawn icons too, and compare mode shows whole degrees on the website.
- On a phone, search suggestions use the whole row instead of a narrow column.

### Added
- Styled "page not found" and error pages in all 13 languages: what happened, a search, and a link back to the forecast.
- Behind the scenes: the hourly check also stores each source's raw temperature error, kept for 30 days, so a better weighting formula can be tried on all sources. Besides airports it uses official Austrian stations in town and on five summits. The forecast and the weights are unchanged.

### Fixed
- The search button in the planner and in compare mode now has a translated label for screen readers.
- "Trusted most right now" no longer shows five sources at the same percentage as if that ranked them. Most good sources tie on the same weight, so the list now ranks by how close each has been lately, best first, without percentages. The forecast itself is unchanged.
- Changing language no longer loses or swaps your city. A name saved in one language could find nothing in the next ("リエンツ" in English: "could not load the forecast") or another town ("Wien" in English: Wien, Missouri). The site and app now remember each translated name's English one and ask by that in any other language.

### Changed — the website's home page
- One sentence under "% agree" says how far the sources agree, following the same value: from 70% "reliable", 45 to 69% "fairly reliable", below 45% the whole range and "expect changes". With one source, a few sources, or all within 1°, it says that instead, and a range never shows the same number twice. The dots left the hero, and the countdown left the website's hero.
- The arrow on the hero is gone from the website. Wind, cloud cover, visibility, precipitation, snowfall, ground temperature and the comparison with yesterday are a new "Current details" row below the tiles, collapsed at first, in one colour and whole degrees. The app keeps its arrow.
- The dots in the Sources panel are one quiet row with a gold tick and "MetaBlend 3°", nothing stacked. Below them, one row per source replaces the cards: name, whole degrees, how far it sits from MetaBlend, and a gold weight bar. The latency badges are gone from the website, and the status colour marks only a source 5° or more off. The app keeps its chart and cards.
- The chart's hint reads "Shaded band: where most sources sit", in all 13 languages. The app keeps its wording.
- 13 px is now the smallest text on every page of the website, chart labels and tiles included. The app keeps its sizes.

## 2026-11-05

### Changed — the website's home page
- The home page opens on a real forecast: your last city, or Lienz on a first visit. The explanation sits below it, with the sources trusted most in that region right now.
- A concrete line replaces the tagline; drawn icons replace emoji; the feature grid, sparkle, banner and badge are gone, with one quiet beta note left. Left-aligned, one card style, an 8 px grid. The app's Forecast tab is unchanged.

### Added
- Impressum at `/impressum` in all 13 languages, linked in the footer and under More.
- Disclaimer as the first section of the terms, linked from the hiking and aviation notes.
- Privacy notice: controller, hosting and server logs, email contact, your rights.
- iPhone: swipe from the left edge to go back (ships with the next iPhone build).

### Changed
- Privacy notice: also names RainViewer, unpkg, Vercel Web Analytics, Apple and Google as notification carriers, and ImprovMX and Gmail for email; says which preferences reach the server as cookies, and that a rounded position is sent with "my location".
- Privacy notice: states the data processing agreement with Vercel.
- The 90-day clean-up of phones is described as it works: neither opened nor sent an alert.
- Under the hood, nothing you can see: the blend math now has its own tested file (`lib/consensus.js`), and the duplicate distance formula and no-store helper are one each.
- Disclaimer: new liability paragraph in all 13 languages. The exclusion covers slight negligence; liability exists only under the statutory provisions for intent, gross negligence, and culpable harm to life, body or health.
- The terms now open with the same note as the privacy notice: in every translation, the German version applies.
- Wording: a summit window, start time or day is now "favourable", not "safe", in the app, push alerts, widgets, store listings and page descriptions, in all 13 languages. Warnings keep their words. The full list is in `docs/wording-audit-2026-11.md`.
- For contributors: a project skill at `.claude/skills/metablend/SKILL.md` with the ground rules, release steps, places refresh and legal pages.
- Store listings link the privacy notice, terms and legal notice in all languages. The store privacy answers now also name Vercel Web Analytics and the rounded position sent with "my location", matching the privacy notice. Screenshots 4 and 5 regenerated with the new wording.
- For the launch: `docs/launch-checklist.md`, with both stores targeted for 2026-12-15.
- The German privacy notice and terms address the reader as "Sie" throughout.
- The Spanish, Italian, Dutch, Polish, Slovene, Chinese and Korean privacy notice and terms address the reader formally too, like their legal paragraphs.
- Every translated privacy notice now opens with a note that the German version applies. Eight named English, four had no note.
- The terms now exist in all 13 languages (they had 5). The blanket "not liable" sentence is gone: the new disclaimer limits the exclusion to what the law permits.

## 2026-11-01

### Fixed — from a full code audit
- Security: Next.js 16.4.3 (16.3.8 was inside the range of three published
  advisories; this site used none of the affected features, but the image
  endpoint exists on every Next.js site).
- The source weights and MetaBlend Local learned from the wrong forecasts:
  the daily and hourly scoring read only the first 1000 stored forecasts of a
  day (one database request stops there), which a day with widgets passes by
  noon — so it compared night-time forecasts with daily values, and many
  cities were never scored. Every row is read now; a community report is
  compared with the newest forecast of each source.
- Push alerts can no longer repeat on every run when the database can't
  save the send log (it is all that stops a repeat): nothing is sent until
  it is saved. A send that fails for a moment is still tried again.
- Phones that read their alerts without opening the app were deleted after
  90 days, settings and planned hikes included. Every delivered alert now
  counts as "seen".
- Returning visitors could see last week's summit window or "right now"
  as today's: the offline cache also kept the pages' data. It keeps only
  the app's build files and offline pages now.
- The nightly backup stopped at 1000 rows per table without an error, so the
  newest community reports were missing from it. It reads every row now
  (reports newest first, up to 20,000).
- A local run can no longer write to the production database because of a
  `VERCEL=1` line that `vercel env pull` puts into a local env file: only a
  real Vercel deployment (production or preview) writes there.
- "Use my location" and a picked suggestion open the place you meant, not
  the biggest one of that name: Vienna, Virginia no longer shows Vienna,
  Austria, and Portland, Maine no longer shows Portland, Oregon. The phone
  remembers it, so refreshes, Recent and the app's next start keep the right
  place, and such a town learns on its own ("Vienna, Virginia") instead of
  sharing the bigger town's forecasts, reports and local bias.
- iPhone alerts: switching between a test build and the TestFlight build no
  longer deletes the phone's alert settings and planned hikes.
- Hiking: a moment when OpenStreetMap was slow no longer leaves a peak
  showing "no marked routes" for a week; routes found only in part are looked
  up again the next day, and never replace a fuller list found before.
- The leaderboard's Recalibrate button answered with an error (after doing
  its work) since this morning's clean-up.
- Hiking search and "Near you": a short database hiccup no longer leaves
  the thinner outside results in place for a day (5 minutes now).
- City pages: the 7-day table fits a phone screen (the conditions show as
  their icon there); before, the rain and wind columns ran off the edge.
- Battery: the "refreshes in m:ss" countdown no longer redraws the whole
  forecast page every second, only itself.
- Route weather: switching the day or pace reuses the forecast fetched a
  moment ago (15 minutes) instead of downloading it again.

### Fixed — 2026-11-02, the audit's remaining findings
- MetaBlend Local learns its correction against the consensus it is added
  to (it learned against a median, or a plain average, of the sources), and
  a source never scored in a region counts like an average one instead of
  about five times as much.
- Error messages appear in your language ("not found", "too many searches")
  instead of the server's English text or the browser's "Failed to fetch".
- The climate planner shows °F to °F users.
- City pages: "Most trusted here" names only sources that answered; the
  Retry button on a failed outlook can no longer paint the old city's
  outlook onto a city opened meanwhile; a shared link's preview without
  weather isn't kept for 30 minutes.
- Hiking: one request with a wrong summit height can no longer set it for
  everyone's routes, and heights are looked up only for the part of a trail
  that is kept.
- The daily calibration and the nightly station check can't score the same
  day twice when a scheduled run arrives twice.
- Maps: the map library from the CDN is checked against its published
  fingerprint before it runs.

### Changed — 2026-11-02
- Faster first forecasts: UV, air quality and the other extras load
  alongside the weather sources instead of after them.
- Less server work: the embeddable widget is built once per city and served
  from the CDN; Compare shares the main search's cached copy; the city pages
  share the app's English outlook; old route and place-search cache rows are
  cleaned out nightly.
- Brand: a second profile picture with bigger letters
  (`store/social/profile-letters-*.png`).

### Fixed — 2026-11-02
- A burst of community reports sent at the same moment can no longer steer
  the blend: a city's weights and local bias learn from at most one report
  per half hour, checked and recorded in one database step, and the
  once-an-hour limit per person is claimed the moment it is checked. (Tested:
  20 reports at once moved the weights once.)

### Changed — the site and app answer your finger like an iPhone app
(nothing looks different at rest)
- List rows (search results, More, the week's days, suggestions) light up
  while held; cards press in a little, chips and buttons with the usual
  spring.
- In the app, holding a button or link no longer selects its label or opens
  the link menu; text in the content stays selectable.
- Tapping the tab you're on scrolls back to the top (an open peak still goes
  back to the peak list).
- Haptics only where they confirm something: a tick when switching Today,
  Tomorrow and Week and on the notification switches, a success tap when a
  hike is planned.

### Removed
- Leftovers for database setups older than the current one (every table and
  column they guarded is there in production), an unused animation
  component, a re-export file and the unused `@plausible-analytics/tracker`
  package. Two hand-written paging loops use the shared helper now.

## 2026-10-30

### Added — The summits, huts and towns refresh themselves twice a year
- A GitHub Actions workflow (2 January and 2 July, or by hand) rebuilds them
  from OpenStreetMap and GeoNames, loads them into the dev database, checks
  the search and Near you on it (matterhron, cervino, zermatt, hà nội, the
  Jungfrau region, Sa Pa) and opens an issue with row counts, size, changed
  rows and the results. The extracts are streamed, never stored (Europe alone
  is 35 GB): about 150 GB flow through per run, and the runner's disk never
  holds more than about 1 GB. Each region runs in a job of its own, three at a
  time — Geofabrik gave 5–68 MB/s, and the first run, all in one job, took
  3 h 28 min; per region the longest (Europe) took 73 min, far from GitHub's
  6 h limit per job.
- Production stays one command on the owner's PC — its keys are never in
  GitHub: `node scripts/places/load.mjs --production --run=<run id>` loads
  the data that run built.

### Changed — Hiking search and "Near you" from our own summits, huts and towns
- Search, "Near you" and "around a town" no longer depend on public
  OpenStreetMap services (Photon and Overpass were down for days; Nominatim
  forbids search-as-you-type). They read our own copy: 544 000 named summits
  and volcanoes (with a height or a Wikidata item) and 24 000 huts from
  OpenStreetMap, with their names in our 13 languages, and 70 000 towns of
  5 000+ people from GeoNames with their names in other languages and scripts
  — "Hà Nội", "ha noi", "Hanoi", "Wien", "Vienna", "ウィーン" all find the town.
- Typing searches peaks and huts again, with typos and accents forgiven
  ("matterhron", "phan xi pang"), names in any of our languages ("Cervino",
  "富士"), nearer matches first when you share your position. Each query
  takes 1–18 ms in the database.
- A town's name shows what "Near you" would show standing there — the
  notable summits spread over the area and its nearest huts, within 25 km,
  nearest first ("zermatt": Matterhorn, Weisshorn, Dom, Monte Rosa,
  Hörnlihütte) — instead of guesses that only look like it ("hanoi" isn't
  Hanover Mountain). A village too small for our towns (Grindelwald,
  Saas-Fee) gets the same when you send the search: the geocoder says where
  it is, the summits come from our data.
- Heights written with a thousands comma ("4,600") are read as such, not as
  4.6 m.
- Nominatim is now only the fallback for a search you send that our data
  can't answer, through the same shared gate and cache. Featured peaks,
  grades and routes are unchanged. "© OpenStreetMap contributors" and
  "GeoNames" are credited under the results and in the terms.
- 226 MB in the database (free tier: 500 MB). Rebuilt every few months on a
  PC from Geofabrik's extracts (`scripts/places`, see the README). A reload
  writes only what changed and stops before deleting more than a tenth of a
  table; until a first load has finished, the outside services answer as
  before.

## 2026-10-29

### Changed — OpenStreetMap's Nominatim used within its usage policy
- Typing in the hiking search no longer asks Nominatim: while you type you
  get our featured peaks and the geocoder's mountains; peaks, huts and towns
  from OpenStreetMap come when you send the search (Enter, or "Search peaks,
  huts and places for …"). The search field says it finds towns too.
- One request a second for the whole app, however many servers run: each
  request takes a slot from a gate in the database. Answers are kept 30 days
  and shared; the request identifies MetaBlend with a contact address; "©
  OpenStreetMap contributors" shows under the summits and huts.
- Needs `supabase/nominatim.sql` once in the production database; until then
  each server spaces its own requests, as before. Checked in production: one
  search took three slots, a repeat came from the cache, a burst of three
  searches went out one at a time. Slots are now 1.25 s apart (room for each
  server's own latency) and every cached answer records when its request
  went out — run the updated `supabase/nominatim.sql` again for both.

### Fixed — Hiking and notifications (tester feedback round 2: thank you to our tester in Vietnam, Red Magic 8S Pro, Android 15)
- "Near you" works again, everywhere: it spun for 14 seconds and then said
  summits couldn't be loaded — not only in Vietnam, Vienna too. The public
  OpenStreetMap geocoder it asked (Photon) stopped accepting connections, and
  so did the backup (Overpass). Summits now come from OpenStreetMap's
  Nominatim (in about two seconds, heights and notability included), Photon
  only as a fallback.
- Nothing near you no longer means an empty section: "No summits found
  within 50 km" — or, when the lookup fails, a clear error with Retry — and
  under it the nearest summits we feature, with their distance.
- Searching for a city or town finds the summits and huts around it, nearest
  first, with the distance ("hanoi", "Hà Nội", "sa pa", "zermatt"); peaks
  and huts by name still come first. Name search uses Nominatim too.
- The search field's focus edge is a thin border again, like every other
  field — not a thick double ring.
- More → Notifications → "Open settings" opens the app's notification
  settings on Android (or its app info screen where a phone has none) — it
  did nothing before. Needs the new Android app build; older builds show the
  path to the settings instead of a button that can't work. iOS already
  opened the app's settings page.

### Fixed — no blank Hiking page in the app
- Should the website's hiking teaser ever reach the app twice (it's hidden
  there), the page no longer stays blank: a "Loading…" line shows, a refresh
  is tried, and two seconds later the app view is loaded directly.

### Changed — long days are timed again
- Routes of 10 to 14 hours' walking are no longer "multi-day": they're
  labelled "long day — may be done with an overnight stay" and get their
  start window and stage times like any day walk (in short autumn days that
  can honestly be "not enough daylight"). Only routes over 14 hours are
  multi-day now, without a single start time.

### Changed — "up to 20 weather sources at once", three unreliable sources gone
- Everywhere the app talks about itself — site, social preview, store
  listings and screenshot captions in all languages, README — "26 sources"
  is now "up to 20 weather sources at once": that's what a place really gets
  (20 in Austria and Bavaria, 19 in the Alps, 16 in the US, 14 everywhere).
- Retired: NASA POWER (its hourly data runs about 7 days behind, so it never
  had a value for "now"), World Weather Online (its key is over the daily
  limit and there's no free plan left) and Tomorrow.io (the free plan's 500
  calls a day already missed one forecast in six). Credits, privacy notice
  and terms no longer list them; old leaderboard rows keep their names.
- "N sources" on the forecast card, the share text and the widget counts
  the weather sources that answered — not MetaBlend Local, which is made
  from them.

### Added — a separate dev database; production is written only on purpose
- Local development gets its own Supabase project: `supabase/dev-schema.sql`
  is the whole schema in one script (built from `supabase/*.sql`, without the
  scheduled jobs that call the live site, checked on a real Postgres in the
  tests), `node scripts/dev-db.mjs check` confirms `.env.local` points at it.
- A local server, script or test that still points at production can read it
  but can't write: every write is refused before it's sent. Only the deployed
  site writes there — and admin scripts, which take production's keys from a
  separate git-ignored file and go on only after you type the project ref.

## 2026-10-27

### Changed — faster, steadier tabs in the app (first external tester)
- Switching between Forecast, Hiking and More no longer waits for the server
  or starts over: the Forecast tab comes back with its city at once (no start
  screen, no loader; it refreshes quietly when due), Hiking comes back on the
  peak or route you had open, and Hiking and More are fetched ahead.
- Hiking: "Near you" no longer shows "looking…" and then disappears when no
  well-known summit is close — it says so in one line instead. Summits, routes
  and nearby peaks seen once show at once on the next visit.
- The website's hiking teaser can no longer appear inside the app, not even
  for a frame.
- No more English (or °C) frame when a tab or page opens in the app: every
  page now starts in your language and unit from its first frame — German,
  Japanese, °F and "System" checked on Hiking, peak pages, More and Forecast.

### Fixed — honest walking times on routes (tester feedback)
- 35 of 69 stored routes (on 23 featured peaks — Kilimanjaro, Mount Fuji,
  Mount Whitney, Brocken, Hoher Sonnblick and more) had lost their heights:
  one refused height request emptied a whole route. They were timed as if
  flat, far too short — Lemosho on Kilimanjaro "21 h" instead of about 47 h,
  which also moved the suggested start and the stage times. That's a safety
  issue, not cosmetics.
- Heights come from the terrain model again (a refused request is tried once
  more). Ascent and times from the terrain model are marked as approximate (≈).
- Every stored route was repaired and re-timed at once, not when next opened:
  all 74 routes on 33 peaks have new times (56 moved by more than 10%), the
  31 without heights have them again, none is left without. Planned hikes
  with a route: none stored right now — alerts are timed when they're sent,
  so they use the new heights and rules anyway.
- Ascent and walking times are no longer inflated by the terrain model's
  noise. On steep slopes it reads the 90 m cells above and below a path in
  turn (±40 m from point to point), and every jump counted as climbing: Mount
  Whitney Trail said ↑4030 m and 27 h (real: 1830 m, about 15 h), Mount
  Fuji's Yoshida trail 12 h 57 (now 9 h 34) and so "multi-day". The height
  profile is now averaged over 200 m before ascent and time are counted; the
  start and the end (trailhead and summit) keep their real heights, and the
  heights shown are unchanged. Climbing is timed in stretches, as the rule
  intends, not per 20 m leg.
- Routes saved to "My routes" (GPX imports and saved copies) live on the
  phone: the app fills any still without heights once, in the background, the
  next time it starts — a route saved or removed meanwhile is left as it is.
- A route whose heights can't be found at all shows no walking time, start
  window or stage times, and says why — never a wrong number. Planned-hike
  alerts say the same.
- Multi-day routes (more than 12 hours of walking, e.g. Lemosho or Northern
  Circuit on Kilimanjaro) are labelled "multi-day" and get no single start
  window or stage times — those would assume one continuous walk, and nobody
  walks 47 hours in one go. The screen says why; planned-hike alerts for such
  a route name no start time either.

### Changed — a calmer forecast page and a clear first step (tester feedback)
- The source cards are folded to one line, e.g. "20 sources · 86% agree";
  open or closed is remembered. "What is consensus forecasting?" starts
  collapsed — the title stays visible, a tap opens it.
- The app's first start (no city yet) shows a "Use my location" card above
  the search field. The phone asks for location only when it's tapped,
  never by itself.

### Changed — summit pages after sunset
- When no summit window is possible for the rest of today, a peak opens on
  Tomorrow. Today then shows one line — "No daylight left today · Summit
  window tomorrow 07:00–11:00" — that opens Tomorrow when tapped.

## 2026-10-26

### Added — sign up for the Android test by email
- /testers: leave the Gmail address of the Google account on your phone's
  Play Store (and, if you like, your phone model and country) and you're added
  to the closed test's email list and sent the link — no Google Group to join.
  The group stays as the other way in. Three tips under it: open the link with
  that same account, the app can take minutes to hours to show up in Play,
  and the test runs 14 days. All 13 languages.
- The privacy notice says what the sign-up stores, why, for how long (until
  the test ends) and how to have it deleted.
- For the owner: `node scripts/testers.mjs export` (the list for Play Console —
  upload it to an email list kept only for these sign-ups, because an upload
  replaces that list), then `mark-added` (exactly the new ones in that file,
  with their addresses for the opt-in mail); also `new`, `status`, `delete`,
  `delete-all`. Needs `supabase/tester-signups.sql`.

### Added — what the numbers mean
- Every kind of number now carries the same small icon wherever it shows: a
  droplet for the chance of rain, wind for wind, a snowflake for the freezing
  level. Each card ends with one line naming them (in all 13 languages), next
  to the existing storm-risk and "sources agree" keys. In the week list, the
  hour strips, the summit hours and week, and the route stages.
- Route stages on a phone: the place name gets its own line above the values
  (it was squeezed to nothing between six columns). Summit week: wind and
  freezing level on two short lines, so the freezing level is no longer cut off.

## 2026-10-25

### Changed — less server CPU (same forecasts, same alerts)
- City and summit pages are cached: each one is built on its first visit and
  then served from the cache for 15 (cities) or 30 (summits) minutes, as
  intended. Before, every visit rebuilt the page.
- Official warnings: once `supabase/warnings-trim.sql`,
  `supabase/warnings-feeds.sql` and the new cron job are applied (in that
  order; each refuses to run before the one it needs), the database downloads
  the 22 warning feeds every 15 minutes, skips the unchanged ones and keeps
  only what can still show (3.6 MB instead of 19.4 MB). The site then only
  reads the feeds that changed, about 16 ms of work instead of about 560 ms,
  and is only called when something changed. A feed the database can't get
  for 40 minutes is downloaded by the site itself and logged, so warnings
  (and the severe-weather alerts that rely on them) never stop quietly. Until
  the SQL is applied the site downloads every feed itself, as before.
- City pages: a listed city never gets a cached "not found" page because the
  place lookup failed for a moment; the last good page stays instead.
- All server routes share one function again (no per-route time limits), so
  a warm instance serves every route and fewer requests start cold.
- Faster cold starts: the database client is only the part we use (−30 ms),
  and push alerts load the warning and avalanche region maps (3.2 MB) only
  when a lookup needs them. Cold start of /api/forecast 156 → 124 ms,
  /api/push/dispatch 234 → 125 ms (measured locally).

## 2026-10-20

### Added — summit weather pages on the website
- metablend.app/mountains and a page per featured peak (195), e.g.
  /mountains/grossglockner: today's and tomorrow's summit window, a 7-day
  summit table (low / high, summit wind, rain, freezing level, storm risk) and
  the avalanche danger in winter, in crawlable HTML with a link to the app.
  In the sitemap, the footer ("Mountains") and under the hiking teaser.
- City weather pages now name the weather as most sources report it (as the
  app does), and their 7-day table can be scrolled with the keyboard.

### Added — avalanche danger (winter hiking)
- Peak pages show the official avalanche danger for the summit's area — today
  and, once the evening bulletin is out, tomorrow — as the level (1–5), its
  word (low … very high, in all 13 languages) and the standard colour. From
  the bulletins of Europe's avalanche warning services (EAWS, via
  avalanche.report); nothing shows out of season or outside avalanche regions.
- Planned-hike alerts name the avalanche danger for that day.

### Added — official warnings in 5 more countries (22)
- Estonia, Israel, Norway, Slovenia and Sweden: their warnings come with the
  issuer's own outline instead of region codes, so each one is stored with
  its (simplified) outline and found by whether your spot lies inside it.
  Same card, strip and alerts as the other 17 countries.

### Added — Pirate Weather, ready when a key is
- An optional extra source; it stays off until `PIRATE_WEATHER_KEY` is set.

### Added — 10 more weather models (26 sources)
- Five more global models: UK Met Office, Canada GEM, JMA (Japan), CMA GRAPES
  (China) and ECMWF's AI model AIFS — and five regional ones that only show
  inside their own area: MeteoSwiss ICON-CH and ItaliaMeteo ICON-2I (the Alps),
  KNMI and DMI HARMONIE (central and northern Europe) and NOAA NBM (US). All
  free and keyless through Open-Meteo, in one shared request. Lienz now blends
  about 21 sources instead of 12.
- New sources start with a low weight and now actually get calibrated: a
  source scored for the first time joins the weights (before, sources added
  after the first setup — like Météo-France — stayed at the starting weight).
- The site says 26 sources; the store listings and screenshots still say 16
  until the next store update.

## 2026-10-19

### Changed — Météo-France instead of Weatherstack
- Weatherstack's free plan only works over plain http, with our key in the
  address. It is replaced by Météo-France's models (ARPEGE worldwide, AROME at
  1.3 km over France and the Alps) through Open-Meteo — encrypted, no key —
  so every request the app makes or makes for you is now over https, and it
  is still 16 sources. Old Weatherstack rows on the leaderboard keep its name.

## 2026-10-14

### Fixed — the weather now says what most sources say
- The condition next to the temperature ("Rain", "Partly cloudy") was one
  source's view (Open-Meteo's), so it could say "Rain" above "Dry for the
  next 2 hours" and "Dry tonight". It is now what most sources report — wet
  or dry by majority, then the most common kind — with Open-Meteo deciding
  ties. The same on the home-screen widgets, the embeddable widget and in
  the stored history; MetaBlend Local no longer copies Open-Meteo's word.

## 2026-10-09

### Fixed — Near you, again
- Near you now lists the summits OpenStreetMap marks as notable (a Wikipedia
  article, a Wikidata item, a summit cross), nearest first, picked from where
  you are: around Lienz that is Spitzkofel, Schleinitz, Große Sandspitze and
  Böses Weibele instead of only the 3000 m Schober peaks further north. One
  per mountain (the more notable top wins), never a bump on the valley floor.
- While the summits load it says so, and if they can't be loaded it offers a
  retry — no more far-off featured peaks (Großglockner, Drei Zinnen) standing
  in as "near you".
- The summit lookup is gentler on OpenStreetMap's geocoder (requests a moment
  apart, a pause before a retry), so fewer answers come back with gaps.

## 2026-10-08

### Added — official weather warnings (Europe)
- The national weather services' warnings via MeteoAlarm in 17 countries
  (Austria, Bosnia and Herzegovina, Cyprus, Denmark, Finland, Germany, Greece,
  Italy, Latvia, Lithuania, Montenegro, the Netherlands, Poland, Portugal,
  Serbia, Slovakia, Spain): an "Official warnings" card on the forecast and peak pages (yellow, orange, red —
  each as a word and ⚠ count — with the issuer's own text and advice), and a
  slim strip at the top of the forecast for orange and red.
- "Severe weather" alerts send official orange and red warnings for your home
  city (red at any hour, orange after 7:00) and name them in planned-hike
  alerts; outside MeteoAlarm's countries the model-based alerts stay.

## 2026-10-05

### Fixed — Near you
- Hiking → Near you lists the notable summits around you from OpenStreetMap,
  not just the nearest of the 200 featured peaks: around Lienz that is now
  Schleinitz, Große Sandspitze, Hochschober and Petzeck instead of Großglockner
  and the Drei Zinnen. The highest within about 20 km (50 km in flat country),
  one per mountain, nearest first; featured peaks in range always included.
  New `/api/peaks/near`, cached per ~5 km for a day; the featured list stays
  as the fallback.

### Security — pre-release review
- Accuracy feedback only from MetaBlend's own pages, and a city moves the
  source weights at most once per 30 minutes.
- Job endpoints refuse requests when their secret is missing; keys compared in
  constant time; secrets never sent to a host taken from a request.
- The forecast API only accepts known languages; deep links and notification
  taps only open MetaBlend pages; no other site may frame MetaBlend (except the
  embeddable /widget); stricter escaping; key files ignored in git; Android no
  longer backs up the app's device key.

## 2026-10-04

### Faster — only your language
- Pages now ship English plus just the visitor's language (fetched on demand,
  ~8 KB) instead of all 13: about 70 KB less JavaScript on every page (home
  290 → 221 KB gzipped), so pages become usable sooner, most of all on slow
  connections. The server-rendered hiking page carries its language inline.

### Fixed — accessibility follow-ups
- The chart is read as "Low 5° at 23:00, high 14° at 14:00" — no false direction
  when the high comes first — and leaves out the rain chance on dry days.
- The app starts at your text size: the last Larger Text size is applied before
  the first paint instead of jumping once the phone answers.
- Android: changing the font size no longer reloads the page; the text follows
  in place.
- The large-text wrap rule only touches rows (not column boxes or rows meant to
  stay on one line); tests now cover °F summaries and older app builds without
  the text-size plugin.

### Fixed — App Store
- The location purpose string Apple asks for (ITMS-90683,
  NSLocationAlwaysAndWhenInUseUsageDescription) in all 13 languages. The app
  still only asks for location while it is in use.

## 2026-10-03

### Added — accessibility
- **Larger Text** in the app: text follows the phone's text-size setting (up to
  double) and updates live; small labels and hour cards grow with it, and rows
  that would run off the screen rearrange instead of cutting words.
- **VoiceOver / TalkBack**: every button is named; the temperature chart, each
  hour card, the agreement dots and the leaderboard sparklines are read as one
  sentence each; the hour strips can be focused and scrolled from a keyboard.
- **Contrast**: small text on every sky and on the light theme meets WCAG AA —
  the bright skies (day, dawn, dusk, cloudy, snow) are a few shades deeper and
  faint labels a little stronger.
- Storm risk shows 1 / 2 / 3 segments, not just a colour.
- `npm run a11y` checks 12 pages in both themes and the brightest skies, then
  every main app page at double text size (nothing off screen or under the tab
  bar); `lib/sky-contrast.test.js` does the sums for text over the sky gradient.

### Added — rain in the next 2 hours
- **Next 2 hours** on the forecast: when rain starts or stops, how long and
  how heavy, from a blend of the short-range models that cover the place
  (ICON-D2, AROME, HARMONIE, MET Nordic, UKMO, HRRR) in 15-minute steps;
  "rough estimate" where none does.
- The weather widget shows "Rain ~14:20" / "Rain until ~14:40" when rain is
  due within 2 hours.
- **Rain soon** alerts come from the nowcast, checked every 15 minutes: "Rain
  in Vienna — in ~20 min · light, about 25 min". The hourly rule stays where no
  short-range model covers the home city.

### Added — beta testers
- **metablend.app/testers** in 13 languages: how to join the Android closed test
  (Google Group + opt-in link) and TestFlight, what to try, and the 14 days
  Google asks for; each platform says "opening soon" until its links are set
  in `lib/testers.js`. The website's hiking page links to it.
- **More → Send feedback** in the app: an email to info@metablend.app with the
  app version, phone OS and language filled in.

### Added — store prep
- Store listings in 13 languages (App Store: 12 — no Slovenian there) in the
  fastlane layout, captioned screenshots for iPhone and Android made by
  `scripts/store-shots.mjs`, the Play feature graphic, and copy-paste answers
  for Apple's App Privacy, Google's Data safety, content rating and export
  compliance (`store/compliance.md`).
- iPhone only (iPads run the iPhone version); no export-compliance question
  per build; Android release signing from a git-ignored key file.
- `mobile/README.md`: the steps to TestFlight and a Google Play closed test.

### Changed
- A dry "next 2 hours" is a slim line under the headline instead of a card;
  the card with bars shows when rain is coming. "Send feedback" in More looks
  like the other rows.
- Alert runs ask our own forecast endpoints with the server key, so they never
  hit the per-visitor limits however many home cities there are.
- Peak search: at most 5 featured peaks, names starting with what you typed
  first — "mount" no longer fills every result and hides OpenStreetMap hits.
- Long peak names wrap instead of being cut off in the peak lists; the grade
  reads "CAS" in French and Italian (their name for the SAC scale).
- Traditional-Chinese phones no longer get a blank first moment on the
  website (they read the English page, nothing to swap).
- The website's hiking page sends a quarter less peak data to the browser.
- **Hour strips** (forecast and summit): drag them with the mouse; our own
  scroll bar sits centred in the gap below the cards and is easy to see —
  press or drag it to scroll. The native bar overlaid the cards and faded out.
- Week headline reads **"Best day of the week: …"** in every language ("Best
  day outside: today" sounded off).

### Added — more languages
- **13 languages**: Dutch, Polish, Czech, Slovenian, Portuguese (Brazil),
  Japanese, Chinese (Simplified) and Korean join English, German, French,
  Spanish and Italian — website, app, notifications, widgets and the privacy
  notice. "System" picks the phone's language (Traditional Chinese phones get
  English); Polish, Czech and Slovenian counts use their own plural forms.
- Texts live in one file per language (`lib/i18n/`); a test makes sure every
  language has every text with the same placeholders.

## 2026-10-02

### Added — more mountains (app)
- **200 featured peaks** instead of 41: more Alps (Dolomites, Swiss and French
  4000ers, easy day-hike summits), the rest of Europe (Pyrenees, Tatras,
  Scandinavia, British Isles, Balkans, Etna …) and world classics (Kilimanjaro,
  Rockies, Andes, Himalaya trekking peaks, Fuji, New Zealand).
- **SAC grade** of the usual route on every featured peak (T1–T6, or L / WS /
  ZS / S over glaciers and with climbing), in the list and on the peak page.
- **Near you**: the 10 featured peaks nearest to you (or to the last city you
  looked at); **All peaks** grouped by region, folded, yours open. The website
  teaser lists the regions too.

### Added — hiking routes (app)
- **Routes to a peak**: each peak page lists the marked OpenStreetMap routes
  that reach it (number / name, SAC grade T1–T6, length, climb, walking time), walked
  up to the summit and back.
- **Import a GPX** from the phone; routes are saved on the phone under
  **My routes** (up to 30).
- **Route view**: topo map, elevation profile, day and pace (slow / normal /
  fast) — then a suggested start window that keeps every part of the walk
  clear of rain, strong wind, deep cold and darkness, the time you reach each
  stage, and the next safe day when today or tomorrow doesn't work.
- **Plan a hike on a route**: the evening before at 18:00 the alert gives the
  start ("Start by 07:30 — summit ~10:45"), the morning brings an update only if
  the start moved by 30 minutes or more or the day turned unsafe; tapping opens
  the route. The plan keeps the chosen pace and a simplified copy of the route
  (deleted with the plan); the route is kept under My routes.
- Privacy notice: routes, OpenTopoMap tiles, the summit-only OSM lookup.
- `/api/routes` (OSM routes near a summit, cached 7 days) and
  `/api/route-weather` (blended forecast at 6–10 points along the route, walking
  times by DIN 33466).

### Added — home-screen widgets (app)
- **Weather widget** on iPhone and Android: city, temperature, condition, high /
  low; medium adds the next 6 hours or the next 5 days (a setting), large shows
  both plus rain and wind. City = the home city or one of the recent ones; style
  = living sky or plain system. Refreshes about every 30 minutes, keeps the last
  data with its time when offline, taps open that city.
- **Next hike widget**: the next planned hike's summit window (or its day
  summary), tapping opens the peak.
- `/api/app-widget` boils forecast / outlook / summit forecast down to
  display-ready text (CDN-cached); the app hands the widgets their settings
  through a native `WidgetBridge`; `metablend://` links route widget taps. iOS:
  WidgetKit extension (iOS 17+, App Group); Android: RemoteViews providers with
  a settings screen. Gallery and Edit Widget texts in the phone's language.

### Added — new logo, app icon picker
- **New mark**: the M (white / navy) and the B (sunlight gold) from the brand
  typeface, centred, with two clouds; Light, Dark and Sky versions. The iPhone
  icon follows light / dark / tinted, Android and the web use Sky, themed /
  tinted icons and the notification icon show the letters alone; new splash
  screens. The website's tab icon is a plain cloud that follows the browser
  theme. `scripts/brand/` regenerates every icon file.
- **More → App icon**: Automatic / Light / Dark / Sky on iPhone (alternate
  icons), Sky / Light / Dark on Android (launcher aliases; warns that the home
  screen may lose the icon).

### Changed
- **Language**: a "System" choice (the default) follows the phone's language,
  English when we don't have it; picking a language pins it. The iPhone location
  prompt is translated.
- No more English / °C flash for other languages: the content waits for the
  swap (at most 1.2 s). The website header fits one row on phones (icon links),
  "1 weather model" / "1 check" read right.
- Push: an APNs key limited to one environment switches to the other server;
  Android gets a proper status-bar icon, the notification permission and
  channel names in the app language; turning push on says why it failed.

### Fixed
- **Hiking back buttons**: "All peaks" and the route's back go back instead of
  adding a step, so the phone's back button no longer returns to the peak just
  left; a peak or route opened from a notification or link still goes to its
  list.
- **Recent** lists only cities you searched for or tapped: notification and
  widget taps and shared / city-page links no longer add to it (inside the app
  the Forecast tab still reopens the city you last looked at).
- **Short city names landing on the wrong place**: the place lookup also
  matches airport codes, so "Kos" showed Sihanoukville, Cambodia (airport KOS)
  and put it into Recent. A short search whose top match doesn't start with it
  now goes to the town of exactly that name (Kos, Greece); "Vie" → Vienna and
  "Gra" → Graz stay as they were.
- **Mountain and city forecasts sometimes didn't load**: Open-Meteo requests
  from Vercel occasionally hang past 10 s. They now retry once, then fall back
  to the three core models (ECMWF, ICON, GFS) before the single-source backup;
  every fallback is logged and a 502 names the upstream reason.
- The planner downloaded 10 years of climate data on every request: cached a
  day and rate-limited. Heatmap and leaderboard are CDN-cached and no longer
  send raw database errors; the map loader and the notification prompt fail
  soft instead of throwing.
- Widgets read cached data against the real clock (no "Friday" as the next day
  after midnight).

### Security
- Next.js 16.3.8 and patched dependencies (`npm audit`: 0); the two batch
  database functions got a fixed `search_path` (Supabase advisor).

## 2026-10-01

### Added — push notifications (phase 4 of the app)
- **Weather alerts** for one home city: rain soon (30 min–2 h ahead), thunderstorms,
  severe weather (heavy rain / snow, freezing rain, strong wind) and heat. Quiet
  hours 22:00–07:00 (severe weather still comes through), at most 3 a day.
- **Morning briefing** at an hour you pick (05–11): the day's range, rain and the
  best time outside, in your language and unit.
- **Hike alerts**: 🔔 Plan a hike on a peak → the summit window the evening before
  at 18:00, and a morning update only if it moved.
- **More → Notifications** (home city, switches, briefing hour, planned hikes, test
  button) and a one-time "Get a heads-up before rain?" card after the 3rd forecast.
- Sending straight to FCM (Android) and APNs (iOS) with self-signed JWTs — no SDKs;
  an hourly pg_cron job (`push-dispatch-hourly`) reads each home city's cached
  outlook once. `lib/push/*` (rules, texts, validation, senders, dispatcher) tested.
- Privacy notice updated; phones unseen for 90 days, past hikes and the 14-day send
  log are cleaned up nightly.

## 2026-09-30

### Changed — share and embed
- **Share** sends a link to that city (`/city/<name>`) with a line in the
  sharer's language and unit ("Wien · 18° · Klar / 10 Wetterquellen, 90 %
  Einigkeit"); the link shows a live preview card of the city's weather on its
  sky (`/api/og/city`, CDN-cached) and forwards to the forecast. Desktop copies
  text + link; cancelling the share sheet no longer copies anyway.
- **Embed** — the widget is rebuilt on the living sky: city, thin temperature,
  condition, high / low, sources, in 5 languages, °C/°F, auto / dark / light,
  compact 300×200 or wide 480×180, tapping opens the forecast. The panel
  picks size and look with a true-size live preview and a working copy button
  (it used to read "Copied" before anything was copied). `lib/share.js`, tested.

### Fixed
- **One city, one history** — the live forecast now files everything it
  stores or learns (forecast rows, the per-city bias behind MetaBlend Local,
  consensus history) under the place's English name, like the outlook; the
  response carries it as `learnCity` and feedback reports use it, so they still
  match. Existing data was merged: Wien (Austria) → Vienna, München → Munich,
  Klagenfurt am Wörthersee → Klagenfurt, with the city biases combined by
  sample count (Wien, Missouri stays its own city).
- **The outlook looked cities up in English**: "Wien" in German showed Vienna's
  weather now but Wien, Missouri's Today / Tomorrow / Week. It now uses the
  visitor's language like the live forecast; its learning snapshots stay keyed
  by the English place name (GeoNames id lookup), so "Wien" and "Vienna" remain
  one city.
- A shared or restored city loaded in English on first visit (the language
  wasn't read yet), which also picked the wrong place for such names.

### Changed — system theme, iPhone safe areas
- **Appearance follows the device by default** (dark or light, live when the
  device switches); More → Appearance offers System / Dark / Light, and the
  header button stores an explicit choice. `lib/theme.js` (pre-paint script,
  tested) and `components/ThemeSync.jsx`; browser bars get a colour per scheme.
- **The app's header sat under the iPhone status bar** — every page now ships
  `viewport-fit=cover` in its HTML (the boot script used to add it at runtime,
  which didn't take on iOS) and pads the content by the safe area: the sky runs
  under the status bar and home indicator, the content stays clear of them.
  0 in a normal browser tab; also fixes the home-screen web app.

### Changed — daylight sky, loader, night icons
- **The light theme wears the sky too** — the same eight skies as pale
  daylight (zenith colour on top, bright horizon below), navy ink, frosted
  white glass, a deep-sky blue accent and navy pill buttons. Switching theme
  fades one sky into the other.
- **Loader** (`components/SkyLoader.jsx`) — a cloud drifting past the sun
  with "Gathering the forecast" and the sources being asked ticking by,
  instead of grey skeletons. Used for city search, compare, the outlook, the
  summit forecast (its 10 models), the leaderboard and the planner.
- The loader's parts are separate layers that only move or fade, so it runs
  on the compositor: 8 paints in 3 s instead of 118. No filters on moving
  layers (the cloud's shadow is drawn in), a wider sway, no 3 px bob, and a
  calmer 1.6 s source ticker.
- Panels are a tint over the sky instead of a live backdrop blur (the sky
  behind them is a smooth gradient, so the blur was invisible but cost every
  frame on weaker GPUs); only the fixed bars and the suggestion list blur.
  The entrance no longer animates a blur either.
- Headlines read as sentences in German, French, Spanish and Italian
  ("Heute Nacht bleibt es trocken", "Morgen bleibt es trocken").
- Native controls follow the theme (`color-scheme`); the language list no
  longer shows light text on a white popup.
- Hour icons turn to the moon after sunset and before sunrise, from the
  city's (or summit's) real sun times; the hero's clear-sky icon uses them
  too instead of a fixed 21:00–06:00 guess.

### Changed — living sky design
- **The page wears the sky** of the city (or summit) on screen: night, dawn,
  day, cloudy, rain, storm, snow or dusk, from the current weather code and
  the local sun times (`lib/sky.js`). The gradient eases between skies; the
  light theme keeps its paper look.
- Glass panels over the sky, sunlight-gold accent, white pill buttons, the
  system font (SF Pro on Apple devices, Hanken Grotesk elsewhere) and
  sentence-case labels instead of spaced capitals; the → arrows are gone.
- **Hero** — the temperature as a large thin numeral on the sky, condition,
  "feels like" and agreement beside it; the details open in a glass card.
- Motion: the city, temperature and headline rise into place on load and on
  every new answer; cards reveal on scroll where the browser supports it.
  Reduced motion turns both off.
- Page titles use the translated page name instead of two-colour wordmarks;
  `<html lang>` follows the chosen language, so German compounds hyphenate
  in narrow cards and screen readers pick the right voice.
- Android builds on Android Gradle Plugin 9.4 / Gradle 9.6.

### Added — app shell (phase 3 of the app)
- **`mobile/`** — Capacitor 8 projects for Android and iOS (Swift Package
  Manager) that load metablend.app with the `MetaBlendApp` user agent, plus an
  offline screen. Native plugins: back button, location, share, haptics;
  SystemBars for the status bar and safe areas. Build steps and a device
  checklist in `mobile/README.md`.
- **App chrome on the website, only inside the app** — a bottom tab bar
  (Forecast · Hiking · More), notch / gesture-bar safe areas, footer, install
  button and beta banner hidden, toasts and the consent notice lifted above
  the bar; Android back goes back or closes the app on the first screen.
- **`/more`** — settings (language, °C/°F, dark/light — the same cookies as
  the home page) and links to rankings, heatmap, planner, aviation and the
  legal pages. 5 languages.
- Share uses the native sheet and "Near me" the native location inside the
  app; plugin code is only downloaded inside the app.
- Inside the app the header row (units, theme, language, section links) is
  hidden — it lives in the tab bar and More — and no service worker runs:
  Android drops the app's user agent on service-worker requests, which made
  the Hiking tab show the web teaser. The app is now also recognised by a
  cookie the boot script sets.

### Added — hiking UI (phase 2 of the app)
- **`/hike`** — inside the app: peak search (debounced, "near me" sorts the
  featured peaks by distance), 41 featured Alps peaks, and a peak page with
  Today / Tomorrow / Week: the summit window as the headline ("Summit window
  tomorrow 07:00–12:00 · storms likely from 14:00"), the summit temperature
  chart, an hour strip with summit wind, rain and storm risk, summit wind /
  freezing level / storm risk cards, and the week's summit lows/highs, wind
  and freezing level. Everyone else gets a crawlable teaser: the peak of the
  day's live summit window, the featured list and "Coming soon" store badges.
  All 5 languages; disclaimer and OpenStreetMap attribution on every view,
  the borrowed-trust note on the peak page. A peak whose models report no
  storm energy never gets a green headline — it says the storm risk is unknown.
- Header link **Hiking**; `/hike` in the sitemap; privacy notice lists Photon
  and OpenStreetMap (5 languages).

### Added — hiking engine (phase 1 of the app)
- **`/api/hike`** — summit forecasts: the outlook's ~10 models downscaled to
  the peak's height; summit wind interpolated from the 850 / 700 / 600 hPa
  levels; freezing level (GFS / ICON, else from the summit temperature);
  hourly thunderstorm risk (CAPE + rain chance, lightning potential in
  Europe); the summit window for today and tomorrow and what ends it
  ("storms from 14:00"); 7 summit days. Weights borrowed from the region's
  outlook learning. CDN-cached per peak for 30 min.
- **`/api/peaks`** — worldwide peak and hut search (OpenStreetMap via Photon,
  GeoNames fallback), 41 featured Alps peaks first, umlaut- and
  alias-tolerant ("glockner", "Raxalpe", "Oetscher"). Heights are
  OpenStreetMap's surveyed `ele` (Ben Nevis 1345 m, Mount Whitney 4420 m);
  the 90 m terrain model — which reads sharp summits 50–200 m low — is only
  the fallback and flagged `elevApprox`. A search answered while a source was
  down is cached for 5 minutes instead of a day.
- Summit windows end at sunset, use each day's own sun times (DST-safe), and
  never run across the night; peaks above 4200 m use the 500 / 300 hPa winds;
  models without upper-air wind sit the summit-wind vote out.
- The outlook's daylight rule is shared (`inDaylight`) so best-time-out and
  the summit window agree on what daylight is.

## 2026-09-29

### Changed — Today · Tomorrow · Week
- **The outlook's tabs are now Today, Tomorrow and Week**; the 14-day view is
  gone. Past a week only two models remain and the answer turns into a trend
  nobody plans a day around, so the page now spends its space on the days
  people actually plan.
  - **Today** — the rest of today hour by hour (from 18:00 on it runs through
    the night to 06:00), the next rain window, the best time out, UV / air /
    pollen and the radar. Headlines like "Dry for the rest of today" or "Rain
    through the night".
  - **Tomorrow** — the whole day hour by hour, rain window or "Dry tomorrow",
    its high and when, "3° warmer than today", high / low with the sources'
    agreement, and tomorrow vs the 10-year normal.
  - **Week** — the 7-day list as before, now with the week vs normal and
    rainy days vs normal (moved over from the 14-day tab).
  All 5 languages.
- **Leaner engine.** The model request fetches 8 days instead of 16 and the
  ensemble request (only used for week 2) is gone: one upstream call fewer per
  lookup. Records and the trend chart went with the 14-day tab.
- **Learning follows the tabs**: predictions are saved for days 1–7, the
  leaderboard ranks "Today & tomorrow" and "Week". Older day-8–14 checkpoints
  expire unscored instead of skewing the week's ranking.
- City pages lead with today's and tomorrow's headline.

### Fixed — "best time out" after dark
- The best time to be outside could land at 21:00, long after sunset: a
  calm evening won on wind alone. It now only considers daylight (from the
  city's sunrise to half an hour before sunset), ignores breezes under
  15 km/h, prefers temperatures near 21 °C, and shows nothing when every
  remaining hour is wet anyway. Today's and tomorrow's are picked separately.
- Tomorrow's rain headline starts at 06:00: a wet hour at midnight is
  tonight's (the Today tab covers the night) and no longer becomes "Rain
  likely 00:00–01:00 tomorrow".
- "Models split by 4° on tomorrow" → "… tomorrow" / "… on Monday"; German
  now says "am Montag", Spanish no longer says "el mañana".

### Added — the outlook: 48 hours, 7 days, 14 days
- **The page now leads with what's coming, not what's outside the window.**
  "Right now" shrinks to one line (tap for the details), and three tabs take
  over: **48 h** (hourly chart with the sources' spread band, hour strip, best
  time outside, UV/air/pollen, radar), **7 days** (low/high bar, rain chance and
  an agreement meter per day, "models split by N°" warnings, tap a day for its
  hours) and **14 days** (trend against the 10-year normal, an uncertainty band
  that visibly widens with range, week 2 labelled "trend only", this month's
  records). Each tab opens with a one-sentence answer: the next rain window,
  the best day to go outside, the trend. The last tab is remembered. All 5
  languages.
- **A new future engine, `/api/outlook`.** ~10 independent weather models in
  one Open-Meteo request (ECMWF, GFS, ICON, UKMO, GEM, JMA, Météo-France and the
  KNMI / DMI / MET Nordic high-resolution models) plus NWS, SMHI and DWD MOSMIX
  where they apply; ECMWF + GEFS ensembles (82 members) for the week-2 band;
  10-year normals from the climate archive. Sources were measured for
  independence first: the regional models' `*_seamless` variants turned into
  copies of each other after ~2 days and MET Norway's own forecast tracked MET
  Nordic to 0.04 °C, so pure models are used and MET Norway is only the
  fallback. Rain chance is a real probability where published, otherwise the
  share of sources calling rain — null (never 0 %) when nobody says anything.
- **MetaBlend now learns who's right about the future.** Every source's
  predictions at +6 / 12 / 24 / 48 h and for days 1–14 are saved per city and
  checked by the nightly cleanup against NOAA METAR history once their time
  has come (checkpoints are marked done before scoring, so nothing is ever
  counted twice). Separate weights per region and range (`outlook_weights`)
  feed back into the blend; the leaderboard gets **Right now · 48 h · 7 days ·
  14 days** tabs. Verified end to end against real Vienna airport data.
- **One upstream lookup per city and period, however many people look.** Both
  routes are served from Vercel's CDN (30 min outlook, 15 min right now,
  stale-while-revalidate, concurrent misses collapsed; errors never cached).
  Confirmed in production: repeat requests come back `HIT`.

### Changed
- `/api/forecast` is "right now" only: the 7-day bundle, hourly best time,
  10-year history, rain verdict and intraday chart moved to the outlook (about
  15 → 5 Open-Meteo calls per lookup). City pages (`/weather/<city>`) take their
  7-day table, rain sentence and climate line from the outlook.
- `app/page.js` split into focused components (1,431 → ~930 lines).
- The landing-page explainer and the privacy notice (the saved forecast range)
  updated in all 5 languages.
- **Station calibration really runs hourly now.** GitHub Actions' "hourly"
  schedule had been firing only every 6–8 hours, so the trigger moved into the
  database: a Supabase `pg_cron` job (`station-calibrate-hourly`, :17 every hour)
  calls the endpoint through `pg_net`, reading the key from Supabase Vault at
  run time. The GitHub workflow stays as a manual button. See
  `supabase/cron.sql`.

### Fixed — security: feedback input
- **Stored XSS on /heatmap.** Feedback city names are user input, and the
  heatmap pasted them straight into Leaflet popups, which render as
  innerHTML. Every interpolated popup value is now escaped
  (`lib/html.js`), which also neutralizes any rows already stored.
- **Feedback is validated before it can touch anything** (`lib/feedback.js`,
  unit tested): the temperature must be a real number (a string like `"abc"`
  failed every comparison, slipped past the range check and scored every
  source −2), the condition must be one of the form's keys (the
  `__calibrate__` job sentinel, sent with yesterday's date, could switch off
  the daily calibration), the city a short string, and malformed JSON is a
  400 instead of a logged 500.
- **The server no longer trusts the client for what it can derive itself.**
  The report date is always the city-local today; the weight region and the
  heatmap pin come from the city's own stored forecast coordinates, so a
  report can no longer steer another region's weights or drop a pin at
  arbitrary coordinates. Reports with nothing to compare against get no pin.

### Fixed
- **7-day weekdays and record dates were one day early for everyone west of
  UTC.** `new Date('2026-09-30')` is UTC midnight, which a New York browser
  renders as Tuesday. Calendar dates are now formatted in UTC
  (`formatCalendarDate`).
- **Feedback now shows its effect**: the new weights come back in the
  response and update the source cards in place. The old reload re-fetched
  whatever was typed in the search box, and hit the 15-minute cache anyway.
- The feedback form's "sunny" option is gated by the city's clock, matching
  the server rule, instead of the viewer's.
- The intraday consensus chart starts at the city's midnight, not the
  server's UTC midnight.
- The 7-day strip and compare view show "–" instead of a bare "%" when no
  source reported a rain probability.

### Changed
- `/api/cleanup` now prunes `consensus_history` and `error_log` after 30 days;
  both grew without bound. New indexes on `forecasts(created_at)` and
  `consensus_history(created_at)` in `setup_all.sql` — **re-run it once in the
  Supabase SQL editor** (idempotent) to create them.
- City-local time helpers (solar hour, night, local date, local midnight)
  live in one pure module, `lib/localtime.js`, shared by server and client —
  they had been copied into four places.
- Removed a stray, unused root `layout.jsx` and untracked `_dev.log`.
- **Vercel Speed Insights is live** (cookieless Core Web Vitals). The package
  had been installed for months, but its snippet sat in that stray file and
  never loaded. Disclosed in the privacy notice in all 5 languages, whose
  retention section now also states the 30-day pruning.

## 2026-08-09

### Fixed — sources could publish a probability they never reported
- **MET Norway was injecting a fabricated 0 % rain probability into every
  search since launch.** `locationforecast` reports precipitation *amount*,
  never `probability_of_precipitation` (verified against both the compact and
  complete products, four continents) — but the fetcher read
  `probability_of_precipitation ?? 0` and flagged the result `rainIsProb:
  true`. A high-weight source therefore voted "0 % chance" in every rain
  consensus, which is the underlying cause of the headline reading "no rain"
  while other sources reported active rain. Its amount now becomes a
  pseudo-probability in the same fallback tier as NASA POWER and GeoSphere:
  usable when no real probability source answered, never a vote of its own.
- Tomorrow.io, Visual Crossing and Open-Meteo had the same `?? 0` pattern and
  would have published a fabricated 0 % on any response missing the field.
  All four sources now report `rainPct: null` with `rainIsProb: false` when
  the probability is absent. Regression tests cover the whole class.
- The aviation TAF-vs-METAR comparison anchored to `Date.now()`, which on an
  ISR page is the regeneration time rather than the observation's. It now uses
  the METAR's own `obsTime`, and `activeTafPeriod()` refuses an unknown
  reference time instead of matching the first period. This also clears the
  one ESLint error in the repo (`npm run lint` is green again).

## 2026-07-12

### Added — Aviation, per dispatcher feedback
- **Ceiling and visibility are now the lead values on every airport page** —
  they decide dispatch legality and alternates, so they get the big numbers,
  each colored by its own NWS category (LIFR purple → VFR green), with
  "lowest BKN/OVC layer AGL" spelled out. Wind, temperature and QNH moved
  down into the small grid.
- **Significant-weather flagging from METAR and TAF**: an alert strip below
  the disclaimer surfaces thunderstorms, freezing precipitation, hail,
  squalls, funnel clouds, dust/sand storms, ice pellets, blowing snow and
  TAF windshear groups — severe in red, caution in amber, each with its time
  window. Flagged codes are also highlighted inline in the TAF timeline.
- **RVR** is shown when (and only when) it is measured in the METAR raw
  text — RVR is never forecast, so it never appears under a TAF.
- **Live TAF-vs-METAR divergence**: each airport page compares the latest
  METAR against the TAF period valid right now, at category level plus
  significant weather, and shows a card only on disagreement ("Ceiling:
  METAR IFR vs TAF MVFR — conditions worse than forecast"). Vicinity
  variants count as anticipated (VCTS in the TAF matches TS in the METAR),
  TEMPO overlays count for weather but not for category, and unknown values
  never count as divergence.

### Added — Design
- **Source-spread strip in the hero**: every reporting source as a dot on a
  temperature scale centered on the consensus (minimum ±4 °C, so a tight
  cluster actually looks tight), colliding dots stacking into lanes, the
  MetaBlend value as the only accent-colored mark. The one-glance version of
  what the product does; per-dot tooltips, source cards below stay the
  detail view. All 5 languages.
- **Live flight-category board on /aviation**: 30 airports in three regional
  groups as chips colored by their current VFR/MVFR/IFR/LIFR category (one
  batched METAR call, 10-minute revalidation, same no-guessing category gate
  as the airport pages — unclassifiable METARs show "–").
- Back buttons on the aviation hub and airport pages, matching the other
  subpages.
- **MetaBlend Local highlighted in the source cards**: pinned first (the API
  appends it last), emerald border and glow, an "our model" badge in all 5
  languages — while the card body stays identical to every other source, so
  it visibly competes on the same terms.

### Added
- **Landing-page explainer**: "What is consensus forecasting?" in plain
  language above the footer, in all 5 languages — the first real prose on
  an otherwise UI-only page, phrased around the generic queries new
  visitors search for.
- The verification tooling is committed and re-runnable:
  `scripts/verify-aviation.mjs` + `scripts/verify-local.mjs` with method and
  results in `docs/aviation-verification.md` and
  `docs/metablend-local-verification.md`.

### Fixed — rain headline vs. sources contradiction
- The hero could confidently say "No rain" while source cards right below
  reported "moderate rain": the rain consensus only averaged sources with a
  true precipitation-probability feed, so sources *observing* rain (but
  reporting it only as a condition) couldn't move the number. Their share
  now works as an ensemble vote that floors the headline probability, the
  hero notes "N of M sources report rain now", and the confident no-rain
  banner becomes an explicit "Rain possible — the sources disagree" state
  whenever ≥2 sources report active rain or today's daily outlook is stormy —
  it never claims "no" against evidence, and never silently disappears.
- Mobile: long metric labels could escape their card (German "Luftqualität");
  labels now wrap inside the card and the German label is the shorter (and
  more Austrian) "Luftgüte".

### Fixed — METAR decode-hardening (unreported values fail visibly)
- `VV///`, `OVX` and `BKN///` (ceiling-forming layer, height not reported)
  no longer disappear into a green "No ceiling" — the page shows *Obscured*
  (LIFR purple) or *Not reported* (gray), and the flight-category badge is
  replaced by an explicit **CAT N/A** chip naming the missing input. A METAR
  with missing visibility can no longer silently read as VFR.
- Variable wind (VRB): the crosswind section states that per-runway
  components cannot be computed and gives the honest worst case (full wind
  speed as crosswind on any runway) instead of silently vanishing.
- AUTO / COR / CAVOK are surfaced as chips next to the station name.
- TAF cloud bases are zero-padded (BKN005, not BKN5).

### Verified
- **Aviation math audited against independent references.** On live METARs for
  LOWI, LOWW, EDDM, EGLL, KJFK and KLAX: flight-rules classification matches
  aviationweather.gov's own category everywhere and the NWS boundary table on
  all 12 edge cases; runway wind components match an independent vector-math
  implementation on every runway end, with the from-left/from-right sign
  convention proven by known-answer cases; pressure altitude is within 3 ft of
  the FAA formula. Density altitude reads 15–112 ft *above* the exact ISA
  dry-air value on the test fields — conservative in the safe direction; the
  page already labels it an approximation and defers to POH charts. The red
  "not for flight planning" disclaimer renders unconditionally in the page
  component and was confirmed live on all 16 sitemap airports.
- **MetaBlend Local verified against an independent ground truth.** Meteostat
  hourly observations (which feed nothing in the current calibration — it's
  only the cleanup fallback and Visual Crossing is configured) scored ~1,000
  stored forecasts across 10 cities / 3 days: MetaBlend Local ranks #2 of 14
  sources on overall MAE (0.91 °C) and beats 12 of 13 raw sources on strictly
  paired samples (edges +0.01 to +0.48 °C per forecast); only the
  Germany-only Bright Sky is marginally ahead (−0.07 °C, n=29). Early data —
  one weather regime, European summer — but the leaderboard position is not
  an artifact of scoring against its own training signal.
- Terms now call out the Aviation pages explicitly in the safety-critical
  clause (all 5 languages) and credit OurAirports in the attribution list.

## 2026-07-11

### Added — MetaBlend Aviation
- **`/aviation` hub with ICAO search and `/aviation/<icao>` airport pages**:
  decoded METAR and TAF, flight-rules badge (VFR/MVFR/IFR/LIFR), head/cross
  wind components for every runway end (best headwind starred), pressure and
  density altitude — NOAA Aviation Weather Center data plus OurAirports
  runway data, 12,118 ICAO airports bundled at build time. Supplementary
  information only; a "not for flight planning" disclaimer sits on every
  page. Linked from the header nav (5 languages) and the footer.

### Added
- New app icon (cloud + sun in brand emerald), rasterized from an SVG source
  into all favicon/PWA sizes.
- Contact address info@metablend.app in the footer and the privacy notice
  (all 5 languages).

### Fixed
- **Batch weight upsert violated the live NOT NULL constraint on `name`** —
  every batch since the 07-09 speedup had silently fallen back to the slow
  per-row path (the error-log tripwire added on 07-09 caught exactly this,
  194 entries). Batch rows now carry the name column; verified clean in
  production.
- Plausible reports to the single canonical domain now that metablend.app
  exists in the dashboard.

## 2026-07-09

### SEO
- **metablend.app is the canonical domain everywhere** — share text, embed
  widget, RSS feed, OG image, README and the GitHub workflows (redirect-safe
  `curl -L`, so flipping Vercel's primary-domain redirect can't break crons).
- **IndexNow ping on every deploy** (GitHub Action + public key file) for
  instant Bing/Yandex indexing; honest sitemap `lastModified` for static
  pages.
- All meta descriptions trimmed under Bing's 160-character limit — URL
  inspection flagged them as Errors, which counts against indexing a new
  domain.

### Fixed
- **Hourly station calibration no longer 504s**: weight upserts batched (17
  round-trips → 1), METAR ground truth prefetched in parallel across cities,
  `maxDuration 300` on the calibration routes. Batch failures now log to
  `error_log` instead of silently degrading.

## 2026-07-07

### Added — per-city pages
- **Server-rendered city pages** at `/weather/<slug>` (e.g. `/weather/vienna`)
  with a crawlable hub at `/weather`: real consensus data in plain HTML —
  current conditions, a semantic 7-day table, which sources are currently most
  trusted in that region, and climate context. ISR-cached 15 minutes (no
  build-time fetching, so deploys don't burn upstream quota). 54 curated
  cities in the sitemap; any other city renders on demand. This is the
  programmatic-SEO surface: "weather <city>" queries vastly outnumber
  "weather app" queries, and the per-city accuracy data is content nobody
  else has.
- **`/?city=X` deep links work now** — the home page loads that city on
  mount. The RSS feed has been linking to these URLs all along; they used to
  do nothing.
- Plausible analytics now report to both domain dashboards (comma-separated
  `data-domain`), so canonical-domain visits aren't lost.

### SEO
- **The site is finally findable.** English-first metadata (the html said
  `lang="de"` with German titles while the SSR content is English), a
  keyword-rich title/description with a `%s · MetaBlend` template, per-page
  titles and descriptions for the leaderboard, heatmap, planner, privacy and
  terms (they all shared the root title before), JSON-LD `WebApplication`
  structured data, and `metablend.app` declared as the canonical domain across
  metadata, sitemap and robots — consolidating ranking signals that were split
  between the two live domains.

### Added
- **Consensus 7-day forecast.** The daily strip was single-source (Open-Meteo
  only) — odd for a product whose thesis is "never trust one source". It now
  blends five keyless daily forecasts (Open-Meteo best-match, GFS, ICON,
  ECMWF, MET Norway) per day with the same learned weights as the live blend
  (`blendDailyForecasts`, pure and unit-tested).
- **Wind accuracy counts now.** METAR observations carry wind; hourly station
  calibration scores each source's wind forecast on a stricter-scaled scheme
  (±3/8/15/25 km/h) as a second delta alongside temperature.
- **Day/night bias buckets for MetaBlend Local.** Consensus errors are
  asymmetric (models miss nighttime cooling), so the per-city bias now learns
  and serves separate day (06–21 local) and night buckets, falling back to a
  samples-weighted blend while one bucket is still cold.
- **Nightly backups.** `/api/backup` exports the learned state (weights, bias,
  feedback, stats) and a GitHub Action stores it as a 30-day artifact —
  Supabase's free tier has no automated backups and this data is the product's
  memory. Reuses the existing `CALIBRATE_SECRET`; `error_log` excluded.
- **Learning-pipeline unit tests.** The weight normalization core
  (`buildWeightUpdates`), the bias EMA (`emaBias`) and the daily blender are
  now pure, exported and covered by `node --test` (21 tests).

## 2026-07-06

### Fixed
- **Hourly station calibration actually runs now.** It required a Weather
  Underground PWS key that was never configured, so every hourly run since
  launch had silently skipped. Ground truth now comes from aviation METAR
  observations (NOAA Aviation Weather Center — free, no key): all fresh
  reports within 60 km of each recently-searched city, median of the nearest
  four. One bbox request per city instead of up to seven, and it feeds
  MetaBlend Local's per-city bias learning from day one.

### Added
- **Six new keyless sources.** ECMWF IFS, NOAA GFS and DWD ICON as individual
  model feeds via Open-Meteo (genuine model diversity, each weighted
  separately), plus three regional agencies: NWS/weather.gov (US, hourly
  gridpoint forecast with real precipitation probability), Bright Sky/DWD
  (Germany, station observations) and SMHI (Scandinavia + Baltic, the new
  snow1g API — pmp3g was retired 2026-03). All verified against the live
  endpoints; regional sources return null outside their coverage boxes.
- **MetaBlend Local — our own prognostic source.** The live consensus
  corrected by a learned per-city temperature bias: an EMA of
  (ground truth − consensus) fed by user feedback and the hourly PWS station
  calibration (`lib/blend.js`, new `city_bias` table, RLS enabled). Served
  once a city has ≥3 samples. Deliberately excluded from the consensus it
  derives from (no circularity), but stored and scored like any other source —
  the leaderboard will show whether it earns its keep.
- **The whole site speaks all five languages now** (EN/DE/FR/ES/IT), not just
  the home page: the privacy notice and terms are fully translated (server
  wrapper keeps the SEO metadata, a client component renders the localized
  body from the language cookie), and the leaderboard, heatmap, planner and
  footer use the shared dictionary via a new `useLang()` hook. Month names in
  the planner localize via `toLocaleDateString`. The consent-banner text now
  honestly lists the preference cookies (language, unit, theme, recent
  cities) instead of claiming there is only one.
- **Light mode.** Dark stays the default and the brand; the sun/moon toggle in
  the header opts into a print-style light theme (paper surfaces, ink text,
  the emerald recalibrated to emerald-700 for AA contrast on white). The JSX
  keeps its dark-palette classes — `globals.css` owns the entire translation
  in one `[data-theme="light"]` block, applied before first paint via a cookie
  (`metablend_theme`), so there is no flash either way. Map tiles drop the
  dark-invert filter in light mode.
- **The current condition is finally in the hero** — big weather icon plus the
  translated condition ("Partly cloudy") above the temperature, judged
  day/night by the city's own clock. Previously the single most-asked weather
  question was only answered inside the per-source cards.
- **The MetaBlend logo is clickable** and returns to the start view.

### Accessibility
- Dimmest text bumped from `zinc-600` to `zinc-500` everywhere (the old value
  sat below AA contrast on the card background); visible `:focus-visible`
  outline for keyboard users; the toast announces via `role="status"`; unit
  toggle exposes `aria-pressed`; the language select and theme toggle have
  proper labels in all five languages. (Reduced-motion support already
  existed.)

### Changed
- **Privacy notice matches reality again.** Community feedback is retained to
  power the heatmap and long-term rankings (it was previously described as
  deleted within 48 h — true before yesterday's retention change); reports
  always carry the searched city's geocoded coordinates, never device GPS,
  and the notice now says so; the server-side validation providers (Weather
  Underground, Meteostat) are listed as data recipients.

## 2026-07-05

Correctness pass on the consensus and the learning loop (after a code review).

### Fixed — rain consensus
- **`rainPct` no longer mixes humidity/cloud cover into the rain answer.** Every
  source now declares whether its number is a true precipitation probability
  (`rainIsProb`); OpenWeatherMap, WeatherAPI, World Weather Online and
  Weatherstack were reporting cloud cover or humidity as "rain %", which biased
  "Will it rain today?" toward yes. The consensus rain %, the ≥40% yes/no answer
  and the heavy-rain warning now use only real probabilities (Open-Meteo,
  MET Norway, Tomorrow.io, Visual Crossing), with the NASA POWER / GeoSphere
  precip-amount heuristics as fallback. Sources without a probability show no
  rain % on their cards.

### Fixed — timezones
- **"Best time to be outside" uses the city's clock, not the server's** (UTC on
  Vercel). Previously the "hours left today" filter was wrong for any city far
  from UTC.
- **The "no sunny reports at night" guard is now local time**, estimated from
  the report's longitude — it was checking UTC, which blocked e.g. Sydney from
  reporting sun for most of its day.

### Fixed — weight learning loop
- **New `lib/weights.js`** — the load → score → normalize → persist pipeline the
  five calibration paths had each copy-pasted (and let drift) now lives in one
  place. Persistence uses an **upsert**: the old `.update().eq(region)` silently
  no-oped when the `(id, region)` row didn't exist, and its error fallback wrote
  to every region at once.
- **`/api/calibrate` scores with the `daily` thresholds** — it compares point
  forecasts against Visual Crossing's 24-h mean, same as the Meteostat check,
  but was using the tighter `instant` scheme.
- **No more double scoring** — the Meteostat validation in `/api/cleanup` now
  runs only when Visual Crossing isn't configured, so each day's forecasts are
  scored once, not twice against two different ground truths.
- Meteostat validation skipped days whose average temp was exactly 0 °C (falsy
  check), scored duplicate forecast rows per API instead of the latest, and
  lacked the ±5 °C outlier guard the other paths apply — all fixed.
- "Latest forecast per API" is now actually the latest (`order by created_at`;
  row order was unspecified before).

### Fixed — dates & stats
- **Forecasts are tagged with the city's local date**, not the server's UTC
  date (`localDateForLon`, solar-time approximation from the longitude). An
  evening search in Asia/Pacific used to land on the wrong calendar day, so
  daily calibration compared it against the wrong day's actuals. The
  "vs yesterday" badge uses the city's yesterday too.
- **`api_stats` updates are atomic** — a new `bump_api_stats` DB function
  (setup_all.sql) does the EMA + counters in one upsert, so concurrent forecast
  requests can't clobber each other's counts. Falls back to the old
  read-modify-write on DBs that haven't re-run setup_all.sql. Anon execution is
  revoked so the public key can't pollute stats via `/rpc`.
- **`npm run lint` actually lints now** — the script was a bare `eslint` with
  no target, which checks nothing; it's `eslint .`. The two
  `react-hooks/set-state-in-effect` errors it then surfaced (the deliberate
  post-hydration cookie/localStorage sync in `page.js` and the widget) are
  documented and locally disabled — reading those values in a state
  initializer would cause a server/client hydration mismatch.

### Changed
- **Community feedback is no longer deleted after 48 h** — only the internal job
  sentinels age out. Real reports feed the heatmap, which was pointless with a
  two-day memory.
- `/api/cleanup` is no longer fired on every forecast cache miss (it's a daily
  cron; that was two table-scan deletes per search).
- Job routes (`calibrate`, `cleanup`, `station-calibrate`, `self-calibrate`)
  declare `maxDuration = 60` so long runs aren't cut off at the default limit;
  station-calibrate reads its PWS stations in parallel.
- Feedback rejected by validation no longer burns the one-report-per-hour slot
  (the limit is marked only after a report is accepted).
- A weather source with an invalid API key (401/403) is treated as "not
  configured" instead of showing as "down".
- City suggestions are debounced (250 ms) and drop out-of-order responses.

## 2026-06-22

Security hardening pass (after an application security review), plus social/SEO
and attribution fixes.

### Security
- **Rate limit on `/api/forecast`** — the cache-miss path is throttled per IP
  (40/min) so nobody can drain the metered upstream weather APIs (and run up
  costs) by spamming distinct cities. Cache hits stay free.
- **Cron endpoints gated by `CRON_SECRET`** — `/api/calibrate`, `/api/cleanup`,
  and `/api/webhook` now reject unauthenticated callers once `CRON_SECRET` is
  set (Vercel attaches it to cron invocations automatically; the forecast route
  passes it on its internal calls). Until it's set they stay open, so nothing
  breaks before the env var is added. New shared helper `lib/auth.js`.
- **Removed the legacy `/api/migrate` route** — an unauthenticated DB-write
  endpoint that `supabase/setup_all.sql` long ago superseded.
- **Calibrate secret is header-only** — `/api/self-calibrate` and
  `/api/station-calibrate` no longer accept the secret as a `?key=` query param
  (query strings can leak into access logs); `x-calibrate-key` / Bearer only.
- **Security headers** — `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
  and a `Permissions-Policy` are now sent on every response (`next.config.mjs`).
  No `X-Frame-Options` on purpose, so the `/widget` embeds keep working.

### Added — social & SEO
- **Generated OG/Twitter share image** — `app/opengraph-image.js` +
  `twitter-image.js` render a branded 1200×630 card. The old metadata pointed at
  an `og.png` that never existed, so every shared link showed a broken preview.
- **`robots.txt` and `sitemap.xml`** via `app/robots.js` / `app/sitemap.js`.

### Fixed
- **Terms copyright wording** — reworded so "no license … is granted" can't be
  misread as granting one.
- **Privacy notice** now discloses BigDataCloud reverse-geocoding (used only when
  you tap "my location").
- **Rain radar** map tiles carry the standard "OpenStreetMap contributors"
  attribution (matching the heatmap).
- Removed unused create-next-app scaffold SVGs from `public/`.

### Environment variables
- `CRON_SECRET` — gates the cron job endpoints. Set it in the host environment
  (Vercel sends it to crons automatically).

## 2026-06-21

Beta launch hardening: locked down the database, made the forecast resilient,
unified the scoring math, added self-calibration, a few user-facing features,
error logging, and the legal/site pages.

### Security
- **Database locked down with RLS.** All tables now have row-level security
  enabled with **no policies** (deny-all for the public anon key). The server
  uses `SUPABASE_SERVICE_ROLE_KEY` (`lib/supabase.js`), which bypasses RLS; the
  browser only ever talks to `/api/*` routes. Verified via Supabase's security
  advisor.
- **`supabase/enable_rls.sql`** — drops any lingering permissive policies, then
  enables RLS on every app table. **`supabase/setup_all.sql`** — one-shot,
  idempotent, RLS-neutral schema setup (consolidates all migrations, drops the
  `forecasts.api_id` FK that blocked inserts, adds `forecasts.created_at`).

### Calibration & scoring
- **`/api/self-calibrate`** (admin, gated by `CALIBRATE_SECRET`) — probes a
  16-city basket, rebalances weights against the live consensus median, and
  seeds forecasts so the daily cron can refine them against real actuals. A
  "Recalibrate weights" button on the leaderboard triggers it (prompts for the
  key).
- **`/api/station-calibrate`** — finds Weather Underground personal weather
  stations within 10 km of each recently-searched city, takes the median of their
  live temperatures as ground truth, and re-weights the last hour of forecasts
  against it. Real measured actuals. Gated by `CALIBRATE_SECRET` and triggered
  hourly by a GitHub Action (Vercel sub-daily crons need a Pro plan).
- **`lib/scoring.js`** — single source of truth for `median`, `deltaFromDiff`,
  and `rawFactor`; the feedback, calibrate, cleanup, self-calibrate, and
  station-calibrate routes all share it (with a `node:test` suite, `npm test`).
- **Exponential weight scaling** — `rawFactor` now scales `exp(avgScore * 0.5)`
  so accurate sources pull far more weight (linear scaling let weights converge);
  floor lowered to 0.01.
- **Outlier penalty** — any source more than 5 °C off the cross-API median temp
  takes a hard −2, on top of the actual-vs-forecast delta.
- **Feedback re-weights on every report** (`MIN_REPORTS_TO_UPDATE` 5 → 1).

### Reliability
- **Keyless 7-day fallback** — if Open-Meteo's daily endpoint is down, the
  forecast falls back to a MET Norway daily aggregation instead of blanking the
  strip; `geocodeCity`/`fetchOpenMeteo` now degrade on non-OK/non-JSON responses
  instead of 500-ing the route.
- **`/api/cleanup` added to the cron** (daily) alongside `/api/calibrate`.
- Forecast insert failures are now logged instead of silently swallowed.

### Added — source
- **GeoSphere Austria** — a free, keyless DACH-region source (Austria coverage),
  seeded for the `europe` + `global` weight pools only.

### Added — features
- **Favorite cities** — star toggle on a loaded city; saved to `localStorage`
  and shown as chips.
- **Leaderboard accuracy sparklines** — per-API bar sparkline of recent scoring
  deltas (from `delta_history`).
- **PWA install prompt** — an "Install app" button via `beforeinstallprompt`.
- **Beta disclaimer** — a `BETA` badge + in-development banner (`BetaBanner`) on
  every page, translated across EN/DE/FR/ES/IT.

### Added — observability
- **Error logging** — `lib/log.js` (`logError` + `withErrorLog`) always logs to
  the server console (→ Vercel logs) and best-effort writes to a new `error_log`
  table; `/api/forecast` and `/api/feedback` handlers are wrapped.

### Added — legal & site
- **Footer** on every page with a **GitHub source link**, Privacy/Terms links,
  copyright, and weather/map data attribution.
- **`/privacy`** — plain-language notice (cookies, feedback data, IP
  rate-limiting, Plausible analytics, third-party APIs, Supabase/Vercel hosting,
  ~48h retention; contact via GitHub issues).
- **`/terms`** — beta "as is" disclaimer, acceptable use, copyright, and
  data-source attribution/licenses (Open-Meteo CC BY, MET Norway, OSM ODbL, …).
- Heatmap map tiles now carry the standard "© OpenStreetMap contributors"
  attribution.

### Fixed
- **Offline banner** only shows when the device is genuinely offline
  (`navigator.onLine`), not on any failed request.
- **Service worker** (`public/sw.js`) only caches successful same-origin shell
  responses, never the API; cache bumped to `v2`.
- **Leaderboard** falls back to a region-less query on pre-migration databases.

### Changed
- **License changed from MIT to all-rights-reserved.** The source stays public on
  GitHub for transparency, but reuse now requires permission.

### Database migrations (run in the Supabase SQL editor)
- `supabase/setup_all.sql` — full idempotent schema (safe to re-run; RLS-neutral).
- `supabase/enable_rls.sql` — lock the database down (run after setting
  `SUPABASE_SERVICE_ROLE_KEY` in the server env). Adds/locks the `error_log` table.

### Environment variables
- `SUPABASE_SERVICE_ROLE_KEY` — server-only; bypasses RLS. **Required in
  production** once RLS is enabled (set in `.env.local` and on Vercel).
- `CALIBRATE_SECRET` — gates `/api/self-calibrate`.
- `WUNDERGROUND_KEY` — Weather Underground PWS API key for `/api/station-calibrate`
  (the hourly cron requires a Vercel plan that allows sub-daily crons).

## 2026-06-04

A large batch of new features, internationalization, docs, and fixes.
Baseline for this entry is commit `5a5e2f5` (9 weather sources, region weights,
median-based feedback weighting).

### Added — forecast & display
- **Rain radar** — Leaflet map with a live RainViewer overlay over an
  OpenStreetMap base, loaded from CDN (`lib/leaflet.js`, `app/components/RainRadar.jsx`).
- **UV index, air quality (AQI) & pollen** — fetched from Open-Meteo's keyless
  air-quality API and shown as color-coded cards in the hero.
- **Simple rain answer** — a large "Yes, it will rain today 🌧 / No rain today ☀️"
  card driven by the 40% consensus threshold.
- **Severe-weather warning** — prominent red card when every source agrees on
  thunderstorms or heavy rain (>80%).
- **Best time of day** — picks the nicest remaining daylight hour (low rain,
  15–25 °C comfort band, low wind) from Open-Meteo hourly data.
- **Details section** — snowfall (mm), visibility (km), cloud cover (%), ground
  temperature, and precipitation (mm), color-coded.
- **Climate context** — current-month historical average temp, today-vs-average,
  and average rainy days, from the Open-Meteo ERA5 archive.
- **Weather records** — hottest / coldest / wettest for the current month over
  the last 10 years, with a "close to a record" flag.
- **Weather trend** — "getting warmer / colder / stable" next to the 7-day title,
  computed from the existing 7-day data.
- **Vs. yesterday** — indicator in the hero comparing today's consensus with
  yesterday's actual temperature (ERA5 archive).
- **Intraday consensus chart** — SVG sparkline of how today's consensus
  temperature has moved, from saved `consensus_history` snapshots.

### Added — pages & sharing
- **`/heatmap`** — world map of submitted feedback, dots colored by how accurate
  the consensus was (green → red).
- **`/leaderboard`** (reworked) — per-region API rankings via region tabs, now
  also showing each API's uptime % and average response time.
- **`/planner`** — travel planner with a 12-month avg-temp & rainy-days chart and
  "best months to visit" (`/api/planner`).
- **`/widget/[city]`** — minimal 300×200 embeddable consensus card.
- **Share button** — native Web Share on mobile, formatted clipboard copy on
  desktop, with a "Copied!" toast.
- **Embed button** — shows a live widget preview plus copyable iframe code.
- **Recent cities** — last 5 searched cities (deduped) as clickable chips,
  stored in the `metablend_recent` cookie.
- **City comparison** — Compare mode shows two cities side by side
  (temp / rain / wind / consensus).

### Added — units, i18n, UX
- **°C / °F toggle** — unit selector by the language switcher; preference stored
  in `metablend_unit` (1-year cookie); every temperature and the feedback input
  convert accordingly, with the unit shown next to each value.
- **Full internationalization** — weather conditions, AQI categories
  (Good/Moderate/Unhealthy…/Hazardous), UV levels, and pollen levels are now
  translated via `translateCondition`, `uvText`, `aqiText`, `pollenText` in
  `lib/i18n.js` across EN/DE/FR/ES/IT; all API-derived strings run through i18n.
- **Keyboard shortcuts** — Enter to search, Escape to clear and close suggestions.

### Added — APIs, jobs & infrastructure
- **15-minute response cache** in `app/api/forecast` (in-memory, keyed by
  city + language).
- **Offline mode** — service worker (`public/sw.js`) caches the app shell;
  last forecast per city is cached in `localStorage` and shown with an
  "you are offline" banner when the network is down.
- **PWA** — generated 192/512 + apple-touch icons, manifest theme color set to
  `#0e0e12`, installable on iOS/Android.
- **`/api/rss`** — RSS 2.0 feed of the last 24h of consensus snapshots for a
  city (`application/rss+xml`).
- **`/api/webhook`** — POSTs to `WEBHOOK_URL` when a city's consensus confidence
  drops below 40%; fired in the background by the forecast route.
- **`/api/calibrate`** + **`vercel.json` cron (6am UTC daily)** — scores
  yesterday's forecasts against Visual Crossing historical actuals and re-weights
  the APIs using the same logic as user feedback.
- **API response-time & uptime tracking** — each source call is timed (5s
  timeout via a shared `tfetch`); failed sources show a red "down" badge; rolling
  averages and success/fail counts persist to the `api_stats` table.

### Changed
- Forecast route now returns lat/lon, extras, details, climate, records,
  per-source response times, down sources, yesterday's temp, and today's history.
- Feedback now stores lat/lon and a consensus-accuracy score (for the heatmap);
  inserts gracefully retry without the new columns if the migration hasn't run.
- Feedback validation: "Clear"/"Klar" is allowed at any hour; only
  "Sunny"/"Sonnig" is rejected between 9 PM and 6 AM. The condition picker shows
  "Clear" alongside "Sunny" during the day.
- Code cleanup pass: trimmed AI-style comments to a more natural style and
  removed a redundant abstraction in the forecast route.
- Added `README.md` (overview, consensus explanation, stack, sources, setup,
  contributing) and an MIT `LICENSE`.

### Fixed
- Share/Embed button icons (`↗`, `</>`) are now vertically centered with the
  label (`inline-flex items-center`, `leading-none`).
- Embeddable widget's "MetaBlend" mark is centered along the bottom (was pinned
  bottom-right and looked off-center).

### Database migrations (run in order in the Supabase SQL editor)
- `supabase/migration4.sql` — `lat`, `lon`, `accuracy` on `feedback` (heatmap).
- `supabase/migration5.sql` — `consensus_history` table (RSS + intraday chart).
- `supabase/migration6.sql` — `api_stats` table (response time + uptime).

### Environment variables
- `WEBHOOK_URL` — optional; target for low-confidence alerts.
- `VISUAL_CROSSING_KEY` — required for the daily calibration cron (already used
  as a weather source).
