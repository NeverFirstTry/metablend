-- Hourly station calibration, fired from the database.
--
-- Vercel's sub-daily crons need a Pro plan, and GitHub Actions' "hourly"
-- schedule only ran every 6-8 hours in practice, so pg_cron calls the endpoint
-- through pg_net instead. Applied live as migration hourly_station_calibrate_cron.
--
-- Before running: add a Vault secret named calibrate_secret with the same value
-- as CALIBRATE_SECRET in the Vercel env (Project Settings -> Vault). The job
-- reads it at run time, so the key never appears in cron.job.
--
-- Idempotent: cron.schedule upserts by job name.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'station-calibrate-hourly',
  '17 * * * *',
  $job$
  select net.http_get(
    url := 'https://metablend.app/api/station-calibrate',
    headers := jsonb_build_object(
      'x-calibrate-key',
      (select decrypted_secret from vault.decrypted_secrets where name = 'calibrate_secret')
    ),
    -- generous: an early disconnect could cancel the function mid-scoring
    timeout_milliseconds := 300000
  );
  $job$
);

-- pg_cron never prunes its own run log; keep a week of it.
select cron.schedule(
  'cron-history-prune',
  '43 3 * * *',
  $job$ delete from cron.job_run_details where end_time < now() - interval '7 days' $job$
);

-- Checking on it:
--   select start_time, status, return_message from cron.job_run_details
--   order by start_time desc limit 10;
--   select created, status_code, left(content, 200) from net._http_response
--   order by created desc limit 10;

-- Push notifications: weather alerts, briefings and hike alerts, hourly at :05.
-- Same Vault secret as the station calibration.
select cron.schedule(
  'push-dispatch-hourly',
  '5 * * * *',
  $job$
  select net.http_get(
    url := 'https://metablend.app/api/push/dispatch',
    headers := jsonb_build_object(
      'x-calibrate-key',
      (select decrypted_secret from vault.decrypted_secrets where name = 'calibrate_secret')
    ),
    timeout_milliseconds := 300000
  );
  $job$
);

-- The quarter-hourly run (the hourly job above covers everything else): official
-- warnings every time, and the "Rain soon" alert from the 15-minute nowcast on
-- the runs at :02 and :32. Rain every 30 minutes is decided in the code
-- (lib/push/dispatch.js, rainTurn), not here: this schedule also carries the
-- warnings, which stay at a quarter hour.
select cron.schedule(
  'push-dispatch-nowcast',
  '2,17,32,47 * * * *',
  $job$
  select net.http_get(
    url := 'https://metablend.app/api/push/dispatch?only=rain',
    headers := jsonb_build_object(
      'x-calibrate-key',
      (select decrypted_secret from vault.decrypted_secrets where name = 'calibrate_secret')
    ),
    timeout_milliseconds := 120000
  );
  $job$
);

-- Official warnings: every MeteoAlarm country feed, every quarter hour, just
-- before the quarter-hourly push run (:02/:17/…) reads them. The database
-- downloads and trims them (warnings-feeds.sql) and calls Vercel only when a
-- feed changed or one couldn't be downloaded lately (Vercel downloads that
-- one itself and logs it) — the 19 MB download no longer runs on Vercel.
-- Needs warnings-trim.sql and warnings-feeds.sql first.
do $$ begin
  if to_regclass('public.warning_feeds_behind') is null then
    raise exception 'Run supabase/warnings-trim.sql and supabase/warnings-feeds.sql before the warnings-refresh job';
  end if;
end $$;
select cron.schedule(
  'warnings-refresh',
  '0,15,30,45 * * * *',
  $job$
  do $refresh$ begin
    perform public.refresh_warning_feeds();
  exception when others then -- Vercel is still called below: every feed is behind then
    raise warning 'refresh_warning_feeds: %', sqlerrm;
  end $refresh$;
  select net.http_get(
    url := 'https://metablend.app/api/warnings/refresh',
    headers := jsonb_build_object(
      'x-calibrate-key',
      (select decrypted_secret from vault.decrypted_secrets where name = 'calibrate_secret')
    ),
    timeout_milliseconds := 120000
  ) where exists (select 1 from public.warning_feeds_pending)
       or exists (select 1 from public.warning_feeds_behind);
  $job$
);

-- The same call to the site three minutes after each quarter hour, in a command of its own (owner, 2026-12-18).
-- The job above is one command: when its first statement is cancelled at the two-minute statement limit, the
-- call under it is never made ("exception when others" does not catch a cancel). On 18 December 2026 that
-- happened from 10:30 to 13:43 UTC: the Dutch feed had grown to 16,075 entries, its trim alone took over 100
-- seconds (warnings-trim.sql), and no warning was refreshed. Three minutes on, the run above has ended or was
-- cancelled; when it went well and called the site itself, nothing is waiting or late and this asks for nothing.
select cron.schedule(
  'warnings-refresh-site',
  '3,18,33,48 * * * *',
  $job$
  select net.http_get(
    url := 'https://metablend.app/api/warnings/refresh',
    headers := jsonb_build_object('x-calibrate-key',
      (select decrypted_secret from vault.decrypted_secrets where name = 'calibrate_secret')),
    timeout_milliseconds := 120000
  ) where exists (select 1 from public.warning_feeds_pending)
       or exists (select 1 from public.warning_feeds_behind);
  $job$
);

-- WeatherAPI's terms cap how long its current conditions may be kept at 60 minutes (lib/retention.js). Its
-- forecast rows go once they are 50 minutes old, checked every 5 minutes: none is older than 55 minutes, and
-- with one check missed none is older than an hour. Plain SQL, no request to the site. The hourly station
-- calibration scores the rows it finds (the last 50 to 55 minutes of them) and purges as before; the daily
-- cleanup stays as the third line.
select cron.schedule(
  'short-lived-forecasts-purge',
  '*/5 * * * *',
  $job$ delete from public.forecasts where api_id in ('weatherapi') and created_at < now() - interval '50 minutes' $job$
);
