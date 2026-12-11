# Launch-day load test

2,000 visitors, each with a different city, inside five minutes, against a preview deployment. It shows how the site, the database and our own Open-Meteo server hold up together. It never asks an outside weather service.

## What one visitor does

1. Opens the start page.
2. Types into the search box (one request, our database).
3. Gets the forecast and the outlook for the city (two requests at once).
4. Gets the nowcast for the place the forecast named.
5. Only with `SUMMITS=1`: every tenth visitor also opens a summit. Off by default, see below.

The cities come from `load/cities.json`: the 2,500 largest towns inside the area our own server holds. Visits arrive like a wave: a minute rising, three minutes at 500 a minute, a minute falling.

## Why no outside service is reached

One forecast that is not in the cache asks up to a dozen outside services: MET Norway always, Bright Sky, SMHI and GeoSphere by country, four providers with keys, and it can post to the alert webhook. 2,000 different cities would do that 2,000 times. Three things prevent it:

- **The guard.** With `LOAD_TEST_GUARD=on` the server refuses every request that is not for our database, our own Open-Meteo server or itself (`lib/outside-guard.js`). A refused source counts as a source that is down. The guard never works on the production deployment.
- **The public Open-Meteo service is off.** `OPEN_METEO_PUBLIC=off` sends every Open-Meteo request to our own server and nowhere else.
- **The script checks first.** It reads `/api/health/meteo` on the target and stops unless both are on and our server answers. It refuses the public site by name.

With the guard installed, the limits per visitor address of the five routes the test visits stand aside (search, forecast, outlook, nowcast, summit), because all 2,000 visitors come from one address. Every other limit stays, those in front of writes included.

## Before the run (Vercel, once)

The test needs a preview built from the branch `test/launch-load`, with these values for **Preview**, limited to that branch:

| Variable | Value |
|---|---|
| `LOAD_TEST_GUARD` | `on` |
| `OPEN_METEO_PUBLIC` | `off` |
| `OPEN_METEO_SELF`, `OPEN_METEO_SELF_ID`, `OPEN_METEO_SELF_SECRET` | our server's address, with a service token of its own for the load test, not production's (owner, 2026-12-11) |

A push to the branch builds the preview with them: main builds previews only for `main` and `merge/**`, and this branch's own `vercel.json` switches them on for `test/**`. Check: `/api/health/meteo` on the preview shows `"loadTest":{"guard":true,"publicOff":true,…}` (read so on 11 December 2026).

The preview is protected, so the script needs the bypass secret: Vercel, Settings, Deployment Protection, Protection Bypass for Automation. Pass it on the command line only. Never use `--http-debug`: it prints the secret.

## The run

k6 is installed on the owner's PC (2.4.0, `winget install --id GrafanaLabs.k6 --source winget`, 11 December 2026); a terminal that was open before finds it at `C:\Program Files\k6\k6.exe`.

Start small, in daytime, while the owner watches: 20 visitors first, more only after his OK, and stop at once if the live site's health or its time limits at our server rise (owner, 2026-12-11). k6 2.4.0 reads the script without error (`k6 inspect`); this first run is the first time it sends anything:

```
k6 run -e BASE=https://<preview> -e BYPASS=<secret> -e USERS=20 -e MINUTES=1 load/launch.js
```

Then the launch wave:

```
k6 run -e BASE=https://<preview> -e BYPASS=<secret> --summary-export=load/last-run.json load/launch.js
```

`USERS` and `MINUTES` change the size. `FORCE=1` starts even when our server reports a fault. `SUMMITS=1` adds the summits.

## While it runs

- **Stop:** Ctrl+C. The script also stops by itself when half the forecasts fail for 30 seconds.
- **Our server is shared with the live site.** The wave sends about 75 requests a second through the tunnel at its peak (an estimate: nine requests a visit), where a normal day brings fewer than one. If the server slows down, the live site falls back to the public service for its visitors. Run it at a quiet hour, with the home-server session watching the tunnel, and look at `https://metablend.app/api/health` during the run.
- **`blocked` in the results** means Vercel's own protection stopped requests from your address. Then run smaller, or allow your address in the firewall for the hour.

## After the run

- **k6's summary:** answers by part (`page`, `search`, `forecast`, `outlook`, `nowcast`, `summit`) with their times, and `outcomes` by kind: `ok`, `failed`, `limited`, `blocked`, `not-found`, `no-answer`.
- **What would have gone outside:** the script prints the hosts the guard refused and how often, for the server copy that answered at the end. `/api/health/meteo` on the preview shows the same. Several copies run during a wave, so this is a floor.
- **Requests to our own server:** the test database's `open_meteo_calls`, kinds `self:forecast`, `self:outlook`, `self:nowcast`, `self:summit`.
- **Timeouts on the server itself:** the home-server session's tunnel log for the minutes of the run.

## What the test does not show

- **Summits, unless you ask for them.** With the public service off, a summit asks our own server for ICON, which it does not hold. In the local check one summit took 23 s and made the server read from the internet. `SUMMITS=1` includes them; expect slow answers and extra traffic on the home line.
- **How slow the real sources are.** Here every outside source fails at once, so a forecast is built from our own server's models alone and comes back faster than on the live site.
- **The public Open-Meteo limit on launch day.** Nothing is asked there. The refused count says how many requests the other sources would have received.
- **Visitors from many addresses.** All come from one machine.

## The city list

`node load/make-cities.mjs` writes `load/cities.json` again from our towns table. It needs the database address and key in its environment and prints neither.
