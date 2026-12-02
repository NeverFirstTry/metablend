// Which film a visitor gets (app/components/PromoVideo.jsx): German for German readers, English for everyone else;
// the 16:9 film only on the website's desktop band, the square one everywhere else and in the app at every width
// (owner, 2026-12-01). Without an extension: + .webm, .mp4, -poster.webp.
export const promoFilm = ({ lang, wide, app }) => `/promo/metablend-${wide && !app ? '16x9' : '1x1'}-${lang === 'de' ? 'de' : 'en'}`
