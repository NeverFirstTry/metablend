# Launch day, Thursday 17 December 2026

One page for the day both apps go live (date and times: owner, 2026-12-04). Times are Vienna time (UTC+1). The normal figures are from
production, 23 November to 1 December 2026; the own Open-Meteo server answers first since the evening of
29 November.

## Rules for the day

- **No merges and no code deploys.** The one planned exception (owner, 2026-12-01 and 2026-12-04): at midday,
  set the two store-badge variables in Vercel, then push one changelog-only commit to main with the release
  entry. Its build is the day's one redeploy and carries both the badges (`lib/hike/stores.js`) and the
  Discord release post. There is no second deploy at 18:30: the launch post is a post.
- **The release entry** goes into `CHANGELOG.md` in the format the bot posts today (owner, 2026-12-04: no
  format switch before launch): `## 2026-12-17`, then `### Release: MetaBlend 1.0 …`, with the colon. Its
  text is shown to the owner before the day. The new format (`### Release 1.x`, `### Fix: …`, sections as
  `####`) comes with the changelog's split between 18 December and 6 January, after the bot's version 1.6.1
  is live; the old file then moves to `docs/CHANGELOG-pre-release.md`. Until then no heading in the new
  format reaches main: the bot records a heading it does not read as seen and never posts it later.
- No SQL on production except the switch-off line under "Own Open-Meteo server", and only if that server
  fails.
- Tell Design and the other sessions the day before that main is closed on the 17th.

## The evening before

- **Rollback target:** `npx vercel ls metablend --prod --scope <team>`, the newest Ready production
  deployment. Every deploy until the 16th replaces it; write the one of the 16th into the handoff note, not
  into this public file.
- `npx vercel whoami` answers: the rollback runs through this login.
- App Store Connect: the version is "Pending Developer Release" ("Manually release this version" was set
  before submitting).
- Play Console > Publishing overview: managed publishing is on and the approved release is listed under the
  changes ready to publish. If managed publishing was off when Google approved, the app is already live.
- `/api/health`, `/api/health/meteo` and `/api/health/db` answer 200; `bot-logs` has no open alarm.

## Release order

1. **In the morning: readings.** The three health addresses 200; the queries below noted as the day's start.
2. **About 12:00: App Store.** App Store Connect > the app > the version > Release This Version. Apple
   first, because it can take some hours before the app shows in every country.
3. **Right after: Google Play.** Publishing overview > Publish changes.
4. **Then: both store pages on a phone.** Open the App Store listing and the Google Play listing on a phone
   and install from each.
5. **When both listings open: store badges.** Vercel > Settings > Environment Variables,
   Production: `NEXT_PUBLIC_STORE_BADGES=on` and `NEXT_PUBLIC_APP_STORE_URL=` the App Store listing's
   address. Then push the changelog-only commit with the release entry to main (prepared and
   reviewed before the day; once posted, its heading is never edited). Its build is the one redeploy. A
   badge must never lead to a missing page, so this waits for both listings.
   After Ready: `/api/health` 200, `/api/forecast?city=Wien` 200, the search for "Wie" offers Wien first,
   twice three minutes apart. A failed check means the rollback below, at once. The redeploy renders the
   summit pages again: about 1,000 Open-Meteo calls. Within 10 minutes the bot posts the entry to the
   updates channel with a ping. Then look at the badges on the website, on a phone and on a desktop: each
   opens its store page.
6. **18:30: the launch post.**
7. **The press release:** that evening, or on the morning of Friday 18 December.

## What to watch

