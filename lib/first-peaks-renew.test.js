// Why the Drei Zinnen row on a first-time user's Hiking tab showed old data (owner, 2026-12-07: "Drei Zinnen stale
// summit card: find why it shows old data"; Build saw "As of Dec 3, 12:58" at 21:14 on the A52, and the store run of
// 1 Dec had only two of the three peaks): the shelf reads only the copy the summit pages keep (stored=only, never
// Open-Meteo, owner 2026-11-22, lib/hike-stored-only.test.js), and that copy is renewed only when somebody opens the
// summit page after its six hours are up. Nobody opens the Drei Zinnen page for hours at a time (production,
// 2026-12-06 23:51 UTC: its copy 11.9 hours old, the Zugspitze's 11.2, the Großglockner's 41 minutes), and after 24
// hours a copy is no longer served, so the peak dropped off the shelf. A job now asks the three summit pages'
// own address twice a day, as a visit to each page would; the shelf's own read stays as it is.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { json, seen, answerWith, reset, jobRequest } from './test-route-fakes.js'
import { FIRST_PEAKS } from './hike/first-peaks.js'
import { storedPath } from './hike/summit-props.js'
import { hikeApiPath } from './hike/params.js'

const featured = JSON.parse(readFileSync(new URL('./hike/featured.json', import.meta.url), 'utf8'))
const pageAddress = id => `http://self.test${storedPath(hikeApiPath(featured.find(p => p.id === id)))}` // SELF_BASE in the fakes

test('the job asks each of the three summit pages\' own address, one after another, and says how each answered', async () => {
  const { GET } = await import('../app/api/summit-renew/route.js')
  reset()
  let open = 0, most = 0
  answerWith(async ({ url }) => {
    if (!url.startsWith('http://self.test/api/hike?')) return undefined
    most = Math.max(most, ++open)
    await new Promise(r => setTimeout(r, 5))
    open--
    return url.includes('zugspitze') || url.includes('Zugspitze') ? new Response('boom', { status: 500 }) : json({ hourly: [{}] })
  })
  const res = await GET(jobRequest('/api/summit-renew'))
  assert.equal(res.status, 200)
  const hike = seen.filter(c => c.url.startsWith('http://self.test/api/hike?'))
  assert.deepEqual(hike.map(c => c.url), FIRST_PEAKS.map(id => decodeURIComponent(pageAddress(id))), 'exactly the addresses the summit pages read (models=core), so the copy they keep is the one renewed')
  assert.equal(most, 1, 'one at a time')
  assert.deepEqual((await res.json()).renewed.map(r => [r.id, r.status]), [['grossglockner', 200], ['zugspitze', 500], ['tre-cime', 200]], 'one failure does not stop the others')
  assert.ok(!hike.some(c => c.url.includes('stored=only')), 'the shelf\'s own read is not what renews')
})

test('only the scheduled job may run it', async () => {
  const { GET } = await import('../app/api/summit-renew/route.js')
  reset()
  const res = await GET(new Request('https://metablend.app/api/summit-renew'))
  assert.equal(res.status, 401)
  assert.deepEqual(seen.filter(c => c.url.includes('/api/hike')), [])
})

test('vercel.json runs it twice a day: early morning and afternoon at the Alps\' time', () => {
  const crons = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).crons
  const job = crons.filter(c => c.path === '/api/summit-renew')
  assert.equal(job.length, 1)
  assert.equal(job[0].schedule, '15 4,15 * * *')
})
