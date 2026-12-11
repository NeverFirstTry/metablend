// Sources whose terms cap how long their current conditions may be kept:
// WeatherAPI.com allows 60 minutes ("current conditions data - maximum 60
// minutes", its terms as read on 2026-12-11). Their forecast rows are the one
// place we store their values on purpose: the hourly station calibration scores
// them and deletes them at its end, and the database deletes any that reach 50
// minutes by itself (supabase/cron.sql, short-lived-forecasts-purge), which is
// what holds the hour. The daily scoring jobs no longer see them.
export const SHORT_LIVED = ['weatherapi']

// Every other copy of a forecast that outlives the hour is written without
// their entries: the blend kept for an outage (a day), the start page's example
// (rebuilt hourly at most), the browser's offline copy, the station log (their
// error beside the reading is their value). The blend they were part of stays.
export const withoutShortLived = answer => (Array.isArray(answer?.sources)
  ? { ...answer, sources: answer.sources.filter(s => !SHORT_LIVED.includes(s.apiId)) }
  : answer)

// `before`: the run's start (ISO) — rows written during the run wait for the next one.
export async function purgeShortLived(db, before) {
  const { error } = await db.from('forecasts').delete().in('api_id', SHORT_LIVED).lt('created_at', before)
  if (error) throw new Error(`purge short-lived forecasts: ${error.message}`)
}
