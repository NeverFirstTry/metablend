// Every request to NOAA's aviation weather service carries our User-Agent (owner, 2026-12-12: "confirm every request
// to the aviation weather service carries our User-Agent. Fix it in the bundle if not"). Four of the five places did;
// the hourly station comparison (app/api/station-calibrate/route.js) asked without one. A service that sorts its
// traffic by User-Agent then sees us under the runtime's default name, and cannot tell whom to write to.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const sources = dir => fs.readdirSync(path.join(ROOT, dir), { recursive: true }).map(f => path.join(dir, String(f)).replaceAll('\\', '/'))
  .filter(f => /\.(js|jsx|mjs)$/.test(f) && !/\.test\./.test(f))

test('every request to aviationweather.gov in app/ and lib/ sends a User-Agent header', () => {
  // source-match-ok: five request sites in four files; what each hands to fetch is read from the call itself
  const CALL = /(?:fetch|get)\(\s*`[^`]*(?:aviationweather\.gov|\$\{AWC\})[^`]*`\s*,\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/gs
  const sites = []
  for (const f of [...sources('app'), ...sources('lib')]) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8')
    if (!/aviationweather\.gov\/api/.test(src)) continue
    const calls = [...src.matchAll(CALL)]
    assert.ok(calls.length > 0, `${f}: names the service but no request was recognised: look at this file by hand`)
    for (const c of calls) {
      sites.push(f)
      assert.match(c[1], /headers:\s*(?:HEADERS|UA|\{\s*'User-Agent':\s*'MetaBlend\/)/, `${f}: a request without our User-Agent`)
    }
  }
  assert.deepEqual([...new Set(sites)].sort(), ['app/api/station-calibrate/route.js', 'app/aviation/page.js', 'lib/aviation.js', 'lib/outlook/job.js'])
  assert.equal(sites.length, 5, 'five request sites')
  // the two names stand for the same header
  for (const f of ['lib/aviation.js', 'lib/outlook/job.js']) assert.match(fs.readFileSync(path.join(ROOT, f), 'utf8'), /const (?:HEADERS|UA) = \{ 'User-Agent': 'MetaBlend\/1\.0 github\.com\/NeverFirstTry\/metablend' \}/, f)
})
