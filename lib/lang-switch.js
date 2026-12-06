// A language picked by hand (or "System"), switched in place: the cookie for the next visit, the texts fetched, then
// every reader of the shared language (lib/ui-prefs.js) renders in it. No reload: in the app a reload brought the tab
// bar and the native parts of More back one after another (owner, 2026-12-02). Resolves to the language shown, or
// null when a later pick has taken over.
import { loadLanguage, detectLang, LANG_SYSTEM } from './i18n.js'
import { setCookie, clearCookie } from './prefs.js'
import { publishPrefs } from './ui-prefs.js'

let wanted = null

export function switchLang(code, { nav = globalThis.navigator?.language } = {}) {
  if (code === LANG_SYSTEM) clearCookie('metablend_lang')
  else setCookie('metablend_lang', code)
  const next = code === LANG_SYSTEM ? detectLang(nav) : code
  wanted = next
  return loadLanguage(next).then(ok => {
    if (wanted !== next) return null
    const shown = ok ? next : 'en' // offline: English, as useLang does
    publishPrefs({ lang: shown })
    document.documentElement.lang = shown // screen readers pick the voice from it, and hyphens: auto the dictionary
    return shown
  })
}
