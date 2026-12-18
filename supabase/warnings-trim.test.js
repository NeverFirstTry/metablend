import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { trimFeed } from '../lib/warnings/trim.js'

// The database trims the MeteoAlarm feeds before Vercel ever sees them
// (warnings-feeds.sql); this runs that SQL in a real Postgres (PGlite) and
// checks it agrees with lib/warnings/trim.js, whose output the parser is
// tested against.
const sql = fs.readFileSync(new URL('./warnings-trim.sql', import.meta.url), 'utf8')
const fixture = name => JSON.parse(fs.readFileSync(new URL(`../lib/warnings/__fixtures__/${name}.json`, import.meta.url), 'utf8'))

const db = new PGlite()
await db.exec('create role anon; create role authenticated') // Supabase's API roles
await db.exec(sql)
const trimSql = async (feed, cutoff) => (await db.query('select public.trim_warning_feed($1::jsonb, $2::timestamptz) as t', [JSON.stringify(feed), new Date(cutoff).toISOString()])).rows[0].t

const alert = (id, extra = {}, info = {}) => ({
  alert: {
    identifier: id, msgType: 'Alert', status: 'Actual', sent: '2026-10-08T06:00:00+02:00', ...extra,
    info: [{ language: 'de-DE', expires: '2026-10-08T20:00:00+02:00', parameter: [{ valueName: 'awareness_level', value: '3; orange; Severe' }], ...info }],
  },
})
const NOW = Date.parse('2026-10-08T12:00:00+02:00')

test('trim_warning_feed — the same as trimFeed on the real German and Spanish feeds', async () => {
  for (const name of ['feed-germany', 'feed-spain']) {
    const json = fixture(name)
    const sent = Math.min(...json.warnings.map(w => Date.parse(w.alert.sent)))
    for (const cutoff of [sent, sent + 12 * 3600e3]) {
      assert.deepEqual(await trimSql(json, cutoff), trimFeed(json, cutoff), `${name} @ ${new Date(cutoff).toISOString()}`)
    }
  }
})

test('trim_warning_feed — the same as trimFeed on the odd cases: green, cancel, exercise, expired, broken times, no info, not a feed', async () => {
  const feed = { warnings: [
    alert('on'), alert('green', {}, { parameter: [{ valueName: 'awareness_level', value: '1; green; Minor' }] }),
    alert('cancel', { msgType: 'Cancel', references: 'x,on,2026' }), alert('test', { status: 'Exercise' }),
    alert('old', {}, { expires: '2026-10-07T20:00:00+02:00' }), alert('junk-time', {}, { expires: 'soon' }),
    { alert: { identifier: 'no-info', msgType: 'Alert', status: 'Actual' } }, { nothing: true },
    alert('second-info', {}, {}),
  ] }
  feed.warnings[8].alert.info.unshift({ language: 'en', expires: '2026-10-09T20:00:00+02:00', parameter: [] }) // level only in the 2nd info
  assert.deepEqual(await trimSql(feed, NOW - 3600e3), trimFeed(feed, NOW - 3600e3))
  for (const bad of [{}, { warnings: 'x' }, null]) assert.deepEqual(await trimSql(bad, NOW), trimFeed(bad, NOW))
})

test('trim_warning_feed — an absurd awareness level (11 digits) is shrunk as trimFeed does, never an error that freezes the country', async () => {
  const feed = { warnings: [alert('huge', {}, { parameter: [{ valueName: 'awareness_level', value: '99999999999; red' }] }), alert('on')] }
  assert.deepEqual(await trimSql(feed, NOW - 3600e3), trimFeed(feed, NOW - 3600e3))
})

// 18 December 2026: the Dutch feed held 16,075 entries (34 MB, five in force). The function added each entry to a
// jsonb value, which copies everything added so far, so twice the entries took four times as long: over 100 seconds
// for that one feed. The database's run was cancelled at its two-minute limit every quarter hour, and no warning was
// refreshed for three and a half hours. The time for twice the entries may at most triple here (it quadrupled).
test('trim_warning_feed — a feed as long as the Dutch one of 18 December 2026 is trimmed in seconds, the same as trimFeed', async () => {
  const long = n => ({ warnings: [
    ...Array.from({ length: n }, (_, i) => alert(`ended-${i}`, {}, { expires: '2026-10-07T20:00:00+02:00' })),
    ...[1, 2, 3, 4, 5].map(i => alert(`on-${i}`)),
  ] })
  const timed = async feed => { const t0 = performance.now(); const got = await trimSql(feed, NOW - 3600e3); return [got, performance.now() - t0] }
  const half = long(8000), whole = long(16000)
  const [, halfMs] = await timed(half)
  const [got, wholeMs] = await timed(whole)
  assert.deepEqual(got, trimFeed(whole, NOW - 3600e3))
  assert.equal(got.warnings.filter(w => w.alert.info).length, 5, 'the five in force stay whole')
  assert.ok(wholeMs < 15000, `16,000 entries took ${Math.round(wholeMs)} ms`)
  assert.ok(wholeMs < 3 * halfMs + 500, `8,000 entries ${Math.round(halfMs)} ms, 16,000 entries ${Math.round(wholeMs)} ms`)
})

test('the trim helpers are not callable through the API (anon / authenticated), and cap_time is not cached as immutable', async () => {
  for (const fn of ['public.cap_param(jsonb, text)', 'public.cap_time(text)', 'public.trim_warning_feed(jsonb, timestamptz)']) {
    for (const role of ['anon', 'authenticated']) {
      const { rows } = await db.query('select has_function_privilege($1, $2, $3) as ok', [role, fn, 'execute'])
      assert.equal(rows[0].ok, false, `${role} can run ${fn}`)
    }
  }
  // it reads the session time zone and accepts words like 'now'
  assert.equal((await db.query("select provolatile from pg_proc where oid = 'public.cap_time(text)'::regprocedure")).rows[0].provolatile, 's')
})
