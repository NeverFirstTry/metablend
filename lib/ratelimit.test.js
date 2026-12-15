import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRateLimiter, createBudget, forgetExpired, sweepAll } from './ratelimit.js'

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

// ── a budget: what an address may spend in a window, an amount at a time ──────────────────────
// A limiter counts requests; a route's heights are looked up point by point, and one request may ask for 500
// (lib/route/weather-heights.js). Counted like every limit per address: in memory, for its window, then forgotten.
test('createBudget: a key may spend max in its window; what does not fit is refused and not counted', () => {
  const b = createBudget({ max: 1000, windowMs: 86_400_000 })
  assert.equal(b.spend('a', 500, 0), true)
  assert.equal(b.spend('a', 400, 10), true)
  assert.equal(b.spend('a', 200, 20), false, '1,100 would be over')
  assert.equal(b.spend('a', 100, 30), true, 'the refused 200 were not counted: 100 still fit')
  assert.equal(b.spend('a', 1, 40), false)
  assert.equal(b.spend('b', 1000, 40), true, 'another key has its own')
  assert.equal(b.spend('a', 1000, 86_400_001), true, 'a day after its first spend the window starts again')
})

test('createBudget: a key is forgotten once its window is over, by the sweep every list shares', () => {
  const b = createBudget({ max: 10, windowMs: 60_000 })
  b.spend('203.0.113.7', 5, 0)
  b.spend('203.0.113.8', 5, 30_000)
  assert.equal(b.size, 2)
  sweepAll(60_001)
  assert.equal(b.size, 1)
  sweepAll(200_000)
  assert.equal(b.size, 0)
})

test('createBudget: refund gives back what was spent for nothing, never below zero, and makes no entry of its own', () => {
  const b = createBudget({ max: 300, windowMs: 86_400_000 })
  b.refund('nobody', 100)
  assert.equal(b.size, 0)
  assert.equal(b.spend('a', 250, 0), true)
  assert.equal(b.spend('a', 100, 10), false)
  b.refund('a', 100)
  assert.equal(b.spend('a', 150, 20), true, '150 are spent, 150 more fit')
  b.refund('a', 1000)
  assert.equal(b.spend('a', 300, 30), true)
})
