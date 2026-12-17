// The Android tester sign-up ends with the launch (owner, 2026-12-07: "branch that removes the sign-up form and
// deletes the list on deploy"). The privacy notice promised the deletion: "Die Liste wird gelöscht, wenn der
// geschlossene Test endet (spätestens, sobald die App öffentlich bei Google Play ist)". So the form, its two routes
// and its helpers are gone, and the nightly job empties the list once Google Play shows the app. The route is
// called for real with every outside call faked.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { LANGUAGES } from './i18n.js'
import { seen, reset, answerWith, json, jobRequest } from './test-route-fakes.js'

// the store badges are on: the app is public on Google Play (lib/hike/stores.js reads this once, when it loads)
process.env.NEXT_PUBLIC_STORE_BADGES = 'on'
const { GET: cleanup } = await import('../app/api/cleanup/route.js')

const at = p => new URL(`../${p}`, import.meta.url)
const list = call => call.url.includes('/rest/v1/tester_signups')
const testers = answer => call => (list(call) ? answer : undefined)
const notes = () => seen.filter(c => c.method === 'POST' && c.url.includes('/rest/v1/error_log') && /cleanup\.testers/.test(c.body ?? ''))

test('the sign-up is gone: no form, no route, no helper, no admin script, no table file', () => {
  for (const p of ['app/api/testers', 'app/testers/TesterSignup.jsx', 'lib/testers-signup.js', 'lib/testers-store.js', 'scripts/testers.mjs', 'supabase/tester-signups.sql']) {
    assert.equal(fs.existsSync(at(p)), false, p)
  }
})

test('no language keeps a text of the form', () => {
  for (const { code } of LANGUAGES) {
    // source-match-ok: the language file itself is the subject, a key that must not come back
    const src = fs.readFileSync(at(`lib/i18n/${code}.js`), 'utf8')
    assert.doesNotMatch(src, /^\s*testers(Signup\w*|Email\w*|PhoneLabel|CountryLabel|Consent|OrGroup):/m, code)
  }
})

test('the app is public on Google Play: the nightly job empties the tester list and says how many rows went', async () => {
  reset(); answerWith(testers(json([{ status: 'added' }, { status: 'new' }, { status: 'opted_in' }])))
  const res = await cleanup(jobRequest('/api/cleanup'))
  assert.equal(res.status, 200)
  const calls = seen.filter(list)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].method, 'DELETE')
  // every row, and no address comes back to the job: it asks for the status column only
  assert.match(calls[0].url, /email=not\.is\.null/)
  assert.match(calls[0].url, /select=status(&|$)/)
  assert.equal((await res.json()).testersDeleted, 3)
  assert.equal(notes().length, 0)
})

test('the list is empty already: nothing went, no note', async () => {
  reset(); answerWith(testers(json([])))
  const res = await cleanup(jobRequest('/api/cleanup'))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).testersDeleted, 0)
  assert.equal(notes().length, 0)
})

test('the table is dropped (supabase/drop-tester-signups.sql): the job runs as before, without a count', async () => {
  reset(); answerWith(testers(json({ code: 'PGRST205', message: "Could not find the table 'public.tester_signups' in the schema cache" }, 404)))
  const res = await cleanup(jobRequest('/api/cleanup'))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).testersDeleted, null)
  assert.equal(notes().length, 0)
})

test('the delete fails for another reason: the job still answers and leaves a note', async () => {
  reset(); answerWith(testers(json({ code: '57014', message: 'canceling statement due to statement timeout' }, 500)))
  const res = await cleanup(jobRequest('/api/cleanup'))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).testersDeleted, null)
  assert.equal(notes().length, 1)
})
