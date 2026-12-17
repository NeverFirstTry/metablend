import { t } from '@/lib/i18n'
import { STORES } from '@/lib/hike/stores'
import OfficialBadges from '../OfficialBadges'

// The stores' own badges from launch day (lib/hike/stores.js); with the badges off a plain beta note. The page's
// Footer then passes badges={false}: one App Store badge per page.
export default function StoreBadges({ lang }) {
  if (!STORES.ios && !STORES.android) return <p className="text-sm font-semibold">{t(lang, 'storeBetaNote')}</p>
  return <OfficialBadges lang={lang} />
}
