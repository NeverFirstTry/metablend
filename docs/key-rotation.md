# Key rotation

Every secret MetaBlend uses: where it is used, where it is stored, the order to replace it and how to check
that the new one works. Names and places only. A value never goes into this repository, a chat, a commit,
a ticket or a screenshot: it goes from the provider's page straight into its place (the Vercel form, the
file, a blind prompt).

State: 1 December 2026, read from the code, `vercel env ls` (names only) and the names in the two local
env files. Rotate at once after a leak; otherwise once a year and when someone with access leaves.

## Rules for every rotation

- **Vercel values take effect only with the next deployment.** A redeploy empties the caches (the summit
  pages render again, about 1,000 Open-Meteo calls) and makes a new rollback target. Collect every Vercel
  change for one redeploy, then run the post-deploy checks: `/api/health` 200, `/api/forecast?city=Wien`
  200, the search for "Wie" offers Wien first, twice three minutes apart. A failed check means an instant
  rollback first.
- **Two at once where the provider allows it:** add the new value, switch, check, then delete the old one.
- **Breaks at once** (marked below): the provider keeps one value, so resetting it stops the old one. That
  source is missing from the blend until the redeploy is live. Do these last, right before the redeploy.
- Not during a store capture, not on launch day, not while another deploy chain runs.
- The admin env file `.env.production-admin` and the main folder's `.env.local` (dev) get their new values
  the same day. Never copy either file into a worktree.

## Overview

| Secret | Used by | Stored in | Two at once |
|---|---|---|---|
| Supabase service key (production) | every server route through `lib/supabase.js`; admin scripts | Vercel Production and Preview `SUPABASE_SERVICE_ROLE_KEY`; `.env.production-admin` | yes, as a new secret key |
| Supabase public key (production) | `lib/supabase.js`, only when the service key is missing | Vercel Production and Preview `NEXT_PUBLIC_SUPABASE_ANON_KEY`; `.env.production-admin` | yes |
| Database password (production) | nothing in this repository | your password manager | no, but nothing here breaks |
| WeatherAPI | `lib/weather.js` (current conditions in the blend, the hourly station calibration) | Vercel Production `WEATHERAPI_KEY`; `.env.local` | breaks at once |
| OpenWeatherMap | `lib/weather.js` | Vercel Production `OPENWEATHERMAP_API_KEY`; `.env.local` | yes |
| Visual Crossing | `lib/weather.js`, `app/api/calibrate` (daily 06:00 UTC), `app/api/cleanup` (daily 05:00 UTC) | Vercel Production `VISUAL_CROSSING_KEY`; `.env.local` | breaks at once |
| APNs key (iPhone push) | `lib/push/send.js` | Vercel Production `APNS_KEY`, `APNS_KEY_ID` (`APNS_TEAM_ID` is not secret and stays); the `.p8` file where you keep it | yes |
| FCM service account (Android push) | `lib/push/send.js` | Vercel Production `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PROJECT_ID` | yes |
| App Store Connect API key | `fastlane/Fastfile` (iOS lanes) | the Mac: `.p8` file outside the repository, `APP_STORE_CONNECT_API_KEY_KEY_FILEPATH`, `_KEY_ID`, `_ISSUER_ID` | yes |
| Play service account | `fastlane/Fastfile` (Android lane) | the machine that uploads: JSON file outside the repository, path in `SUPPLY_JSON_KEY` | yes |
| Cloudflare tunnel token | the `cloudflared` container on the home server | home server `~/open-meteo/tunnel.env` (`TUNNEL_TOKEN`) | the running tunnel keeps its connections until restarted |
| Cloudflare service token `metablend-vercel` | `lib/open-meteo.js`, sent only to our own Open-Meteo server | Vercel Production `OPEN_METEO_SELF_ID`, `OPEN_METEO_SELF_SECRET`; main folder `.env.local`; your password manager | yes, with a grace period |
| Discord bot token | `bot.py` of the MetaBlend bot (not in this repository) | NAS, the bot's folder, `.env` (`DISCORD_TOKEN`, mode 600) | breaks at once |
| Vercel tokens | the Vercel CLI (deploys, rollback, `env ls`, metrics); the Vercel connector of the Claude sessions | CLI login in your user profile on each machine; the connector's sign-in in Claude's settings | yes |

## Supabase service key (production)

Production's service key is still a legacy JWT key; the public key is already a new `sb_publishable_` key.
A legacy service key cannot be renewed alone: renewing the JWT secret replaces every legacy key at once.
The way that touches only this key is to move to a new `sb_secret_` key.

