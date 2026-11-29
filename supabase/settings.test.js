// supabase/settings.sql in a real Postgres (PGlite): the switch for our own Open-Meteo server is there and
// off after the first run, a second run of the file never switches it back, and the changes the file gives
// the owner do what they say. Owner, 2026-11-29: "off by default until I say the server is ready".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const sql = fs.readFileSync(new URL('./settings.sql', import.meta.url), 'utf8')
const db = new PGlite()
await db.exec('create role anon; create role authenticated; create role service_role;')
const value = async () => (await db.query("select value from public.settings where name = 'open_meteo_self'")).rows[0]?.value
// the changes as the file's header gives them
const change = what => sql.split(/\r?\n/).find(l => l.startsWith(`--   ${what}:`)).split(':').slice(1).join(':').trim()

test('a first run: the row is there and switched off, with no models', async () => {
  await db.exec(sql)
  assert.deepEqual(await value(), { on: false, models: [] })
})

test('the changes from the file\'s header: on, the models, off', async () => {
  await db.exec(change('switch on'))
  assert.deepEqual(await value(), { on: true, models: [] })
  await db.exec(change('the models'))
  assert.deepEqual(await value(), { on: true, models: ['icon_seamless', 'ecmwf_ifs025'] })
})

test('the file run again: a row that is there is not changed (a rerun must not switch the server off, or on)', async () => {
  await db.exec(sql)
  assert.deepEqual(await value(), { on: true, models: ['icon_seamless', 'ecmwf_ifs025'] })
  await db.exec(change('switch off'))
  await db.exec(sql)
  assert.deepEqual(await value(), { on: false, models: ['icon_seamless', 'ecmwf_ifs025'] })
})

test('only the site\'s own key reads it: row level security on, nothing for the public API roles', async () => {
  const { rows } = await db.query("select relrowsecurity from pg_class where oid = 'public.settings'::regclass")
  assert.equal(rows[0].relrowsecurity, true)
  const grants = (await db.query("select grantee, privilege_type from information_schema.role_table_grants where table_name = 'settings' and grantee in ('anon', 'authenticated', 'service_role') order by 1, 2")).rows
  assert.deepEqual([...new Set(grants.map(g => g.grantee))], ['service_role'])
  assert.equal((await db.query("select count(*)::int as n from pg_policies where tablename = 'settings'")).rows[0].n, 0)
})

test('the box and the status file are two more changes, also on a row made before the file knew them', async () => {
  const before = await value()
  assert.deepEqual(Object.keys(before).sort(), ['models', 'on'])
  await db.exec(change('the box'))
  assert.deepEqual(await value(), { ...before, box: [34, -25, 72, 45] }, 'lat1, lon1, lat2, lon2, as the sync has them')
  await db.exec(change('the status file'))
  assert.deepEqual(await value(), { ...before, box: [34, -25, 72, 45], status: true })
})
