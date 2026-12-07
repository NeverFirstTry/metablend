import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRateLimiter, forgetExpired, sweepAll } from './ratelimit.js'

test('createRateLimiter — allows max hits per window per key, then limits', () => {
  const rl = createRateLimiter({ max: 2, windowMs: 1000 })
  assert.equal(rl.limited('a', 0), false)
  assert.equal(rl.limited('a', 10), false)
  assert.equal(rl.limited('a', 20), true)
  assert.equal(rl.limited('b', 20), false)
  assert.equal(rl.limited('a', 1001), false) // window over → fresh count
})

// the privacy notice: an address is counted for at most its window and not stored
test('a key is forgotten once its window is over, by the one sweep every list shares, not only when a list grows large', () => {
  const minute = createRateLimiter({ max: 2, windowMs: 60_000 }), other = new Map([['x', 5000]])
  forgetExpired(now => { for (const [k, until] of other) if (now >= until) other.delete(k) })
  minute.limited('203.0.113.7', 0)
  minute.limited('203.0.113.8', 30_000)
  assert.equal(minute.size, 2)
  sweepAll(60_001)
  assert.equal(minute.size, 1, 'the first address is gone a minute after its first request')
  assert.equal(other.size, 0, 'and so is what another list had kept until then')
  assert.equal(minute.limited('203.0.113.8', 60_002), false, 'a count that is still running is untouched')
  sweepAll(200_000)
  assert.equal(minute.size, 0)
})

// A load test sends 2,000 visitors from one address (load/launch.js). Only the limits those visitors meet stand
// aside (the read routes that say loadTest: true), and only on a server where the guard that keeps every outside
// service away is really installed (lib/outside-guard.js), not merely asked for. Every other limit stays, the
// ones in front of writes included. Never on the production deployment.
test('a read route\'s limit stands aside only where the load test guard is installed; every other limit stays', async () => {
  const { installOutsideGuard } = await import('./outside-guard.js')
  const realFetch = globalThis.fetch
  const three = l => [1, 2, 3].map(() => l.limited('203.0.113.7', 0))
  const read = () => createRateLimiter({ max: 2, windowMs: 1000, loadTest: true }), write = () => createRateLimiter({ max: 2, windowMs: 1000 })
  try {
    // asked for in the settings but not installed: nothing changes
    process.env.LOAD_TEST_GUARD = 'on'
    assert.deepEqual(three(read()), [false, false, true])
    // production: the guard refuses to install, so nothing changes there either
    assert.equal(installOutsideGuard({ LOAD_TEST_GUARD: 'on', VERCEL_ENV: 'production' }), false)
    assert.deepEqual(three(read()), [false, false, true])
    // installed: the read route's visitors pass, a limit in front of a write still holds
    assert.equal(installOutsideGuard({ LOAD_TEST_GUARD: 'on', VERCEL_ENV: 'preview' }), true)
    const open = read()
    for (let i = 0; i < 10; i++) assert.equal(open.limited('203.0.113.7', 0), false)
    assert.deepEqual(three(write()), [false, false, true])
  } finally {
    delete process.env.LOAD_TEST_GUARD
    globalThis.fetch = realFetch
    delete globalThis.__outsideGuard
  }
  assert.deepEqual(three(read()), [false, false, true], 'and with the guard gone the limit is back')
})
