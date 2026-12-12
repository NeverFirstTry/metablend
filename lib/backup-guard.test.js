// The nightly backup exports only the learned tables, and a guard blocks any other table (owner, 2026-12-12).
// /api/backup exports api_weights, city_bias, api_stats and outlook_weights. The workflow runs
// scripts/backup-guard.mjs on the file before the step that stores it: a table that is not on the guard's list ends
// the run and deletes the file. The route is called for real, the database is faked.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { seen, reset, answerWith, json, jobRequest } from './test-route-fakes.js'

const { GET } = await import('../app/api/backup/route.js')
const { problems, ALLOWED } = await import('../scripts/backup-guard.mjs')

const LEARNED = ['api_stats', 'api_weights', 'city_bias', 'outlook_weights']
// every table of the database answers with one row
const database = () => answerWith(call => (call.method === 'GET' && call.url.includes('/rest/v1/') ? json([{ id: 1, value: 0.5 }]) : undefined))
const tablesRead = () => [...new Set(seen.filter(c => c.url.includes('/rest/v1/')).map(c => c.url.match(/\/rest\/v1\/(\w+)/)[1]))].sort()

test('the export holds exactly the learned tables, and no other table is read', async () => {
  reset(); database()
  const res = await GET(jobRequest('/api/backup'))
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.deepEqual(Object.keys(body.tables).sort(), LEARNED)
  for (const name of LEARNED) assert.deepEqual(body.tables[name], [{ id: 1, value: 0.5 }], name)
  assert.deepEqual(tablesRead(), LEARNED)
})

test('without the job key the export answers 401 and reads nothing', async () => {
  reset(); database()
  const res = await GET(new Request('https://metablend.app/api/backup'))
  assert.equal(res.status, 401)
  assert.deepEqual(tablesRead(), [])
})

test('the guard passes what the export holds, and its list is the export\'s list', async () => {
  reset(); database()
  const body = await (await GET(jobRequest('/api/backup'))).json()
  assert.deepEqual(problems(body), [])
  assert.deepEqual([...ALLOWED].sort(), LEARNED)
})

test('the guard refuses any table that is not on its list, empty or not', () => {
  const ok = Object.fromEntries(LEARNED.map(n => [n, [{ id: 1 }]]))
  assert.match(problems({ tables: { ...ok, other_table: [{ id: 1 }] } }).join(' '), /other_table/)
  assert.match(problems({ tables: { ...ok, other_table: [] } }).join(' '), /other_table/)
  assert.equal(problems({ tables: { ...ok, one_more: [], and_another: [] } }).length, 2)
})

test('the guard refuses a file it cannot read as an export', () => {
  for (const bad of [null, {}, { tables: null }, { tables: [] }, { tables: 'x' }]) assert.equal(problems(bad).length, 1, JSON.stringify(bad))
})

test('the workflow runs the repository\'s guard before the step that stores the file, and stores nothing when the guard fails', () => {
  // source-match-ok: a workflow file runs only at GitHub; the order of its steps is what can be read here
  const yml = fs.readFileSync(new URL('../.github/workflows/backup.yml', import.meta.url), 'utf8')
  const guard = yml.indexOf('node scripts/backup-guard.mjs metablend-backup.json'), upload = yml.indexOf('actions/upload-artifact')
  assert.ok(guard > 0 && upload > guard, 'the guard runs, and before the upload')
  assert.ok(yml.indexOf('actions/checkout') > 0 && yml.indexOf('actions/checkout') < guard, 'the guard comes from the repository')
  assert.doesNotMatch(yml, /continue-on-error|if:\s*always\(\)|if:\s*failure\(\)/, 'no step runs after a failed guard')
})
