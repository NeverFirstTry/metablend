// What /api/health reports as a problem. An outside monitor asks that address every five minutes and
// sends a mail when it answers 503, so nothing here sends mail and nothing runs in a visitor's browser.
// The limits come from the week of 2026-11-05 to 2026-11-12 (error_log and job_runs on production):
//   failures of outside services per 15 minutes (scopes ending .upstream or .partial): highest 30
//   errors of our own routes (a scope without a dot, written by withErrorLog): 0 in every quarter hour
//     but one, the forecast outage of 2026-11-09 with 22
//   longest gap between runs: warnings-refresh 0.5 h, push-dispatch 0.3 h, station-calibrate 1.0 h,
//     cleanup and calibrate 24 h
// Each limit sits clearly above the week's normal, so a quiet week sends no mail. Pure.

export const WINDOW_MIN = 15
export const LIMITS = {
  upstream: 45, // failures of outside services in 15 minutes (the week's highest: 30)
  own: 10, // errors of our own routes in 15 minutes (normal: 0; the outage: 22)
  // forecasts that lost every Open-Meteo source in 15 minutes (scope forecast.lost). 2026-11-09 to 11-13:
  // about one a day on its own, three bursts of 3 within a minute and one of 8, each over at once. An
  // outage that lasts passes 3 within six minutes for one place alone (a rebuild every 2 minutes).
  lost: 3,
  // a scheduled job is overdue after this many minutes without a run
  overdue: { 'warnings-refresh': 60, 'push-dispatch': 60, 'station-calibrate': 150, cleanup: 26 * 60, calibrate: 26 * 60 },
  // a warnings feed that changed and that the site has not taken for this many minutes (the job runs every 15)
  feedWaits: 30,
}
// The database's plan holds DB_PLAN_MB; from DB_ALARM_MB on the address /api/health/db answers 503. Not a
// problem of this check, on purpose (owner, 2026-11-20): failing the main check for the size spoils the
// uptime figures and can set off the deploy guard and a rollback. A second monitor asks that address.
export const DB_PLAN_MB = 500, DB_ALARM_MB = 400
// notes the site writes to the same table that are not failures (the nightly cleanup keeps them a shorter time)
export const NOTE_SCOPES = ['geocode.upstream', 'open-meteo.quota', 'open-meteo.mirror', 'warnings.database']
const NOTES = new Set(NOTE_SCOPES)

// errors: [{ scope }] of the last WINDOW_MIN minutes. jobs: [{ job, started_at, status_code }] of the last
// 27 hours. Returns the problems as short texts; an empty list means all is well.
// feeds: the rows of warning_feeds, [{ checked_at, fetched_at, hash, processed_hash }]. The warnings job is judged
// by them, not by its rows in job_runs: the database downloads the feeds every 15 minutes and calls the site only
// when one changed (supabase/cron.sql), so an hour without a changed feed leaves no row there (2 December 2026,
// 00:50 UTC: a 503 while the job ran on time; owner, the same day). Late is: no feed checked for the job's own
// limit. Stuck is: a changed feed (hash not yet processed_hash) waiting longer than feedWaits. Without the rows
// (a table that cannot be read) the job is judged by job_runs as before.
export function healthProblems({ errors, jobs, feeds, dbDown = false, now = Date.now() }) {
  if (dbDown || !Array.isArray(errors) || !Array.isArray(jobs)) return ['the database did not answer']
  const out = []
  const real = errors.filter(e => !NOTES.has(e.scope))
  const upstream = real.filter(e => /\.(upstream|partial)$/.test(e.scope)).length
  const own = real.filter(e => !e.scope.includes('.')).length
  if (own > LIMITS.own) out.push(`${own} errors of our own routes in ${WINDOW_MIN} minutes (limit ${LIMITS.own})`)
  if (upstream > LIMITS.upstream) out.push(`${upstream} failed requests to outside services in ${WINDOW_MIN} minutes (limit ${LIMITS.upstream})`)
  const lost = real.filter(e => e.scope === 'forecast.lost').length
  if (lost > LIMITS.lost) out.push(`${lost} forecasts lost every Open-Meteo source in ${WINDOW_MIN} minutes (limit ${LIMITS.lost})`)
  for (const [job, minutes] of Object.entries(LIMITS.overdue)) {
    const runs = jobs.filter(j => j.job === job).sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
    const last = runs[0]
    if (job === 'warnings-refresh' && Array.isArray(feeds) && feeds.length) {
      const checked = Math.max(...feeds.map(f => Date.parse(f.checked_at)).filter(Number.isFinite))
      const waiting = feeds.filter(f => f.hash && f.hash !== f.processed_hash && now - Date.parse(f.fetched_at) > LIMITS.feedWaits * 60_000).length
      if (!(now - checked <= minutes * 60_000)) out.push(`the job ${job} has not checked a warnings feed for over ${minutes} minutes`)
      else if (waiting) out.push(`${waiting} changed warnings feed${waiting === 1 ? ' has' : 's have'} waited over ${LIMITS.feedWaits} minutes`)
      else if (last && last.status_code !== 200) out.push(`the job ${job} ended with ${last.status_code}`)
      continue
    }
    if (!last || now - Date.parse(last.started_at) > minutes * 60_000) out.push(`the job ${job} has not run for over ${minutes >= 120 ? `${Math.round(minutes / 60)} hours` : `${minutes} minutes`}`)
    else if (last.status_code !== 200) out.push(`the job ${job} ended with ${last.status_code}`)
  }
  return out
}
