// The check the nightly backup runs on its file before the file is stored (.github/workflows/backup.yml).
// The backup holds the learned tables below and nothing else: a table under any other name fails the run, the file
// is deleted, and the step that stores it is never reached.
//   node scripts/backup-guard.mjs metablend-backup.json      exit 0 and the row counts, or exit 1 and the reason
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

// weights and statistics per weather source and per place
export const ALLOWED = ['api_weights', 'city_bias', 'api_stats', 'outlook_weights']

export function problems(file) {
  const tables = file?.tables
  if (!tables || typeof tables !== 'object' || Array.isArray(tables)) return ['not an export: no "tables" object']
  return Object.keys(tables).filter(name => !ALLOWED.includes(name)).map(name => `table "${name}" is not on the list of what the backup may hold`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const path = process.argv[2]
  let file = null
  try { file = JSON.parse(fs.readFileSync(path, 'utf8')) } catch (e) { console.error(`backup guard: cannot read ${path}: ${e.message}`); process.exit(1) }
  const found = problems(file)
  if (found.length) {
    fs.rmSync(path, { force: true }) // nothing is left for a later step to pick up
    console.error(`backup guard: REFUSED, the file was deleted and nothing is stored.\n- ${found.join('\n- ')}`)
    process.exit(1)
  }
  console.log(Object.fromEntries(Object.entries(file.tables).map(([k, v]) => [k, Array.isArray(v) ? v.length : 'error']))) // counts only
}
