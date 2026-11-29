-- settings: values the site reads while it runs, so they can be changed without a deploy. A Vercel
-- environment variable only reaches a new deployment, and a deployment empties every stored page; a
-- switch that has to work in the minute something misbehaves cannot wait for one.
--
-- One row so far, open_meteo_self (lib/open-meteo.js, "The switch"):
--   {"on": true, "models": ["icon_seamless", "ecmwf_ifs025"], "runs": ["dwd_icon_d2", "ecmwf_ifs025"]}
-- on: our own Open-Meteo server answers first (its address is the environment variable OPEN_METEO_SELF)
--   and the public service fills what it leaves empty. Anything but true, no row, or a table that cannot be
--   read: the public service answers everything, as before.
-- models: the model ids our server holds. A request's other models are asked from the public service. An
--   empty list: every model is tried on our server first.
-- runs: the folders of our server's data whose newest run GET /api/health/meteo watches (the names the sync
--   uses, not the model ids). A folder whose newest run arrived more than twice the model's interval ago,
--   or whose run file cannot be read, makes that address answer 503. An empty list, or none: not watched.
-- The site reads the row at most once a minute per server, so a change is in effect within a minute.
--
-- The three changes, for the Supabase SQL editor:
--   switch on:   update public.settings set value = jsonb_set(value, '{on}', 'true'),  updated_at = now() where name = 'open_meteo_self';
--   switch off:  update public.settings set value = jsonb_set(value, '{on}', 'false'), updated_at = now() where name = 'open_meteo_self';
--   the models:  update public.settings set value = jsonb_set(value, '{models}', '["icon_seamless","ecmwf_ifs025"]'), updated_at = now() where name = 'open_meteo_self';
--   the runs:    update public.settings set value = jsonb_set(value, '{runs}', '["dwd_icon_d2","ecmwf_ifs025"]'), updated_at = now() where name = 'open_meteo_self';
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