1. **Dev first.** `lib/supabase.js` sends the key in both the `apikey` and the `Authorization` header. Make a
   secret key in the dev project (Project Settings > API Keys > Secret keys), put it into the main folder's
   `.env.local`, start the local server and open a forecast and `/api/health`. Only if both answer, go on.
2. Production project: Project Settings > API Keys > Secret keys > new key.
3. Vercel Production `SUPABASE_SERVICE_ROLE_KEY` and `.env.production-admin`. Vercel Preview holds the same
   name: its `NEXT_PUBLIC_SUPABASE_URL` (a Config value, readable in Vercel) shows which project Preview
   uses; if it is production, Preview gets the new key too.
4. Redeploy, post-deploy checks.
5. When the checks pass: API Keys > Legacy API keys > disable. That also ends the legacy public key, which
   nothing here uses.

**Check:** `/api/health` 200 (it reads `error_log` and `job_runs` with this key; a wrong key answers 503
"the database did not answer"), a Wien forecast 200, and the next hourly row in `job_runs` (written with
this key).

The dev project's own key also sits in GitHub as `DEV_SUPABASE_SERVICE_ROLE_KEY` (`places-refresh.yml`, with
`DEV_SUPABASE_URL`); renew it there when the dev key changes.

## Supabase public key (production)

Nothing reads it while the service key is set; it is public by design (it would be in the pages if a page
used it). Make a new publishable key, put it into Vercel Production and Preview and `.env.production-admin`,
redeploy, delete the old one. **Check:** as above.

## Database password (production)

No code, script or workflow here connects to the database directly (no Postgres client in `package.json`,
no database URL in any env file); everything goes through the API keys. Supabase > Project Settings >
Database > Reset database password, then update any tool you connect with directly (psql, the Supabase CLI
link). **Check:** a direct connection with the new password; `/api/health` stays 200 (it does not use it).

## WeatherAPI (breaks at once)

1. Right before the redeploy: weatherapi.com > your account > the API key, renew it. As far as I know a
   free account has one key; check their page.
2. Vercel Production `WEATHERAPI_KEY` and the main folder's `.env.local`.
3. Redeploy.

**Check:** `/api/forecast?city=Wien` lists WeatherAPI among its sources, and the next hourly
station-calibration row in `job_runs` has status 200. The data processing agreement in their dashboard is
tied to the account, not the key.

## OpenWeatherMap

1. openweathermap.org > API keys > Generate. A new key can take a while to answer; ask it once by hand
   before switching.
2. Vercel Production `OPENWEATHERMAP_API_KEY`, `.env.local`. Redeploy.
3. After the check: delete the old key on the same page.

**Check:** `/api/forecast?city=Wien` lists OpenWeatherMap among its sources.

## Visual Crossing (breaks at once)

1. Right before the redeploy, and not between 05:00 and 06:30 UTC (the cleanup and calibration runs): their
   account page, renew the key. As far as I know there is one key per account; check their page.
2. Vercel Production `VISUAL_CROSSING_KEY`, `.env.local`. Redeploy.

**Check:** the Sources panel shows Visual Crossing's temperature again, and the next `calibrate` row in
`job_runs` (06:00 UTC) has status 200.

## APNs key (iPhone push)

1. Apple Developer > Certificates, Identifiers & Profiles > Keys > new key with Apple Push Notifications
   service, environment Sandbox & Production. Download the `.p8` (only once possible) to where you keep it.
