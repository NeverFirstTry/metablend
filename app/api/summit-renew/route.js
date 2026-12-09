import { isAuthorizedJob } from '@/lib/auth'
import { withErrorLog } from '@/lib/log'
import { withJobLog } from '@/lib/job-log'
import { noStore } from '@/lib/no-store'
import { renewFirstPeaks } from '@/lib/hike/first-peaks'
import featured from '@/lib/hike/featured.json'

// The three first peaks' summit copies, renewed twice a day (vercel.json): the shelf of a first-time user reads only
// the copy the summit pages keep, and a page nobody opens kept its copy for up to a day (lib/hike/first-peaks.js).
// Through the public domain, as the summit pages ask (the raw deployment URL is behind deployment protection)
const BASE = process.env.SELF_BASE ?? (process.env.VERCEL_ENV ? 'https://metablend.app' : 'http://localhost:3000')

export const GET = withErrorLog('summit-renew', withJobLog('summit-renew', async (request) => {
  if (!isAuthorizedJob(request)) return noStore({ error: 'unauthorized' }, 401)
  return noStore({ renewed: await renewFirstPeaks(BASE, featured) })
}))
