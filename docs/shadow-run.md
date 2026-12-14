# Weighting shadow run: dates

| Date (UTC) | What |
|---|---|
| 2026-11-06 22:17 | First rows: airports only (`truth = 'metar'`). |
| 2026-11-07 12:17 | Full run: airports, official Austrian town stations (`station`) and five summits (`summit`). |
| 2026-11-21 | Interim report, two weeks of the full run. |
| 2026-12-05 | Final report, four weeks. Rows are kept 30 days, so all of it is still there. |

## Dates that split the data

The reports read `station_errors`. Anything below changes what a source's errors mean, so the reports score that source separately on each side of the date.

| Date (UTC) | Source | Change |
|---|---|---|
| 2026-11-07 12:22, deploy of `49f2112` | `geosphere` | Moved from INCA-v1 (the south-west corner of a small box) to the nearest cell of INCA-v2. Errors before and after are different data. |
| the deploy of `fix/weatherapi-storage` (the changelog has the day) | `weatherapi` | No longer in `errors`: its terms allow 60 minutes for current conditions, and its error beside the station's reading is its value (`lib/retention.js`). A report covers it up to that deploy only. |

## What the run keeps since the interim report

Two things the interim report of 2026-11-21 could not say, kept from the deploy of `feat/shadow-summit-shown-and-weights` on (owner, 2026-11-21; the changelog has the day):

- **What the app shows on a summit.** A summit row's `shown` holds the temperature the app's peak view displays for that hour: the same blend (`lib/hike/blend.js`) with the outlook's weights (`lib/shadow.js`, `summitShown`). Rows before that deploy have none, so the final report scores summits' shown value only from then on.
- **The live weights, once a day.** The nightly job writes one row per region into `weights_daily` (`supabase/weights-daily.sql`): the day and `{ source: weight }` as the forecasts use them. With them the final report can describe today's formula (how many sources tie, how far the weights move from day to day). Drop the table with `station_errors` once the formula is decided.

## Two entries on a summit row that are no sources

Only the summit rows written between the deploy of `feat/summit-free-air-shadow` (2026-12-05 18:48 UTC; owner: shadow only, nothing visible) and the deploy of `fix/summit-shadow-waits-for-levels` hold two more entries in `errors` beside the models: the run of 19:17 UTC of 5 December and each hourly run after it until that fix went live (the changelog has the day). A report must not count them as sources:

- **`variant:free-air`**: the air's temperature at the summit's height that hour, between two pressure levels, the mean of ECMWF, GFS and ICON (`lib/shadow.js`, `freeAirAt`), minus the station's reading.
- **`variant:half-icon-free-air`**: half ICON's value as the app asks it today, half that free air, minus the reading. Missing when ICON has no value for the hour.

Why: Open-Meteo brings each model's 2 m value from the model's own ground up to the summit with a fixed 6.5 °C per km, and that ground lies 100 to 1,700 m below the tops. From 7 November to 5 December the peak view was 3.4 °C too cold on average at these five summits and 7.8 °C on 1 to 5 December. The two entries were meant to run the same comparison on live rows before anything shown changes.

Why they stopped: no pressure level is on our own Open-Meteo server's disk. It reads them from S3 inside the request, files of 150 to 200 MB whenever a new run has landed. At 19:17 UTC of 5 December two of the five requests ran into the 4 s limit in a row, and the gate left our server out for ten minutes for every visitor. The hourly job asks no free-air request since the fix. The functions stay in `lib/shadow.js` (`airLevels`, `freeAirUrl`, `freeAirAt`, `summitVariants`). They come back into the job when the levels are synced to that server's disk and a background request can no longer start a pause.
