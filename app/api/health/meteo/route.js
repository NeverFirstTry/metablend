import { selfHealth, publicOff } from '@/lib/open-meteo'
import { outsideGuardState } from '@/lib/outside-guard'

// Is our own Open-Meteo server there, and does it hold what it should? Its own address, apart from
// /api/health (owner, 2026-11-20: an alarm never fails the main check, which the deploy guard reads), for an
// outside monitor of its own (owner, 2026-11-29).
// 200: no address is set (nothing to watch yet), or the server answered one small question in time with a
//      value for the current hour from every model it is meant to hold, and its data reaches some hours on.
// 503: no answer, an answer without values, a model without values, data that is running out.
// What it asks and how it judges: lib/open-meteo.js selfHealth. Whether the server is switched on is in the
// answer ("answering") and does not change the status.
// The address is public and our server is a line at home: one question to it per minute and per server at
// most, however many ask, and those who ask while one is under way share it. Never cached outside. Nothing
// about where the server is, and no error text from the network, is in the answer.
// A check that fails writes that answer to the log, one line per check, so the reason can be read afterwards
// (12 December 2026: a 503 for a minute, and the state word stood only in what the monitors received).
// GET /api/health/meteo

// A load test's preview (LOAD_TEST_GUARD=on, lib/outside-guard.js) says so here: the test reads it before it
// starts and refuses to run against anything else (load/launch.js), and afterwards it shows which outside hosts
// were refused, and how often. Read fresh with every answer; never there in production or without the guard.
const loadTest = () => { const g = outsideGuardState(); return g.on ? { loadTest: { guard: true, publicOff: publicOff(), refused: g.refused } } : {} }

let last = null, asking = null
const answer = ({ status, body }) => Response.json({ ...body, ...loadTest() }, { status, headers: { 'Cache-Control': 'no-store' } })

export async function GET() {
  const now = Date.now()
  if (last && now - last.at < 60_000) return answer(last)
  asking ??= selfHealth()
    .then(state => { last = { at: now, status: state.ok ? 200 : 503, body: { ...state, checked: new Date(now).toISOString() } }; if (!state.ok) console.warn(`[health meteo] ${JSON.stringify(last.body)}`); return last })
    .finally(() => { asking = null })
  return answer(await asking)
}