| What | Where | Normal | Act when | What to do |
|---|---|---|---|---|
| Discord status watcher | `bot-logs`, pings Developer | quiet | any ping: `/api/health`, `/api/health/meteo` or `/api/health/db` failed twice in a row (asked every 5 minutes) | read the check and the reason in the post, then the row for that check |
| `/api/health` | outside monitor and the watcher | 200 | 503 | its answer names the problem. Within an hour after the badge redeploy: rollback first, then look. Otherwise no rollback: find the cause in `error_log` and `job_runs` |
| Vercel requests | Observability, or `vercel metrics vercel.request.count --group-by httpStatus` | 7,275 to 17,993 requests a day; 5xx 0 to 13 a day | more than 5 answers 5xx in one hour | Observability > Functions: which route, which error. Tied to the redeploy: rollback |
| Vercel cost | Usage (Active CPU, invocations) | the morning's hourly figures | twice the morning's hourly figure for two hours | look at which route and who asks (crawler or people); tell the owner before changing anything |
| `open_meteo_calls` | query 1 | weighted public calls 2,883 on 30 November, the first full day with the own server, highest hour 440; before it 7,662 to 10,222 a day, highest hour 1,731 | `error_log` note `open-meteo.quota`: 70 % (7,000) and 90 % (9,000) of the free tier's 10,000 a day | at 7,000: query 1 by kind; `self:` rows falling while public kinds climb means the own server is not answering (next row). At 9,000: tell the owner. Never move to another server on your own |
| Own Open-Meteo server | `/api/health/meteo` | 200 | 503 | the site asks the public service by itself, so visitors see forecasts; but the public calls go back to the old 7,700 to 10,200 a day plus launch traffic, past the free tier. The reason is in the answer (`state`) and, afterwards, in Vercel's log as a line starting `[health meteo]`. Check the server and the tunnel (`docs/home-server.md`). If it stays down over an hour, the owner runs the switch-off line of `supabase/settings.sql`, which saves the waits for an unanswered server |
| `error_log` | query 2 | 2 to 63 entries a day (notes not counted); errors of our own routes 0 every day; forecasts that lost every source 0 to 10 a day | `/api/health`'s limits per 15 minutes: outside services 45, our own routes 10, lost forecasts 3. Any own-route error | read its message. Tied to the redeploy: rollback |
| `job_runs` | query 3 | about 240 runs a day, none failed | a status other than 200, or a job overdue: warnings-refresh and push-dispatch 60 minutes, station-calibrate 150 minutes, cleanup and calibrate 26 hours | read its error. Not a reason for a rollback unless it began with the redeploy |
| Supabase | `/api/health/db`, Reports | 346.7 MB on 1 December, flat over the week (347 to 349 MB at night) | 400 MB (the address answers 503; the plan holds 500), or more than 10 MB in one day | find the table that grows; tell the owner. Nothing to delete that day |

## Rollback

- **When:** after the badge redeploy, `/api/health` not 200 or the Wien search failing: at once, before any
  diagnosis. Then tell the owner.
- **How:** `npx vercel rollback <rollback target> --scope <team> --yes`, then `/api/health` 200.
- **Target:** before the badge redeploy, the deployment written down the evening before; after it, the
  deployment just before it. Rolling back hides the badges again (they are built into the pages).
- After a rollback, pushes to main no longer go live by themselves until a deployment is promoted again
  (`npx vercel promote <url> --scope <team>`), on the owner's go.
- A rollback does not undo database rows, Vercel variables or the Discord post. The apps load their pages from metablend.app,
  so a rollback reaches them at once; the store releases themselves cannot be rolled back.

## Queries (production, read-only)

```sql
-- 1. Open-Meteo today, by kind (self rows count requests to our own server, 0 calls)
select kind, sum(requests) as requests, round(sum(calls)) as calls
from public.open_meteo_calls where day = current_date group by kind order by calls desc;

-- 2. error_log, last hour, by scope
select scope, count(*), max(created_at) as last
from public.error_log where created_at > now() - interval '1 hour' group by scope order by 2 desc;

-- 3. job_runs: the last run of each job, then today's failures
select distinct on (job) job, started_at, status_code, error from public.job_runs order by job, started_at desc;
select job, started_at, status_code, error from public.job_runs
where started_at >= current_date and status_code <> 200 order by started_at desc;
```

## Why the release post rides on the redeploy

The bot reads `CHANGELOG.md` from main every 10 minutes and posts each new release entry to the
updates channel with a ping. Getting that entry onto main is a push, and every push to main deploys
(`vercel.json` has no step that skips a changelog-only commit). Decided (owner, 2026-12-01): the badge
variables plus the changelog-only commit make the day's one redeploy. Not chosen: a post by hand (the bot
would post the entry again later), or the entry in the last deploy before the 17th (posted before the apps
are live).
