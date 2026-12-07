// Launch-day load test for k6 (owner, 2026-12-07: "2,000 users, many different cities, short time … the test
// must hit our server path or mocks, never the public service in bulk"). How to run it: load/README.md.
//
//   k6 run -e BASE=https://<preview deployment> -e BYPASS=<protection bypass secret> load/launch.js
//   optional: -e USERS=2000 -e MINUTES=5 -e SUMMITS=1 -e FORCE=1
//
// Every visit takes its own city from load/cities.json, so the cache helps nobody, and asks what a visitor's
// browser asks: the page, the search box, forecast and outlook, then the nowcast; with SUMMITS=1 every tenth also a summit.
// Before the first visit the script reads /api/health/meteo on the target and stops unless that deployment runs
// the guard that refuses every outside service (lib/outside-guard.js) with the public Open-Meteo service off.
// It never runs against the public site.
/* global __ENV, open -- k6 gives the script its environment and its file reader */
import http from 'k6/http'
import exec from 'k6/execution'
import { check } from 'k6'
import { SharedArray } from 'k6/data'
import { Counter } from 'k6/metrics'
import { stages, visit, preflight, outcome, hostOf, refusedDuring } from './plan.js'

const BASE = (__ENV.BASE || '').replace(/\/+$/, '')
const USERS = Number(__ENV.USERS || 2000), MINUTES = Number(__ENV.MINUTES || 5)
// Summits are off unless asked for: with the public service off a summit asks our own server for a model it does
// not hold (ICON). In the local check that took 23 s for one summit and made the server read from the internet.
const SUMMITS = __ENV.SUMMITS === '1'
const cities = new SharedArray('cities', function () { return JSON.parse(open('./cities.json')) })
const peaks = new SharedArray('peaks', function () { return JSON.parse(open('../lib/hike/featured.json')).filter(function (p) { return p.kind === 'peak' }) })
const plan = stages(USERS, MINUTES)
// the bypass secret opens the preview's protection; it is sent as a header and printed nowhere
const headers = { 'User-Agent': 'MetaBlend-load-test/1.0 (k6)' }
if (__ENV.BYPASS) headers['x-vercel-protection-bypass'] = __ENV.BYPASS
const outcomes = new Counter('outcomes')

export const options = {
  scenarios: {
    launch: {
      executor: 'ramping-arrival-rate', startRate: 0, timeUnit: '1m', stages: plan.stages,
      // a visit takes a few seconds; if answers slow down, visitors pile up, and at this many the test stops adding more
      preAllocatedVUs: Math.min(200, Math.max(10, Math.ceil(USERS / 10))), maxVUs: Math.max(20, Math.ceil(USERS / 2)),
    },
  },
  thresholds: {
    // the goal, and the brake: when half the forecasts fail for 30 seconds the run ends by itself
    'http_req_failed{part:forecast}': [{ threshold: 'rate<0.05' }, { threshold: 'rate<0.5', abortOnFail: true, delayAbortEval: '30s' }],
    'http_req_duration{part:forecast}': ['p(95)<8000'],
    'http_req_duration{part:outlook}': ['p(95)<8000'],
    'http_req_duration{part:nowcast}': ['p(95)<3000'],
    'http_req_duration{part:page}': ['p(95)<2000'],
  },
  summaryTrendStats: ['med', 'p(90)', 'p(95)', 'p(99)', 'max'],
}

function count(res, part) { outcomes.add(1, { part: part, outcome: outcome(res.status, res.headers) }); return res }
function get(url, part) { return count(http.get(url, { headers: headers, tags: { part: part } }), part) }
function json(res) { try { return res.json() } catch (e) { return null } }

export function setup() {
  const res = http.get(BASE + '/api/health/meteo', { headers: headers, tags: { part: 'preflight' } })
  const health = json(res)
  const stop = preflight(BASE, res.status, health, { force: __ENV.FORCE === '1' })
  if (stop) exec.test.abort(stop)
  console.log('target ' + hostOf(BASE) + ': guard on, public Open-Meteo off, our server answering. ' + USERS + ' visits in ' + MINUTES + ' min, peak ' + plan.peakPerMinute + ' a minute, ' + cities.length + ' cities.')
  return { refusedBefore: health.loadTest.refused }
}

export default function oneVisit() {
  const i = exec.scenario.iterationInTest
  const v = visit(BASE, cities[i % cities.length])
  get(v.page, 'page')
  get(v.search, 'search')
  const both = http.batch([['GET', v.forecast, null, { headers: headers, tags: { part: 'forecast' } }], ['GET', v.outlook, null, { headers: headers, tags: { part: 'outlook' } }]])
  const forecast = count(both[0], 'forecast')
  count(both[1], 'outlook')
  const place = forecast.status === 200 ? json(forecast) : null
  const placed = !!place && typeof place.lat === 'number' && typeof place.lon === 'number'
  check(forecast, { 'forecast answered with the place': function () { return placed } })
  if (placed) get(v.nowcast(place.lat, place.lon), 'nowcast')
  if (SUMMITS && i % 10 === 0) get(v.summit(peaks[(i / 10) % peaks.length]), 'summit')
}

export function teardown(data) {
  // Only after a run that started: what the guard refused during it, by host. These are the requests that would
  // have gone to outside services. Counted per server copy, so this is the copy that answered here: a floor.
  if (!data || !data.refusedBefore) return
  const health = json(http.get(BASE + '/api/health/meteo', { headers: headers, tags: { part: 'preflight' } }))
  if (health && health.loadTest) console.log('refused outside requests on the copy that answered: ' + JSON.stringify(refusedDuring(data.refusedBefore, health.loadTest.refused)))
  else console.log('the health address gave no count of refused requests after the run')
}
