-- settings: values the site reads while it runs, so they can be changed without a deploy. A Vercel
-- environment variable only reaches a new deployment, and a deployment empties every stored page; a
-- switch that has to work in the minute something misbehaves cannot wait for one.
--
-- One row so far, open_meteo_self (lib/open-meteo.js, "The switch"):
--   {"on": true, "models": ["icon_seamless", "ecmwf_ifs025"], "box": [34, -25, 72, 45], "status": true}
-- on: our own Open-Meteo server answers first (its address is the environment variable OPEN_METEO_SELF)
--   and the public service fills what it leaves empty. Anything but true, or no row: the public service
--   answers everything, as before. A table that cannot be read: the row as last read stays in use for ten
--   minutes, then the same (lib/open-meteo.js, SETTING_KEEP_MS).
-- models: the model ids our server holds. A request's other models are asked from the public service. An
--   empty list: every model is tried on our server first.
-- box: the box our server's sync covers, as the sync's own --bounding-box gives it: lat1, lon1, lat2, lon2.
--   A request with a place outside it goes straight to the public service; our server is not asked. No box:
--   every place is tried on our server first.
-- status: true makes GET /api/health/meteo read the server's status file (/sync-status.json: when each data
--   folder's newest run arrived) and answer 503 when a run of one of the models in "models" is older than twice
--   its interval (at least 3 hours), or the file cannot be read or is older than 30 minutes. Folders of other models are not looked
--   at. Anything else: the file is not read.
-- The site reads the row at most once a minute per server, so a change is in effect within a minute.
--
-- The changes, for the Supabase SQL editor:
--   switch on:        update public.settings set value = jsonb_set(value, '{on}', 'true'),  updated_at = now() where name = 'open_meteo_self';
--   switch off:       update public.settings set value = jsonb_set(value, '{on}', 'false'), updated_at = now() where name = 'open_meteo_self';
--   the models:       update public.settings set value = jsonb_set(value, '{models}', '["icon_seamless","ecmwf_ifs025"]'), updated_at = now() where name = 'open_meteo_self';
--   the box:          update public.settings set value = jsonb_set(value, '{box}', '[34,-25,72,45]'), updated_at = now() where name = 'open_meteo_self';
--   the status file:  update public.settings set value = jsonb_set(value, '{status}', 'true'), updated_at = now() where name = 'open_meteo_self';
--
-- Row level security on, no policies, no grants for the public API roles: only the site's own key reads it.
-- Run on dev, then on production (safe to run again: a row that is there is never changed by this file).
begin;

create table if not exists public.settings (
  name text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.settings (name, value) values ('open_meteo_self', '{"on": false, "models": []}')
on conflict (name) do nothing;

alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
grant select, insert, update, delete on public.settings to service_role;

commit;

notify pgrst, 'reload schema';