2. Vercel Production `APNS_KEY` (the file's contents) and `APNS_KEY_ID`. Redeploy.
3. After the check: revoke the old key on the same page.

**Check:** on an iPhone with the store or TestFlight build: More > Send a test notification arrives.

## FCM service account (Android push)

1. Firebase console > Project settings > Service accounts > Generate new private key.
2. Vercel Production `FIREBASE_PRIVATE_KEY` (exactly as in the file); `FIREBASE_CLIENT_EMAIL` and
   `FIREBASE_PROJECT_ID` stay unless the account changes. Redeploy.
3. After the check: Google Cloud console > IAM > Service accounts > the Firebase admin account > Keys,
   delete the old key.

`google-services.json` in the Android app is the app's own Firebase config, not this key; it stays.
**Check:** on an Android phone: More > Send a test notification arrives; the next `push-dispatch` rows in
`job_runs` have status 200.

## App Store Connect API key

1. App Store Connect > Users and Access > Integrations > App Store Connect API > new key, role App Manager.
   Download the `.p8` once, to a place outside the repository (the lane refuses a key inside it).
2. On the Mac: point `APP_STORE_CONNECT_API_KEY_KEY_FILEPATH` at the new file and set the new
   `APP_STORE_CONNECT_API_KEY_KEY_ID`; the issuer ID stays.
3. After the check: revoke the old key on the same page, delete its file.

**Check:** `fastlane ios upload_en_metadata` (uploads the en-US text that is already there; a wrong key
stops with an authentication error).

## Play service account

1. Google Cloud console > IAM > Service accounts > the upload account > Keys > Add key > JSON.
   `store/play-upload.md` has the details. Move the file outside the repository.
2. Point `SUPPLY_JSON_KEY` at it.
3. After the check: delete the old key on the same page, and its file.

**Check:** `fastlane android upload_store validate:true` (only checks with Google, changes nothing).

## Cloudflare tunnel token

1. Cloudflare dashboard > Networking > Tunnels > `home` > Rotate token (an older Cloudflare page calls it
   Refresh token, on the tunnel's Overview tab). From then on the old token opens no new connections; the
   running tunnel keeps its connections until it restarts.
2. On the server, the blind prompt of `docs/home-server.md` step 9c writes the new `tunnel.env`.
3. `docker rm -f cloudflared`, then the `docker run` of step 9c again (the env file is read when the
   container is made, not on a restart).

**Check:** `docker logs --tail 8 cloudflared` shows registered connections, the dashboard shows the tunnel
healthy, step 9d answers 401 without and 200 with the service token, `/api/health/meteo` 200. Nothing on
Vercel changes.

## Cloudflare service token `metablend-vercel`

It ends one year after it was made (late November 2027); `docs/home-server.md` step 9 says to keep the
date in your calendar.

1. Zero Trust > Access controls > Service credentials > Service Tokens > `metablend-vercel` > Rotate secret.
   The old secret keeps working for the grace period you choose; the Client ID stays.
2. Vercel Production `OPEN_METEO_SELF_SECRET` (Sensitive), the main folder's `.env.local`, your password
   manager. Redeploy within the grace period.

**Check:** step 9d with the new secret answers 200; `/api/health/meteo` 200; after the redeploy the
`self:` rows in `open_meteo_calls` grow again.

## Discord bot token (breaks at once)

1. Discord developer portal > the bot's application > Bot > Reset Token.
2. On the NAS, in the bot's folder: the blind prompt from the bot's README (section 3) writes the new
   `.env`, mode 600.
3. Container Manager > Project > Action > Build.

The bot's README says the token also shows in the container's settings for DSM admins; don't screenshot
them. **Check:** `bot-logs` shows the start; `/status` answers. Between steps 1 and 3 the bot and its status
watcher are off.

## Vercel tokens

vercel.com > Account Settings > Tokens lists every token with its scope and last use. No token sits in
GitHub or in the repository; Vercel's own OIDC tokens renew themselves.

1. On each machine: `npx vercel logout`, then `npx vercel login` (a new token).
2. Delete the old token in the list. A token you don't recognise: delete it and say so.
3. The Claude sessions' Vercel connector: disconnect and sign in again in Claude's connector settings.

**Check:** `npx vercel whoami` and `npx vercel ls --scope never-s-projects1`. Do this not on a day that may
need a rollback: the rollback runs through this login.

## All at once, in one sitting

1. Any day, each on its own: database password, App Store Connect key, Play key, tunnel token, Discord
   token, Vercel logins.
2. Supabase dev test (step 1 of the service key).
3. New values beside the old ones: Supabase secret key, OpenWeatherMap key (wait until it answers), APNs
   key, Firebase key, `metablend-vercel` secret (grace period).
4. All of them into Vercel Production (and Preview where noted). Then WeatherAPI and Visual Crossing:
   renew, paste.
5. One redeploy, post-deploy checks.
6. The checks above, one by one.
7. Retire the old values: Supabase legacy keys, the old OpenWeatherMap, APNs and Firebase keys.
8. `.env.production-admin` and the main folder's `.env.local` hold the new values.

## Also secret, not in the list above

| Secret | Where |
|---|---|
| `CALIBRATE_SECRET` | five places, rotated within one hour: `docs/launch-checklist.md`, "Rotating the admin secret" |
| `CRON_SECRET` | Vercel Production (Vercel sends it to its crons; renew in the Vercel UI), `.env.production-admin`, `.env.local` |
| `RAPIDAPI_KEY` (Meteostat, nightly validation in `app/api/cleanup`) | Vercel Production, `.env.local`; RapidAPI allows a second key per app |
| Android upload key | `mobile/android/keystore.properties` and the keystore file, never in git. Play App Signing holds the app's signing key; a lost or leaked upload key is replaced through Play Console |
| `WEATHERSTACK_KEY`, `WUNDERGROUND_KEY` | read by no code (retired sources). Their lines left the main folder's `.env.local` on 2026-12-01; the owner revokes both keys at the providers |
| `PIRATE_WEATHER_KEY` | read by `lib/weather.js`, set nowhere: that source is off |
