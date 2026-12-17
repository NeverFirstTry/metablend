// The in-app feedback link. The tester programme this file began with ended with the launch (17 December 2026):
// its page is a redirect to the home page (next.config.mjs), its links and texts are gone.

// "Android 14" / "iOS 17.5" from a user agent; '' for anything else.
export function osLabel(ua = '') {
  const android = /Android (\d+(?:\.\d+)?)/.exec(ua)
  if (android) return `Android ${android[1]}`
  const ios = /(?:iPhone|CPU) OS (\d+)_(\d+)/.exec(ua)
  return ios ? `iOS ${ios[1]}.${ios[2]}` : ''
}

// An email to us with what we need to reproduce a report: platform, app
// version, OS and language. Nothing is sent until the user sends the mail.
export function feedbackMailto({ version = null, platform = 'web', os = '', lang = 'en' } = {}) {
  const where = [platform, version].filter(Boolean).join(' ')
  const subject = `MetaBlend feedback (${where}, ${lang})`
  const body = `\n\n\n—\n${[`MetaBlend ${version ?? 'web'}`, platform, os, lang].filter(Boolean).join(' · ')}`
  return `mailto:info@metablend.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
