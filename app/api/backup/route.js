import { supabase } from '@/lib/supabase'
import { isAuthorizedJob } from '@/lib/auth'
import { withErrorLog } from '@/lib/log'
import { readAll } from '@/lib/push/paging'

// Nightly export of the learned state — the data that can't be re-derived if
// the database is lost (Supabase's free tier has no automated backups).
// Fetched by .github/workflows/backup.yml, which stores the JSON as a workflow
// artifact. Only the learned tables are exported: weights and statistics per
// weather source and per place. The workflow checks the file against its own
// list (scripts/backup-guard.mjs) before it stores it, so a table added here
// must be added there too, on purpose.

const TABLES = [
  { name: 'api_weights', order: 'id' },
  { name: 'city_bias', order: 'city' },
  { name: 'api_stats', order: 'api_id' },
  { name: 'outlook_weights', order: 'id' }, // learned per-range trust — can't be re-derived either
]

export const GET = withErrorLog('backup', async (request) => {
  if (!isAuthorizedJob(request)) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const tables = {}
  for (const t of TABLES) {
    // page by page: one request stops at 1000 rows
    tables[t.name] = await readAll((from, to) => supabase.from(t.name).select('*')
      .order(t.order, { ascending: !t.cap }).range(from, to), 1000, t.cap)
      .catch(e => ({ error: e.message }))
  }

  return Response.json(
    { exported_at: new Date().toISOString(), tables },
    { headers: { 'Content-Disposition': 'attachment; filename="metablend-backup.json"' } }
  )
})
