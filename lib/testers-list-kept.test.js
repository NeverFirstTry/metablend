// The other half of lib/testers-removed.test.js: while the store badges are off, the app is not public on Google
// Play and the closed test still runs, so the nightly job leaves the tester list alone. A deploy of the removal
// before the launch then stops new sign-ups but loses no address. A file of its own because lib/hike/stores.js
// reads the setting once, when it loads.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seen, reset, jobRequest } from './test-route-fakes.js'

delete process.env.NEXT_PUBLIC_STORE_BADGES
const { GET: cleanup } = await import('../app/api/cleanup/route.js')

test('the store badges are off: the nightly job does not touch the tester list', async () => {
  reset()
  const res = await cleanup(jobRequest('/api/cleanup'))
  assert.equal(res.status, 200)
  assert.equal(seen.filter(c => c.url.includes('/rest/v1/tester_signups')).length, 0)
  assert.equal((await res.json()).testersDeleted, null)
})
