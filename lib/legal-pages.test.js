// The legal pages rendered for real, in every language (JSX and the app's imports: lib/test-jsx-hooks.js).
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../', import.meta.url))

const { createElement: h } = await import('react')
const { renderToStaticMarkup: render } = await import('react-dom/server')
const { LANGUAGES } = await import('./i18n.js')
const { TermsBody } = await import('../app/terms/content.jsx')
const { PrivacyBody } = await import('../app/privacy/content.jsx')
const { default: Impressum, metadata } = await import('../app/impressum/page.js')

const CODES = LANGUAGES.map(l => l.code)
const plain = html => html.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')
  .replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&nbsp;', ' ')
const paragraphs = html => [...html.matchAll(/<p[^>]*>(.*?)<\/p>/gs)].map(m => plain(m[1]))
const headings = html => [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gs)].map(m => plain(m[1]))
const section = (html, title) => {
  const parts = html.split('<section')
  const hit = parts.find(p => plain(p.match(/<h2[^>]*>(.*?)<\/h2>/s)?.[1] ?? '') === title)
  assert.ok(hit, `no section "${title}" among ${headings(html).join(' | ')}`)
  return hit
}

// the owner's German original, word for word
const HAFTUNG = [
  'MetaBlend fasst Wettervorhersagen verschiedener Quellen automatisiert zusammen. Vorhersagen sind Wahrscheinlichkeitsaussagen aus Wettermodellen und Messstationen und können danebenliegen. Die angezeigten Daten, Gipfelprognosen, Zeitfenster, Startzeiten und Warnungen sind Vorhersagen und automatische Auswertungen, keine Zusagen: Dass sie richtig, vollständig oder aktuell sind, sagen wir nicht zu. Datenquellen können ausfallen, verzögert oder fehlerhaft sein.',
  'MetaBlend ist eine Planungshilfe. Es ersetzt keine amtlichen Warnungen (GeoSphere Austria und die nationalen Wetterdienste), keinen Lawinenlagebericht und keine eigene Beurteilung der Verhältnisse vor Ort. Planung und Durchführung von Touren und sonstigen Aktivitäten erfolgen in eigener Verantwortung. Brechen Sie eine Tour ab, wenn die Bedingungen vor Ort von der Vorhersage abweichen. Im Notfall: Bergrettung 140, Euronotruf 112.',
  'Die Aviation-Seiten dienen nicht der Flugvorbereitung. Holen Sie vor jedem Flug das amtliche Flugwetter-Briefing ein, in Österreich bei Austro Control. Prüfen Sie im Winter vor jeder Gipfel- oder Routenplanung den Lawinenlagebericht Ihrer Region, für Tirol zum Beispiel lawinen.report.',
  'Die Nutzung von MetaBlend ist kostenlos. Für Schäden aus der Nutzung oder Nichtverfügbarkeit der Informationen haftet der Betreiber nicht, soweit sie leicht fahrlässig verursacht wurden. Nicht ausgeschlossen ist die Haftung für Vorsatz und grobe Fahrlässigkeit sowie für schuldhaft verursachte Schäden an Leben, Körper oder Gesundheit (§ 6 Abs. 1 Z 9 KSchG). Eine ununterbrochene Verfügbarkeit des Dienstes wird nicht zugesagt.',
  'Verlinkte Seiten stammen von deren Betreibern; wir machen sie uns nicht zu eigen. Die Daten der Quellen übernehmen wir automatisch und prüfen sie nicht einzeln. Für unsere Haftung gilt auch hier der vorige Absatz.',
]

test('/terms renders its own text in all 13 languages, disclaimer first, with the emergency numbers', () => {
  const en = render(h(TermsBody, { lang: 'en' }))
  assert.equal(CODES.length, 13)
  for (const lang of CODES) {
    const html = render(h(TermsBody, { lang }))
    assert.equal(headings(html).length, headings(en).length, `${lang}: sections`)
    assert.match(html.split('<section')[1], /^ id="disclaimer"/, `${lang}: the disclaimer comes first`)
    if (lang !== 'en') {
      assert.notEqual(plain(section(html, headings(html)[0])), plain(section(en, headings(en)[0])), `${lang}: disclaimer falls back to English`)
      const rest = h => plain(h.split('<section').slice(2).join(''))
      assert.notEqual(rest(html), rest(en), `${lang}: terms fall back to English`)
    }
    const disclaimer = paragraphs(section(html, headings(html)[0]))
    assert.equal(disclaimer.length, 5, `${lang}: disclaimer paragraphs`)
    assert.match(disclaimer[1], /140[^]*112/, `${lang}: emergency numbers`)
    assert.match(disclaimer[1], /GeoSphere Austria/, `${lang}: official services`)
    assert.match(disclaimer[2], /Austro Control/, `${lang}: the aviation briefing`)
    assert.match(disclaimer[2], /lawinen\.report/, `${lang}: the avalanche report`)
  }
})

test('/terms German: the liability text is the original, word for word', () => {
  const html = render(h(TermsBody, { lang: 'de' }))
  assert.deepEqual(paragraphs(section(html, 'Haftungsausschluss')), HAFTUNG)
})

// the exclusion covers slight negligence only; "leicht fahrlässig", "Nicht ausgeschlossen" and "schuldhaft" stay clear in every language
const TERMS = {
  de: ['leicht fahrlässig', 'Nicht ausgeschlossen ist die Haftung', 'schuldhaft'],
  en: ['slight negligence', 'Not excluded is liability', 'culpably'],
  fr: ['négligence légère', 'N’est pas exclue la responsabilité', 'de manière fautive'],
  es: ['negligencia leve', 'No queda excluida la responsabilidad', 'de forma culpable'],
  it: ['colpa lieve', 'Non è esclusa la responsabilità', 'in modo colpevole'],
  nl: ['lichte nalatigheid', 'Niet uitgesloten is de aansprakelijkheid', 'verwijtbaar'],
  pl: ['lekkim niedbalstwem', 'Nie jest wyłączona odpowiedzialność', 'w sposób zawiniony'],
  cs: ['lehkou nedbalostí', 'Vyloučena není odpovědnost', 'zaviněně'],
  sl: ['lahke malomarnosti', 'Ni izključena odgovornost', 'krivdno'],
  pt: ['culpa leve', 'Não fica excluída a responsabilidade', 'de forma culpável'],
  ja: ['軽過失', '排除されません', '有責に'],
  zh: ['轻微过失', '不排除', '过错'],
  ko: ['경과실', '배제되지 않습니다', '유책하게'],
}
// what stays outside the exclusion: intent, gross negligence, injury to life, body or health; then the availability sentence
const EXCEPTIONS = {
  de: ['Vorsatz', 'grobe Fahrlässigkeit', 'Leben, Körper oder Gesundheit', 'Eine ununterbrochene Verfügbarkeit des Dienstes wird nicht zugesagt.'],
  en: ['intent', 'gross negligence', 'life, body or health', 'Uninterrupted availability of the service is not promised.'],
  fr: ['faute intentionnelle', 'négligence grave', 'à la vie, au corps ou à la santé', 'Une disponibilité ininterrompue du service n’est pas garantie.'],
  es: ['dolo', 'negligencia grave', 'la vida, la integridad física o la salud', 'No se garantiza una disponibilidad ininterrumpida del servicio.'],
  it: ['dolo', 'colpa grave', 'alla vita, al corpo o alla salute', 'Non viene garantita una disponibilità ininterrotta del servizio.'],
  nl: ['opzet', 'grove nalatigheid', 'leven, lichaam of gezondheid', 'Een ononderbroken beschikbaarheid van de dienst wordt niet toegezegd.'],
  pl: ['winę umyślną', 'rażące niedbalstwo', 'życiu, ciele lub zdrowiu', 'Nieprzerwana dostępność usługi nie jest gwarantowana.'],
  cs: ['úmysl', 'hrubou nedbalost', 'životě, těle nebo zdraví', 'Nepřetržitá dostupnost služby není přislíbena.'],
  sl: ['naklep', 'hudo malomarnost', 'življenju, telesu ali zdravju', 'Neprekinjena razpoložljivost storitve ni zagotovljena.'],
  pt: ['dolo', 'culpa grave', 'à vida, ao corpo ou à saúde', 'Não se garante uma disponibilidade ininterrupta do serviço.'],
  ja: ['故意', '重大な過失', '生命、身体または健康', 'サービスを中断なく提供することは保証されません。'],
  zh: ['故意', '重大过失', '生命、身体或健康', '不保证服务不间断可用。'],
  ko: ['고의', '중대한 과실', '생명, 신체 또는 건강', '서비스의 중단 없는 이용 가능성은 보장되지 않습니다.'],
}

test('/terms: no translation of the liability paragraph is wider than the German: all three exceptions in the not-excluded sentence, none in the exclusion, the availability sentence last', () => {
  assert.deepEqual(Object.keys(EXCEPTIONS).sort(), [...CODES].sort())
  for (const lang of CODES) {
    const html = render(h(TermsBody, { lang }))
    const liability = paragraphs(section(html, headings(html)[0]))[3]
    const [slight, notExcluded] = TERMS[lang]
    const [intent, gross, injury, availability] = EXCEPTIONS[lang]
    const [before, after, ...more] = liability.split('§ 6 Abs. 1 Z 9 KSchG')
    assert.equal(more.length, 0, `${lang}: the citation stands once`)
    // before the citation: free of charge, the exclusion, the exceptions
    const sentences = before.split(/(?<=[.。])\s*/)
    assert.equal(sentences.length, 3, `${lang}: three sentences before the citation, got ${sentences.length}`)
    const [, exclusion, exceptions] = sentences
    assert.ok(exclusion.includes(slight), `${lang}: the exclusion names "${slight}"`)
    for (const phrase of [notExcluded, intent, gross, injury]) {
      assert.ok(exceptions.includes(phrase), `${lang}: "${phrase}" in the not-excluded sentence`)
      assert.ok(!exclusion.includes(phrase), `${lang}: "${phrase}" in the exclusion`)
    }
    assert.equal(after.replace(/^[)）][.。]\s*/, ''), availability, `${lang}: the availability sentence closes the paragraph`)
  }
})

test('/terms: the blanket "not liable for any loss" sentences are gone, the limited exclusion stands alone', () => {
  const de = plain(render(h(TermsBody, { lang: 'de' })))
  assert.doesNotMatch(de, /Wir haften nicht für/)
  const en = plain(render(h(TermsBody, { lang: 'en' })))
  assert.doesNotMatch(en, /not liable for any loss/)
  assert.doesNotMatch(en, /fully|under all circumstances/)
  // the earlier wording, gone everywhere
  const OLD = /gesetzlich zulässigen Ausmaß|extent permitted by law|mesure permise par la loi|medida permitida por la ley|misura consentita dalla legge|voor zover wettelijk toegestaan|zakresie dozwolonym przez prawo|rozsahu povoleném zákonem|obsegu, ki ga dopušča zakon|medida permitida por lei|法律で認められる範囲|在法律允许的范围内|법률이 허용하는 범위/
  for (const lang of CODES) {
    const html = render(h(TermsBody, { lang }))
    const liability = paragraphs(section(html, headings(html)[0]))[3]
    for (const phrase of TERMS[lang]) assert.ok(liability.includes(phrase), `${lang}: ${phrase}`)
    assert.doesNotMatch(liability, OLD, lang)
  }
})

// German first (owner's brief, 2026-11-10): using the website is accepting the terms, the app asks once with its button
const ANNAHME = 'Mit der Nutzung der Website akzeptieren Sie diese Nutzungsbedingungen. In der App akzeptieren Sie sie einmal beim ersten Start mit „Weiter“.'
const SICHERHEIT = 'Verlassen Sie sich nicht auf MetaBlend, wenn Wettergenauigkeit sicherheitsrelevant ist: Luftfahrt, Seefahrt, Wandern, Bergsteigen, Skitouren, Unwetter, Medizin oder Ähnliches. Ziehen Sie immer einen offiziellen Wetterdienst zurate. Prüfen Sie für Bergtouren und zur Lawinengefahr immer den offiziellen Bergwetterbericht und den offiziellen Lawinenlagebericht der Region (Lawinenwarndienst). Die Aviation-Seiten (/aviation) sind reine Zusatzinformation: niemals für Flugplanung oder Navigation verwenden; holen Sie immer ein offizielles Preflight-Briefing ein.'
const sectionBody = part => plain(part.split('</section>')[0].match(/<div[^>]*>(.*)<\/div>/s)?.[1] ?? '')

test('/terms: near the start, using the website is accepting the terms and the app asks once with its button, in all 13 languages', async () => {
  const { loadLanguage, t } = await import('./i18n.js')
  const seen = new Set()
  for (const lang of CODES) {
    await loadLanguage(lang)
    const accept = paragraphs(render(h(TermsBody, { lang })).split('<section')[0]).at(-1)
    if (lang === 'de') assert.equal(accept, ANNAHME)
    assert.ok(accept.includes(t(lang, 'termsNoticeContinue')), `${lang}: the app's button by its own word: ${accept}`)
    seen.add(accept)
  }
  assert.equal(seen.size, 13, 'every language has its own sentence')
})

test('/terms: the safety section names the mountain sports and points to the official mountain forecast and avalanche bulletin; German word for word', () => {
  assert.equal(sectionBody(section(render(h(TermsBody, { lang: 'de' })), 'Nicht für sicherheitskritische Zwecke')), SICHERHEIT)
  const BULLETIN = { en: 'official avalanche bulletin', de: 'offiziellen Lawinenlagebericht', fr: 'bulletin d’avalanche officiel', es: 'boletín oficial de aludes', it: 'bollettino valanghe ufficiale', nl: 'officiële lawinebericht',
    pl: 'oficjalny komunikat lawinowy', cs: 'oficiální lavinovou zprávu', sl: 'uradni lavinski bilten', pt: 'boletim oficial de avalanches', ja: '公式の雪崩情報', zh: '官方雪崩公报', ko: '공식 눈사태 정보' }
  for (const lang of CODES) {
    const part = render(h(TermsBody, { lang })).split('<section')[3] // the disclaimer, the beta section, then this one
    assert.ok(sectionBody(part).includes(BULLETIN[lang]), `${lang}: ${BULLETIN[lang]}`)
    assert.match(part, /href="\/aviation"/, `${lang}: the aviation sentence is still there`)
  }
})

test('/terms: every credit line stands in its provider’s words in all 13 languages; what stands around it is in the page’s language', () => {
  const CREDITS = ['“Weather data by Open-Meteo.com”',
    'This service is based on data and products of the European Centre for Medium-Range Weather Forecasts (ECMWF). Source: www.ecmwf.int. Licence: CC BY 4.0.',
    'ALADIN model forecasts. Author: Czech Hydrometeorological Institute (ČHMÚ), www.chmi.cz. Data: opendata.chmi.cz, received through Open-Meteo. Licence: CC BY 4.0.',
    // the Licence Ouverte 2.0 asks for the source's name and the date of the last update, or a link to the source (read 2026-12-11)
    'ARPEGE and AROME model forecasts. Source: Météo-France, donneespubliques.meteofrance.fr, received through Open-Meteo. Licence: Licence Ouverte / Open Licence 2.0 (Etalab).',
    '“Data from MET Norway”', 'Weather data © OpenWeather (ODbL) · Powered by WeatherAPI.com · Weather data provided by Visual Crossing Weather',
    '“Weather information displayed here is provided for general informational purposes only.', 'Always consult official meteorological services and relevant authorities for decisions where accuracy is critical.”',
    'Datenbasis: Deutscher Wetterdienst, eigene Bearbeitung: mit anderen Quellen gemittelt', 'Radar: Weather data by RainViewer', 'Source: Meteostat, Deutscher Wetterdienst (CC BY 4.0)',
    '© OpenStreetMap contributors (ODbL)', 'Map data: © OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap (CC-BY-SA)', '© OpenStreetMap contributors, Overture Maps Foundation (ODbL)', 'GeoNames (CC BY 4.0)',
    // the height model's notice for data made from it and the sentence on liability that has to stand with it, both as
    // the licence of the Copernicus WorldDEM-90 prints them (Article 6 (b) and (c), read on 2026-11-21)
    'produced using Copernicus WorldDEM™-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved',
    '“The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM™-90”']
  const list = lang => plain(render(h(TermsBody, { lang })).match(/<ul[^>]*>(.*?)<\/ul>/s)[1])
  const en = list('en')
  for (const lang of CODES) {
    const text = list(lang)
    for (const credit of CREDITS) assert.ok(text.includes(credit), `${lang}: ${credit}`)
    assert.match(render(h(TermsBody, { lang })), /<ul id="sources"/, `${lang}: the credit line's link lands on the list`)
    if (lang !== 'en') for (const words of ['blended with other sources', 'the rain radar map', 'towns for the hiking search', 'route maps in the app', 'model feeds', 'heights along hiking routes']) assert.ok(en.includes(words) && !text.includes(words), `${lang}: "${words}" is English`)
  }
  assert.ok(list('de').includes('GeoSphere Austria (CC BY 4.0): mit anderen Quellen gemittelt, daher gegenüber dem Original verändert'))
  assert.ok(list('de').includes('Radar: Weather data by RainViewer: die Regenradarkarte'))
  // the link to the source is what meets the licence's condition; the licence's own text is linked beside it
  const page = render(h(TermsBody, { lang: 'de' }))
  assert.match(page, /<a href="https:\/\/donneespubliques\.meteofrance\.fr"[^>]*>donneespubliques\.meteofrance\.fr<\/a>/)
  assert.match(page, /<a href="https:\/\/www\.etalab\.gouv\.fr\/wp-content\/uploads\/2017\/04\/ETALAB-Licence-Ouverte-v2\.0\.pdf"[^>]*>Licence Ouverte \/ Open Licence 2\.0<\/a>/)
  assert.ok(list('de').includes('Licence Ouverte / Open Licence 2.0 (Etalab). MetaBlend'), 'followed by the note that the blend changes the data, in the page\'s language')
})

test('no legal page shows an em or en dash in any of the 13 languages: terms, privacy, support and the imprint', async () => {
  const { loadLanguage } = await import('./i18n.js')
  const { SupportBody } = await import('../app/support/SupportContent.jsx')
  const clean = (name, html) => { const text = plain(html), at = text.search(/[—–]/); assert.equal(at, -1, `${name}: “${text.slice(Math.max(0, at - 40), at + 40)}”`) }
  for (const lang of CODES) {
    await loadLanguage(lang)
    for (const [name, Body] of [['terms', TermsBody], ['privacy', PrivacyBody], ['support', SupportBody]]) clean(`${lang} ${name}`, render(h(Body, { lang })))
  }
  clean('imprint', render(h(Impressum)))
})

// the owner's German original (2026-11-10): what the LICENSE file grants, in the terms' own words
const URHEBERRECHT ='© 2026 Rene Kostmann. Der Quellcode ist auf GitHub veröffentlicht und steht unter der Functional Source License 1.1 mit Apache 2.0 als späterer Lizenz (FSL-1.1-ALv2): Er darf für jeden Zweck genutzt, verändert und weitergegeben werden, außer für ein kommerzielles Angebot, das mit MetaBlend konkurriert. Zwei Jahre nach ihrer Veröffentlichung steht jede Version zusätzlich unter der Apache-Lizenz 2.0. Name und Logo von MetaBlend sind von der Lizenz nicht erfasst und bleiben Eigentum ihres Urhebers.'

// what the footer and the terms said until 2026-11-10, in the 13 languages
const ALL_RIGHTS = ['All rights reserved', 'Alle Rechte vorbehalten', 'Tous droits réservés', 'Todos los derechos reservados', 'Tutti i diritti riservati', 'Alle rechten voorbehouden',
  'Wszelkie prawa zastrzeżone', 'Všechna práva vyhrazena', 'Vse pravice pridržane', 'Todos os direitos reservados', '無断転載を禁じます', '保留所有权利', '모든 권리 보유']

test('/terms: the copyright section names the licence of the LICENSE file in all 13 languages; the German is the original, word for word', () => {
  const body = part => plain(part.match(/<div[^>]*>(.*)<\/div>/s)?.[1] ?? '')
  assert.equal(body(section(render(h(TermsBody, { lang: 'de' })), 'Urheberrecht')), URHEBERRECHT)
  const licence = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8')
  assert.ok(licence.includes('Functional Source License, Version 1.1, ALv2 Future License') && licence.includes('Copyright 2026 Rene Kostmann'), 'the LICENSE file the section speaks of')
  const texts = new Set()
  for (const lang of CODES) {
    const html = render(h(TermsBody, { lang }))
    const part = html.split('<section').find(p => p.includes('FSL-1.1-ALv2'))
    assert.ok(part, `${lang}: no section names FSL-1.1-ALv2`)
    const text = body(part.split('</section>')[0])
    for (const phrase of ['© 2026 Rene Kostmann', 'Functional Source License 1.1', 'Apache 2.0', 'MetaBlend']) assert.ok(text.includes(phrase), `${lang}: ${phrase}`)
    assert.match(part, /href="https:\/\/github\.com\/NeverFirstTry\/metablend"/, `${lang}: the code is linked`)
    // the licence is source-available, never "open source"
    assert.doesNotMatch(text, /open[ -]source/i, lang)
    // the footer's copyright line is the LICENSE file's and leads to this section
    assert.match(part, /^ id="copyright"/, `${lang}: the section the footer links to`)
    assert.match(html, /<footer[^]*<a [^>]*href="\/terms#copyright"[^>]*>© 2026 Rene Kostmann<\/a>/, `${lang}: the footer's line`)
    // neither the section nor the footer says the opposite any more. The list of sources is left out of this: it holds
    // other owners' notices in their own words, and the height model's ends with "all rights reserved" about its data
    const own = plain(html.replace(/<ul id="sources"[^]*?<\/ul>/, '')).toLowerCase()
    for (const old of ALL_RIGHTS) assert.ok(!own.includes(old.toLowerCase()), `${lang}: "${old}"`)
    texts.add(text)
  }
  assert.equal(texts.size, 13, 'every language has its own sentence')
})

test('/privacy renders its own text in all 13 languages: controller with address, hosting, rights, the email paragraph', () => {
  const en = render(h(PrivacyBody, { lang: 'en' }))
  const DPA = {
    en: 'A data processing agreement is in place with Vercel.', de: 'Mit Vercel besteht ein Auftragsverarbeitungsvertrag.',
    fr: 'Un contrat de sous-traitance est conclu avec Vercel.', es: 'Existe un contrato de encargo del tratamiento con Vercel.',
    it: 'Con Vercel è in essere un accordo sul trattamento dei dati.', nl: 'Met Vercel is een verwerkersovereenkomst gesloten.',
    pl: 'Z Vercel zawarta jest umowa powierzenia przetwarzania danych.', cs: 'S Vercel je uzavřena smlouva o zpracování osobních údajů.',
    sl: 'Z Vercel je sklenjena pogodba o obdelavi osebnih podatkov.', pt: 'Existe um contrato de tratamento de dados com a Vercel.',
    ja: 'Vercelとはデータ処理契約を締結しています。', zh: '我们已与 Vercel 签订数据处理协议。', ko: 'Vercel과 데이터 처리 계약을 체결했습니다.',
  }
  for (const lang of CODES) {
    const html = render(h(PrivacyBody, { lang }))
    const text = plain(html)
    assert.equal(headings(html).length, headings(en).length, `${lang}: sections`)
    assert.ok(text.includes(DPA[lang]), `${lang}: data processing agreement`)
    assert.match(text, /Rene Kostmann, Siedlerstraße 19, 9900 Lienz/, `${lang}: controller`)
    assert.match(text, /440 N Barranca Ave #4133, Covina, CA 91723/, `${lang}: Vercel's address`)
    assert.match(text, /Barichgasse 40-42, 1030 Wien, www\.dsb\.gv\.at/, `${lang}: complaints`)
    assert.match(text, /ImprovMX[^.]*Minimum[^.]*7/, `${lang}: ImprovMX keeps only basic mail metadata (log level Minimum) for 7 days`)
    assert.match(text, /WeatherAPI[^;]{0,120}\b28\b/, `${lang}: WeatherAPI named as a processor (Art. 28) for the coordinates we send`)
    for (const service of ['Supabase', 'Plausible', 'Speed Insights', 'Web Analytics', 'Open-Meteo', 'Photon', 'OpenStreetMap', 'OpenTopoMap', 'Meteostat', 'RainViewer', 'APNs', 'FCM', 'ImprovMX', 'Gmail']) {
      assert.ok(text.includes(service), `${lang}: ${service} still named`)
    }
    if (lang !== 'en') assert.notEqual(text, plain(en), `${lang}: falls back to English`)
  }
})

// 2026-11-09: "My location" asks our own server with a rounded position and Leaflet is our own copy,
// so BigDataCloud and unpkg are gone from the site and from the notice; what the notice said too
// roughly is now exact (the app's cookie, how long forecasts live, the 5 km cell, what loads directly).
test('/privacy in all 13 languages: no BigDataCloud or unpkg; the app cookie for 30 days; forecasts up to 72 hours; positions rounded to 10 and to 5 km; tiles and radar seen with the IP address; a typed place search stays with our own server (2026-11-12)', () => {
  for (const lang of CODES) {
    const html = render(h(PrivacyBody, { lang }))
    const sections = html.split('<section').slice(1).map(plain)
    for (const gone of ['BigDataCloud', 'unpkg']) assert.ok(!sections.some(s => s.includes(gone)), `${lang}: ${gone} is gone`)
    assert.match(sections[1], /metablend_app[^]*30/, `${lang}: the app cookie and its 30 days, with what stays on the device`)
    const kept = sections.filter(s => /(?<!\d)72(?!\d)/.test(s)) // not the 91723 of Vercel's address
    assert.equal(kept.length, 1, `${lang}: one section says 72 hours`)
    assert.doesNotMatch(kept[0], /(?<!\d)48(?!\d)/, `${lang}: the 48 hours are gone`)
    assert.doesNotMatch(kept[0], /[—–]/, `${lang}: no dash left in the retention paragraph`)
    const third = sections.find(s => s.includes('RainViewer'))
    assert.match(third, /(?<!\d)10\s?(?:km|公里)/, `${lang}: 10 km`)
    assert.match(third, /(?<!\d)5\s?(?:km|公里)/, `${lang}: the 5 km cell of the summit list`)
    assert.ok(third.split('IP').length - 1 >= 3, `${lang}: the map tiles and RainViewer see the IP address, and the Open-Meteo line says that it does not`)
    assert.ok(third.includes('GeoNames'), `${lang}: the place search is answered by our own server from our own list of towns (GeoNames named)`)
  }
})

test('/privacy German: the location and direct-load sentences, word for word', () => {
  const text = plain(render(h(PrivacyBody, { lang: 'de' })))
  for (const sentence of [
    'In der App kommt das Cookie „metablend_app“ hinzu. Es hält 30 Tage lang fest, dass die Seiten in der App geöffnet sind, damit sie im App-Layout erscheinen, und erreicht wie die anderen Cookies unseren Server, der es nicht speichert.',
    'Gespeicherte Vorhersagen und interne Verwaltungseinträge werden von einem täglichen Aufräumjob automatisch gelöscht (nach bis zu 72 Stunden); Konsens-Snapshots nach 7 Tagen, Server-Fehlerprotokolle nach 14 Tagen. Community-Feedback bleibt länger erhalten, bis Sie um Löschung bitten (siehe unten): Es speist die öffentliche Heatmap und die langfristigen Ranglisten. Aggregierte Genauigkeitsgewichte sind anonym und werden unbegrenzt aufbewahrt.',
    'Für eine Vorhersage senden wir die Koordinaten des gesuchten Ortes an Wetteranbieter, für die Gipfelsuche und „Mein Standort“ in den unten genannten Fällen auch Angaben an Geocoding-Anbieter, und erhalten deren Daten zurück:',
    'Open-Meteo (inkl. Luftqualität, historisches Archiv): erhält von unserem Server die Koordinaten des Ortes, bei einer Route die Koordinaten von Punkten entlang der Strecke. Ihr Browser ruft Open-Meteo nicht direkt auf; Open-Meteo sieht daher weder Ihre IP-Adresse noch den eingegebenen Text',
    'Photon (komoot), OpenStreetMap und Overpass (overpass-api.de, private.coffee) für Gipfelsuche und Gipfelhöhen: der Suchtext und bei „In meiner Nähe“ ein gerundeter Standort (für die Suche auf etwa 10 km, für die Gipfelliste in Ihrer Nähe auf etwa 5 km); für markierte Routen sendet unser Server nur die Koordinaten des Gipfels. Bei „Mein Standort“ fragt unser Server OpenStreetMap nur dann nach dem Ortsnamen, wenn unsere eigene Ortsliste keinen Ort in der Nähe kennt, und nur mit der auf etwa 10 km gerundeten Position',
    'Kartenkacheln von OpenStreetMap-Mitwirkenden (Heatmap und Regenradar) und OpenTopoMap (Routenkarten in der App): Ihr Browser lädt sie direkt von deren Servern, sobald sich eine Karte öffnet; sie sehen daher Ihre IP-Adresse und den Kartenausschnitt',
    'Unser eigener Server: bei der Ortssuche für die Vorhersage der Text, den Sie in das Suchfeld tippen. Der Server liefert daraus die Suchvorschläge und den gesuchten Ort aus unserer eigenen Ortsliste (Ortsnamen von GeoNames); an einen Geocoding-Anbieter geht dieser Text nicht. Bei „Mein Standort“ Ihre auf etwa 10 km gerundete Position. Er bestimmt daraus den Ort, in der Regel aus unserer eigenen Ortsliste, und Ihr Gerät merkt sich die gerundete Position für diesen Ort. Bei „In meiner Nähe“ erhält er Ihre Position auf etwa 10 km gerundet für die Gipfelsuche und auf etwa 5 km gerundet für die Gipfelliste in Ihrer Nähe. Die genaue Position Ihres Geräts verlässt das Gerät dabei nicht',
    'RainViewer (Regenradar): Ihr Browser lädt das Radar direkt von RainViewer, sobald sich die Radarkarte öffnet; RainViewer sieht daher Ihre IP-Adresse und den Kartenausschnitt',
  ]) assert.ok(text.includes(sentence), sentence.slice(0, 70))
})

test('/privacy German: the supplied sections, word for word', () => {
  const html = render(h(PrivacyBody, { lang: 'de' }))
  assert.equal(plain(section(html, 'Verantwortlicher').replace(/^[^]*?<\/h2>/, '').trim()), 'Rene Kostmann, Siedlerstraße 19, 9900 Lienz, Österreich\nE-Mail: info@metablend.app')
  const hosting = plain(section(html, 'Hosting und Server-Logfiles').replace(/^[^]*?<\/h2>/, ''))
  assert.equal(hosting, 'Diese Website wird bei Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723, USA) gehostet. Beim Aufruf verarbeitet Vercel technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser- und Betriebssysteminformationen sowie die zuvor besuchte Seite. Das dient dem sicheren und stabilen Betrieb (Art. 6 Abs. 1 lit. f DSGVO, berechtigtes Interesse). Die Logfiles werden nur für begrenzte Zeit gespeichert und danach gelöscht: nach den Angaben von Vercel je nach Tarif nach einem Tag bis 30 Tagen, bei uns nach bis zu 30 Tagen. Mit Vercel besteht ein Auftragsverarbeitungsvertrag. Vercel ist nach dem EU-US Data Privacy Framework zertifiziert; die Übermittlung in die USA erfolgt auf Grundlage des Angemessenheitsbeschlusses der EU-Kommission (Art. 45 DSGVO).')
  assert.ok(paragraphs(section(html, 'Kontakt')).includes('Wenn Sie uns per E-Mail kontaktieren, verarbeiten wir Ihre E-Mail-Adresse und den Inhalt Ihrer Nachricht, um Ihre Anfrage zu beantworten (Art. 6 Abs. 1 lit. b bzw. f DSGVO). Die Daten werden gelöscht, sobald die Anfrage erledigt ist und keine gesetzlichen Aufbewahrungspflichten bestehen.'))
  assert.ok(paragraphs(section(html, 'Ihre Rechte und Möglichkeiten')).includes('Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Schreiben Sie dazu an info@metablend.app. Sie können sich außerdem bei der Österreichischen Datenschutzbehörde beschweren (Barichgasse 40-42, 1030 Wien, www.dsb.gv.at; Art. 77 DSGVO, § 24 DSG).'))
})

// 2026-11-14: the count of new places per address and hour (lib/last-answer.js) is the first limit that
// runs for an hour; until then the notice named only the feedback limit. The German is the owner's wording.
const REQUEST_LIMIT = {
  en: "We also limit the number of requests to our server. For this our server counts the requests from your IP address, in memory only and for at most one day at a time; we do not store the IP address (Art. 6(1)(f) GDPR, protection against abuse).",
  de: "Außerdem begrenzen wir die Zahl der Anfragen an unseren Server. Dafür zählt unser Server die Anfragen von Ihrer IP-Adresse, nur im Arbeitsspeicher und jeweils höchstens einen Tag lang; gespeichert wird die IP-Adresse von uns nicht (Art. 6 Abs. 1 lit. f DSGVO, Schutz vor Missbrauch).",
  fr: "Nous limitons aussi le nombre de requêtes adressées à notre serveur. Pour cela, notre serveur compte les requêtes provenant de votre adresse IP, uniquement en mémoire et pendant un jour au plus à chaque fois ; nous ne stockons pas l’adresse IP (art. 6, par. 1, point f du RGPD, protection contre les abus).",
  es: "También limitamos el número de solicitudes a nuestro servidor. Para ello, nuestro servidor cuenta las solicitudes procedentes de su dirección IP, solo en memoria y durante un día como máximo cada vez; no almacenamos la dirección IP (art. 6.1.f RGPD, protección contra abusos).",
  it: "Limitiamo inoltre il numero di richieste al nostro server. A questo scopo il nostro server conta le richieste provenienti dal suo indirizzo IP, solo in memoria e ogni volta per un giorno al massimo; non salviamo l’indirizzo IP (art. 6, par. 1, lett. f GDPR, protezione dagli abusi).",
  nl: "Daarnaast beperken we het aantal aanvragen aan onze server. Daarvoor telt onze server de aanvragen vanaf uw IP-adres, alleen in het geheugen en telkens hooguit één dag; het IP-adres slaan we niet op (art. 6 lid 1 onder f AVG, bescherming tegen misbruik).",
  pl: "Ograniczamy też liczbę żądań kierowanych do naszego serwera. W tym celu nasz serwer liczy żądania z Państwa adresu IP, wyłącznie w pamięci i każdorazowo najwyżej przez jeden dzień; adresu IP nie zapisujemy (art. 6 ust. 1 lit. f RODO, ochrona przed nadużyciami).",
  cs: "Omezujeme také počet požadavků na náš server. Náš server k tomu počítá požadavky z vaší IP adresy, jen v paměti a pokaždé nejvýše jeden den; IP adresu neukládáme (čl. 6 odst. 1 písm. f GDPR, ochrana před zneužitím).",
  sl: "Omejujemo tudi število zahtev do našega strežnika. Naš strežnik za to šteje zahteve z vašega naslova IP, le v pomnilniku in vsakič največ en dan; naslova IP ne shranjujemo (člen 6(1)(f) GDPR, zaščita pred zlorabami).",
  pt: "Também limitamos o número de solicitações ao nosso servidor. Para isso, nosso servidor conta as solicitações vindas do seu endereço IP, apenas na memória e por no máximo um dia de cada vez; não armazenamos o endereço IP (art. 6(1)(f) do RGPD, proteção contra abusos).",
  ja: "また、サーバーへのリクエストの数も制限しています。そのためにサーバーは、お使いのIPアドレスからのリクエストを数えます。数えるのはメモリ上だけで、1回につき最長1日です。IPアドレスを保存することはありません（GDPR第6条第1項(f)、不正利用の防止）。",
  zh: "此外，我们还限制向我们服务器发出的请求数量。为此，我们的服务器会统计来自您的 IP 地址的请求，仅在内存中进行，每次最长一天；我们不保存该 IP 地址（GDPR第6条第1款(f)项，防止滥用）。",
  ko: "또한 서버에 대한 요청 횟수도 제한합니다. 이를 위해 서버는 귀하의 IP 주소에서 온 요청을 메모리에서만, 한 번에 최대 하루 동안 셉니다. IP 주소는 저장하지 않습니다(GDPR 제6조 제1항 (f)호, 남용 방지)."
}
test('/privacy in all 13 languages: requests are limited by IP address, counted in memory for at most an hour and not stored, each language word for word', () => {
  assert.deepEqual(Object.keys(REQUEST_LIMIT).sort(), [...CODES].sort())
  for (const lang of CODES) {
    const text = plain(render(h(PrivacyBody, { lang })))
    assert.ok(text.includes(REQUEST_LIMIT[lang]), `${lang}: ${REQUEST_LIMIT[lang].slice(0, 50)}`)
  }
  // German: right after the two feedback sentences, before the error log
  const tech = plain(section(render(h(PrivacyBody, { lang: 'de' })), 'Technische Daten').replace(/^[^]*?<\/h2>/, ''))
  assert.ok(tech.startsWith(`Um Missbrauch zu verhindern, verwenden wir Ihre IP-Adresse kurzzeitig zur Begrenzung von Feedback (eine Meldung pro Stadt und Stunde). Sie wird nur im Arbeitsspeicher für diese Prüfung genutzt und nicht zusammen mit Ihrem Feedback gespeichert. ${REQUEST_LIMIT.de} Schlägt eine Anfrage fehl,`), tech.slice(0, 200))
})

// 2026-12-03: what the analytics keep about where a visitor is. The store forms name it since 2026-11-30 (store/compliance.md);
// read on 2026-12-03 from plausible.io/data-policy, vercel.com/docs/analytics/privacy-policy (Geolocation "may be stored
// with every data point", example "US, California, San Francisco") and vercel.com/docs/speed-insights/privacy-policy
// (Country). The German is the owner's approved wording.
const ANALYTICS_LOCATION = {
  en: "From the IP address Plausible also derives the approximate location (country, region and city) and stores it together with the page view, but not the IP address itself. Vercel Web Analytics can likewise store the approximate location (country, region and city) with a page view; Vercel Speed Insights stores the country.",
  de: "Aus der IP-Adresse leitet Plausible außerdem den ungefähren Standort ab (Land, Region und Stadt) und speichert ihn zusammen mit dem Seitenaufruf, nicht aber die IP-Adresse selbst. Auch Vercel Web Analytics kann zu einem Seitenaufruf den ungefähren Standort speichern (Land, Region und Stadt); Vercel Speed Insights speichert das Land.",
  fr: "À partir de l’adresse IP, Plausible déduit en outre la localisation approximative (pays, région et ville) et la conserve avec la page vue, mais pas l’adresse IP elle-même. Vercel Web Analytics peut lui aussi conserver la localisation approximative (pays, région et ville) avec une page vue ; Vercel Speed Insights conserve le pays.",
  es: "A partir de la dirección IP, Plausible deduce además la ubicación aproximada (país, región y ciudad) y la almacena junto con la visita a la página, pero no la dirección IP en sí. También Vercel Web Analytics puede almacenar la ubicación aproximada (país, región y ciudad) con una visita a una página; Vercel Speed Insights almacena el país.",
  it: "Dall’indirizzo IP Plausible ricava inoltre la posizione approssimativa (paese, regione e città) e la conserva insieme alla visualizzazione di pagina, ma non l’indirizzo IP stesso. Anche Vercel Web Analytics può conservare la posizione approssimativa (paese, regione e città) insieme a una visualizzazione di pagina; Vercel Speed Insights conserva il paese.",
  nl: "Uit het IP-adres leidt Plausible daarnaast de locatie bij benadering af (land, regio en stad) en slaat die samen met de paginaweergave op, maar niet het IP-adres zelf. Ook Vercel Web Analytics kan bij een paginaweergave de locatie bij benadering opslaan (land, regio en stad); Vercel Speed Insights slaat het land op.",
  pl: "Z adresu IP Plausible ustala ponadto przybliżoną lokalizację (kraj, region i miasto) i zapisuje ją razem z odsłoną, ale nie sam adres IP. Również Vercel Web Analytics może zapisać przy odsłonie przybliżoną lokalizację (kraj, region i miasto); Vercel Speed Insights zapisuje kraj.",
  cs: "Z IP adresy Plausible navíc odvozuje přibližnou polohu (země, region a město) a ukládá ji spolu se zobrazením stránky, nikoli však samotnou IP adresu. Také Vercel Web Analytics může ke zobrazení stránky uložit přibližnou polohu (země, region a město); Vercel Speed Insights ukládá zemi.",
  sl: "Iz naslova IP Plausible poleg tega izpelje približno lokacijo (država, regija in mesto) in jo shrani skupaj z ogledom strani, samega naslova IP pa ne. Tudi Vercel Web Analytics lahko ob ogledu strani shrani približno lokacijo (država, regija in mesto); Vercel Speed Insights shrani državo.",
  pt: "A partir do endereço IP, o Plausible também deriva a localização aproximada (país, região e cidade) e a armazena junto com a visualização de página, mas não o endereço IP em si. O Vercel Web Analytics também pode armazenar a localização aproximada (país, região e cidade) com uma visualização de página; o Vercel Speed Insights armazena o país.",
  ja: "Plausibleはさらに、IPアドレスからおおよその位置情報（国、地域、都市）を割り出し、ページビューとともに保存しますが、IPアドレス自体は保存しません。Vercel Web Analyticsも、ページビューとともにおおよその位置情報（国、地域、都市）を保存することがあります。Vercel Speed Insightsは国を保存します。",
  zh: "此外，Plausible会根据IP地址推断大致位置（国家、地区和城市），并与页面浏览记录一并存储，但不存储IP地址本身。Vercel Web Analytics也可能随页面浏览记录存储大致位置（国家、地区和城市）；Vercel Speed Insights存储国家。",
  ko: "또한 Plausible은 IP 주소에서 대략적인 위치(국가, 지역, 도시)를 도출하여 페이지 조회와 함께 저장하지만, IP 주소 자체는 저장하지 않습니다. Vercel Web Analytics도 페이지 조회와 함께 대략적인 위치(국가, 지역, 도시)를 저장할 수 있으며, Vercel Speed Insights는 국가를 저장합니다.",
}
test('/privacy in all 13 languages: the analytics passage says which approximate location Plausible, Vercel Web Analytics and Speed Insights keep, each language word for word', () => {
  assert.deepEqual(Object.keys(ANALYTICS_LOCATION).sort(), [...CODES].sort())
  for (const lang of CODES) {
    const text = plain(render(h(PrivacyBody, { lang })))
    assert.ok(text.includes(ANALYTICS_LOCATION[lang]), `${lang}: ${ANALYTICS_LOCATION[lang].slice(0, 50)}`)
  }
  // German: right after the sentence on the IP address; since 2026-12-10 the agreement with Plausible, where it
  // stores and how far back the statistics reach follow it and close the passage
  const analyse = plain(section(render(h(PrivacyBody, { lang: 'de' })), 'Analyse').replace(/^[^]*?<\/h2>/, '')).trim()
  assert.ok(analyse.includes(`Plausible verarbeitet Ihre IP-Adresse dabei nur flüchtig für einen täglich wechselnden Kennwert und speichert sie nicht. ${ANALYTICS_LOCATION.de} Mit Plausible besteht ein Auftragsverarbeitungsvertrag`), analyse.slice(-700))
  assert.ok(analyse.endsWith('Der Auswertungszeitraum beträgt bei Vercel Web Analytics 12 Monate und bei Vercel Speed Insights bis zu 30 Tage.'), analyse.slice(-200))
})

test('German /privacy and /terms address the reader as "Sie" throughout, like the legal texts', () => {
  for (const Body of [PrivacyBody, TermsBody]) {
    const main = plain(render(h(Body, { lang: 'de' })).split('<footer')[0])
    assert.doesNotMatch(main, /\b(du|dein\w*|dir|dich)\b/i)
  }
})

test('the translated /privacy and /terms address the reader formally too, like their legal paragraphs', () => {
  const word = list => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, 'iu')
  const INFORMAL = {
    es: word('tu|tus|puedes|quieres|usas|buscas|envías|informas|activas|planificas|pides|pidas|te apuntas|escribe|abre|confíes|consulta siempre|uses|obtén|abuses'),
    it: word('ti|tu|tuo|tua|tuoi|tue|puoi|vuoi|se usi|se attivi|invii|segnali|pianifichi|inserisci|compili|chiedi|scrivi|apri|affidarti|consulta sempre|usarle|ottieni|favore non abusare'),
    nl: word('je|jij|jou|jouw|alsjeblieft'),
    pl: word('cię|twój|twoja|twoje|twojego|twojej|twoim|twoją|możesz|używasz|wysyłasz|zgłaszasz|planujesz|poprosisz|włączysz|zapiszesz|wypełnisz|napisz|polegaj|korzystaj|używaj|uzyskaj|zgłoś'),
    sl: word('tvoj\\p{L}*|izbrišeš|pošlješ|sporočiš|uporabiš|uporabljaš|vklopiš|načrtuješ|prijaviš|vpišeš|prosiš|zahtevaš|piši|odpri|zanašaj|posvetuj|uporabljaj|pridobi|zlorabljaj'),
    zh: /你/u,
    ko: /(?<!필|중)요(?!\p{L})/u, // the polite "-요" ending, not 필요 or 중요
  }
  for (const [lang, informal] of Object.entries(INFORMAL)) {
    for (const Body of [PrivacyBody, TermsBody]) {
      assert.doesNotMatch(plain(render(h(Body, { lang })).split('<footer')[0]), informal, `${lang}: ${Body.name}`)
    }
  }
})

test('/privacy: every translation opens with the note that German, the legal original, applies; the German page has none', () => {
  const NOTE = {
    en: 'the German version applies', fr: 'la version allemande prévaut', es: 'prevalece la versión alemana', it: 'prevale la versione tedesca',
    nl: 'geldt de Duitse versie', pl: 'obowiązuje wersja niemiecka', cs: 'platí německá verze', sl: 'velja nemška različica',
    pt: 'vale a versão em alemão', ja: 'ドイツ語版が優先', zh: '以德文版为准', ko: '독일어 원문이 우선',
  }
  const translations = CODES.filter(c => c !== 'de')
  assert.deepEqual(Object.keys(NOTE).sort(), [...translations].sort())
  const note = html => plain(html.match(/<em[^>]*>(.*?)<\/em>/s)?.[1] ?? '')
  assert.equal(note(render(h(PrivacyBody, { lang: 'de' }))), '')
  for (const lang of translations) {
    const html = render(h(PrivacyBody, { lang }))
    assert.ok(note(html).includes(NOTE[lang]), `${lang}: note`)
    assert.doesNotMatch(plain(html), /Engelse versie|wersja angielska|anglická verze|angleška različica|versão em inglês|英語版|英文版|영어 원문/, lang)
  }
})

test('/terms: every translation opens with the same note as /privacy; the German page and /impressum have none', () => {
  const note = html => plain(html.match(/<em[^>]*>(.*?)<\/em>/s)?.[1] ?? '')
  assert.equal(note(render(h(TermsBody, { lang: 'de' }))), '')
  for (const lang of CODES.filter(c => c !== 'de')) {
    const onTerms = note(render(h(TermsBody, { lang })))
    assert.ok(onTerms, `${lang}: note`)
    assert.equal(onTerms, note(render(h(PrivacyBody, { lang }))), lang)
  }
  assert.doesNotMatch(render(h(Impressum)), /<em/)
})

test('small translation slips stay fixed: no English "plus … via" in the lists, no softened instruction in the Polish disclaimer', () => {
  for (const lang of ['de', 'fr', 'es', 'it']) assert.doesNotMatch(plain(render(h(PrivacyBody, { lang }))), /plus ECMWF/, lang)
  const pl = render(h(TermsBody, { lang: 'pl' }))
  assert.match(paragraphs(section(pl, headings(pl)[0]))[1], /Należy przerwać wycieczkę/)
})

const impressum = () => render(h(Impressum))
const article = (html, lang) => html.split('<article').find(a => a.includes(`lang="${lang}"`))

test('/impressum: all 13 languages are in the server HTML, each with operator, address and email', () => {
  const html = impressum()
  for (const lang of CODES) {
    const a = article(html, lang)
    assert.ok(a, `${lang}: missing`)
    const text = plain(a)
    assert.match(text, /Rene Kostmann\nSiedlerstraße 19\n9900 Lienz/, lang)
    assert.match(text, /info@metablend\.app/, lang)
    assert.match(text, /§ 5 ECG|ECG 第 5 条|ECG第5条|ECG 제5조/, lang)
    assert.match(text, /Mediengesetz/, lang)
    assert.equal(headings(a).length, 4, `${lang}: sections`)
  }
})

test('/impressum German: the original, word for word', () => {
  const text = plain(article(impressum(), 'de'))
  for (const line of [
    'Impressum', 'Informationen gemäß § 5 ECG und Offenlegung gemäß § 25 Mediengesetz',
    'Medieninhaber und Betreiber', 'Österreich', 'Medieninhaber: Rene Kostmann, Alleininhaber', 'Kontakt', 'E-Mail: info@metablend.app',
    'Unternehmensgegenstand', 'Entwicklung und Bereitstellung von Software und Wetterprognosediensten.',
    'Grundlegende Richtung (Blattlinie)', 'Bereitstellung von Wetterinformationen und aggregierten Prognosedaten.',
  ]) assert.ok(text.includes(line), line)
})

test('/impressum: the business-registration block is prepared but not shown, and there is no ODR link', () => {
  // source-match-ok: the prepared business-registration block is a comment, visible only in the source
  const html = impressum()
  for (const word of ['Aufsichtsbehörde', 'Wirtschaftskammer', 'Gewerbeordnung', 'UID']) assert.ok(!html.includes(word), word)
  assert.match(fs.readFileSync(path.join(ROOT, 'app/impressum/content.js'), 'utf8'), /Aufsichtsbehörde: Bezirkshauptmannschaft Lienz/)
  assert.doesNotMatch(html, /ec\.europa\.eu\/consumers\/odr|ODR/)
})

test('the street address is only on /impressum and in the privacy controller block', () => {
  const allowed = ['app/impressum/content.js', 'app/privacy/content.jsx', 'lib/legal-pages.test.js']
  const hits = pattern => execFileSync('git', ['grep', '--untracked', '-l', pattern], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
  for (const pattern of ['Siedlerstra', '9900 Lienz']) assert.deepEqual(hits(pattern).filter(f => !allowed.includes(f)), [], pattern)
  assert.doesNotMatch(JSON.stringify(metadata), /Siedlerstra|Lienz/)
})

test('/impressum is linked from the footer, the app\'s More tab and the sitemap; the disclaimer from the hiking and aviation notes', () => {
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
  assert.match(render(h(TermsBody, { lang: 'de' })), /href="\/impressum"/) // the footer
  assert.match(read('app/more/MoreClient.jsx'), /\['\/impressum', 'footerImpressum'\]/)
  assert.match(read('app/sitemap.js'), /\/impressum/)
  for (const f of ['app/components/hike/HikeNotes.jsx', 'app/mountains/[peak]/SummitPage.jsx', 'app/aviation/page.js', 'app/aviation/[icao]/page.js']) {
    assert.match(read(f), /href="\/terms#disclaimer"/, f)
  }
  for (const f of ['app/aviation/page.js', 'app/aviation/[icao]/page.js']) assert.match(read(f), /Not for flight planning\./, f)
})

test('every store listing links the privacy notice, the terms and the legal notice, without the address', () => {
  const metadata = path.join(ROOT, 'fastlane/metadata')
  const files = [
    ...fs.readdirSync(metadata).map(l => path.join(metadata, l, 'description.txt')),
    ...fs.readdirSync(path.join(metadata, 'android')).map(l => path.join(metadata, 'android', l, 'full_description.txt')),
  ].filter(f => fs.existsSync(f))
  assert.equal(files.length, 25)
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8')
    for (const page of ['privacy', 'terms', 'impressum']) assert.ok(text.includes(`https://metablend.app/${page}`), `${f}: ${page}`)
    assert.doesNotMatch(text, /Siedlerstra|9900 Lienz/, f)
  }
})

// WeatherAPI.com's terms ask for a clear, conspicuous and intelligible end-user disclaimer: their own words
// (2026-11-09), with a German version beside them, on /terms, where the Sources panel's line links to.
const WEATHERAPI_NOTICE = 'Weather information displayed here is provided for general informational purposes only. Forecasts and conditions are probabilistic and may not be accurate for your specific location or time. This data should not be used as the sole basis for decisions involving personal safety, aviation, marine navigation, emergency planning, or other safety-critical activities. Always consult official meteorological services and relevant authorities for decisions where accuracy is critical.'
test('/terms: the WeatherAPI.com end-user disclaimer in its own words, a German version beside it, with its anchor, in every language', () => {
  for (const lang of CODES) {
    const html = render(h(TermsBody, { lang }))
    const text = plain(html)
    assert.ok(text.includes(WEATHERAPI_NOTICE), `${lang}: the notice verbatim`)
    assert.ok(text.includes('Die hier angezeigten Wetterinformationen dienen ausschließlich der allgemeinen Information.'), `${lang}: German version`)
    assert.ok(html.includes('id="weatherapi-notice"'), `${lang}: anchor`)
  }
})

// 2026-11-10: the terms notice (the app's first start, the website's one-time bar) replaced the cookie
// line. What the device keeps is the version of the terms the notice was confirmed for; nobody
// "consents" to the privacy notice (its basis is legitimate interest), so that word is gone from what
// stays on the device, in every language.
test('/privacy in all 13 languages: the device keeps the confirmed version of the terms, named by the button\'s own word; no consent is kept', async () => {
  const { t, loadLanguage } = await import('./i18n.js')
  const CONSENT = { en: /consent/i, de: /Zustimmung/, fr: /consentement/, es: /consentimiento/, it: /consenso/, nl: /toestemming/, pl: /zgod/i, cs: /souhlas/, sl: /privolit|soglasj/, pt: /consentimento/, ja: /同意/, zh: /同意/, ko: /동의/ }
  for (const lang of CODES) {
    await loadLanguage(lang)
    const device = render(h(PrivacyBody, { lang })).split('<section').slice(1).map(plain)[1]
    assert.match(device, /metablend_app/, `${lang}: the section about what stays on the device`)
    assert.ok(device.includes(t(lang, 'termsNoticeContinue')), `${lang}: names the button ("${t(lang, 'termsNoticeContinue')}")`)
    // up to the sentence on the legal basis (§ 165 Abs. 3 TKG 2021, since 2026-12-10), which says that no consent
    // is needed for this storage and so has to use the word
    assert.match(device, /TKG 2021/, `${lang}: names the basis of the storage on the device`)
    assert.doesNotMatch(device.split('TKG 2021')[0], CONSENT[lang], `${lang}: no consent among what is kept`)
  }
  const de = plain(render(h(PrivacyBody, { lang: 'de' })))
  assert.ok(de.includes('Beim ersten Besuch der Website und beim ersten Start der App wird außerdem festgehalten, für welche Fassung der Nutzungsbedingungen Sie den Hinweis mit „Weiter“ bestätigt haben. Diese Angabe bleibt auf Ihrem Gerät und erreicht unseren Server nicht.'))
  assert.ok(de.includes('Sprache, Temperatureinheit, Design, den gewählten Vorhersagezeitraum, zuletzt gesuchte und gespeicherte Städte sowie gespeicherte und zuletzt geöffnete Gipfel mit dem Gipfelfenster der zuletzt angesehenen Vorhersage.'))
  assert.ok(de.includes('Sprache, Einheit, Design und zuletzt gesuchte Städte liegen in Cookies und erreichen daher bei jedem Seitenaufruf unseren Server, der sie nicht speichert.'))
})

// Three sentences of 2026-11-26 (owner: "Privacy lines for ux/last-tab and feat/plan-without-notifications"): the app
// keeps which of its two sections was used last, with its peak or route (ux/last-tab); a hike planned while
// notifications are off stays on the phone, and goes to the server when they are turned on later
// (feat/plan-without-notifications); and the home-screen widgets fetch their forecast from our server and name the
// place, also for a plan kept only on the phone (the notice had not named the widgets). German word for word and in
// its place; the 12 translations word for word in the same sections.
test('/privacy in all 13 languages: the section used last, hikes planned without notifications, and the widgets', () => {
  const NEW = {
    "L": {
      "de": "In der App merkt sich Ihr Gerät außerdem, welchen der beiden Bereiche „Vorhersage“ und „Berge“ Sie zuletzt genutzt haben und welcher Gipfel oder welche Route dort geöffnet war, damit die App beim nächsten Start dort weitermacht.",
      "en": "In the app, your device also remembers which of the two sections, “Forecast” or “Mountains”, you used last and which peak or route was open there, so the app picks up there at its next start.",
      "fr": "Dans l’application, votre appareil retient aussi laquelle des deux sections, « Prévisions » ou « Montagnes », vous avez utilisée en dernier, et quel sommet ou quel itinéraire y était ouvert, afin que l’application reprenne à cet endroit au prochain démarrage.",
      "es": "En la app, su dispositivo recuerda además cuál de las dos secciones, «Previsión» o «Montañas», usó por última vez y qué cumbre o ruta estaba abierta allí, para que la app continúe ahí en el próximo inicio.",
      "it": "Nell’app, il suo dispositivo ricorda inoltre quale delle due sezioni, «Previsioni» o «Montagne», ha usato per ultima e quale vetta o quale percorso vi era aperto, così l’app riprende da lì al prossimo avvio.",
      "nl": "In de app onthoudt uw apparaat bovendien welk van de twee onderdelen, „Verwachting” of „Bergen”, u het laatst gebruikte en welke top of route daar geopend was, zodat de app daar bij de volgende start verdergaat.",
      "pl": "W aplikacji urządzenie zapamiętuje ponadto, z której z dwóch części, „Prognoza” czy „Góry”, korzystali Państwo ostatnio oraz który szczyt lub która trasa była tam otwarta, aby aplikacja przy następnym uruchomieniu wróciła w to miejsce.",
      "cs": "V aplikaci si zařízení navíc pamatuje, kterou ze dvou částí, „Předpověď“ nebo „Hory“, jste použili naposledy a který vrchol nebo která trasa v ní byly otevřené, aby aplikace při příštím spuštění pokračovala tam.",
      "sl": "V aplikaciji si naprava zapomni tudi, katerega od obeh delov, »Napoved« ali »Gore«, ste uporabljali nazadnje ter kateri vrh ali katera pot je bila tam odprta, da aplikacija ob naslednjem zagonu nadaljuje tam.",
      "pt": "No app, o seu dispositivo guarda também qual das duas seções, “Previsão” ou “Montanhas”, você usou por último e qual pico ou rota estava aberto ali, para que o app continue dali na próxima abertura.",
      "ja": "アプリでは、「予報」と「山」のどちらの画面を最後に使ったか、そこでどの山やルートを開いていたかも端末に保存され、次回の起動時にそこから再開します。",
      "zh": "在应用中，您的设备还会记住您最后使用的是“预报”还是“山峰”这两个版块中的哪一个，以及当时打开的是哪座山峰或哪条路线，以便应用下次启动时从那里继续。",
      "ko": "앱에서는 “예보”와 “산” 두 화면 중 어느 쪽을 마지막으로 사용했는지, 그곳에서 어떤 산이나 경로가 열려 있었는지도 기기에 저장되어, 다음에 앱을 시작할 때 그곳에서 이어집니다."
    },
    "P": {
      "de": "Planen Sie eine Tour, während die Benachrichtigungen ausgeschaltet sind, bleibt auch der Plan nur auf Ihrem Telefon, im Speicher der App: Name, Koordinaten und Höhe des Gipfels und der Tag, bei einer Tour auf einer Route auch eine vereinfachte Kopie der Route (höchstens 150 Punkte) mit ihrem Namen und dem gewählten Tempo. Wir speichern ihn nicht, und Hinweise gibt es zu ihm nicht. Zeigt ihn das Widget „Nächste Tour“, stehen Name, Koordinaten und Höhe des Gipfels und der Tag in der Adresse seiner Anfrage und damit, wie bei jedem Aufruf, bis zu 30 Tage in den Server-Logfiles unseres Hosters (siehe „Hosting und Server-Logfiles“). Die App löscht ihn nach seinem Tag oder wenn Sie die Tour absagen, und sie behält höchstens 30 solche Pläne; löschen Sie die App, ist auch er gelöscht. Schalten Sie die Benachrichtigungen später ein, überträgt die App diese Pläne an unseren Server, und für sie gilt, was in diesem Abschnitt steht.",
      "en": "If you plan a hike while notifications are off, the plan too stays only on your phone, in the app’s storage: the peak’s name, coordinates and height and the day, and for a hike on a route also a simplified copy of the route (at most 150 points) with its name and the pace you chose. We do not store it, and there are no alerts for it. If the “Next hike” widget shows it, the peak’s name, coordinates and height and the day are part of the address of its request and so, as with every request, stay in our host’s server log files for up to 30 days (see “Hosting and server log files”). The app deletes it after its day or when you cancel the plan, and keeps at most 30 such plans; deleting the app deletes it as well. If you turn notifications on later, the app transfers these plans to our server, and what this section says applies to them.",
      "fr": "Si vous planifiez une randonnée alors que les notifications sont désactivées, le plan aussi reste uniquement sur votre téléphone, dans le stockage de l’application : le nom, les coordonnées et l’altitude du sommet ainsi que le jour et, pour une randonnée sur un itinéraire, une copie simplifiée de l’itinéraire (150 points au maximum) avec son nom et l’allure choisie. Nous ne l’enregistrons pas, et il ne donne lieu à aucune alerte. Si le widget « Prochaine randonnée » l’affiche, le nom, les coordonnées et l’altitude du sommet ainsi que le jour figurent dans l’adresse de sa requête et restent donc, comme pour toute requête, jusqu’à 30 jours dans les journaux du serveur de notre hébergeur (voir « Hébergement et journaux du serveur »). L’application le supprime après son jour ou lorsque vous annulez la sortie, et elle conserve au maximum 30 plans de ce type ; si vous supprimez l’application, il est supprimé lui aussi. Si vous activez les notifications plus tard, l’application transmet ces plans à notre serveur, et ce que dit cette section s’applique à eux.",
      "es": "Si planifica una excursión con las notificaciones desactivadas, también el plan se queda solo en su teléfono, en el almacenamiento de la app: el nombre, las coordenadas y la altitud de la cumbre y el día y, en una excursión por una ruta, una copia simplificada de la ruta (150 puntos como máximo) con su nombre y el ritmo elegido. No lo guardamos, y no hay avisos para él. Si el widget «Próxima excursión» lo muestra, el nombre, las coordenadas y la altitud de la cumbre y el día forman parte de la dirección de su petición y, como en toda petición, permanecen hasta 30 días en los registros del servidor de nuestro proveedor de alojamiento (véase «Alojamiento y registros del servidor»). La app lo borra después de su día o cuando usted cancela el plan, y conserva como máximo 30 planes de este tipo; si borra la app, también se borra. Si activa las notificaciones más adelante, la app transfiere estos planes a nuestro servidor, y se les aplica lo que dice esta sección.",
      "it": "Se pianifica un’escursione mentre le notifiche sono disattivate, anche il piano resta solo sul suo telefono, nella memoria dell’app: il nome, le coordinate e l’altitudine della vetta e il giorno e, per un’escursione su un percorso, una copia semplificata del percorso (al massimo 150 punti) con il suo nome e l’andatura scelta. Noi non lo salviamo, e non ci sono avvisi per esso. Se il widget «Prossima escursione» lo mostra, il nome, le coordinate e l’altitudine della vetta e il giorno fanno parte dell’indirizzo della sua richiesta e restano quindi, come per ogni richiesta, fino a 30 giorni nei file di log del server del nostro fornitore di hosting (si veda «Hosting e file di log del server»). L’app lo cancella dopo il suo giorno o quando annulla il piano, e conserva al massimo 30 piani di questo tipo; se elimina l’app, viene eliminato anch’esso. Se in seguito attiva le notifiche, l’app trasferisce questi piani al nostro server, e a essi si applica quanto dice questa sezione.",
      "nl": "Plant u een tocht terwijl de meldingen uit staan, dan blijft ook het plan alleen op uw telefoon, in de opslag van de app: de naam, de coördinaten en de hoogte van de top en de dag, en bij een tocht over een route ook een vereenvoudigde kopie van de route (hoogstens 150 punten) met haar naam en het gekozen tempo. Wij slaan het niet op, en er komen geen meldingen voor. Toont de widget „Volgende tocht” het plan, dan staan de naam, de coördinaten en de hoogte van de top en de dag in het adres van zijn verzoek en daarmee, zoals bij elk verzoek, tot 30 dagen in de serverlogbestanden van onze hoster (zie „Hosting en serverlogbestanden”). De app verwijdert het na zijn dag of wanneer u het plan annuleert, en bewaart hoogstens 30 van zulke plannen; verwijdert u de app, dan is ook dit plan verwijderd. Zet u de meldingen later aan, dan stuurt de app deze plannen naar onze server, en dan geldt voor hen wat in dit onderdeel staat.",
      "pl": "Jeśli planują Państwo wędrówkę przy wyłączonych powiadomieniach, również plan zostaje wyłącznie na Państwa telefonie, w pamięci aplikacji: nazwa, współrzędne i wysokość szczytu oraz dzień, a przy wędrówce po trasie także uproszczona kopia trasy (najwyżej 150 punktów) z jej nazwą i wybranym tempem. Nie zapisujemy go i nie ma dla niego powiadomień. Jeśli pokazuje go widżet „Następna wędrówka”, nazwa, współrzędne i wysokość szczytu oraz dzień znajdują się w adresie jego zapytania i tym samym, jak przy każdym zapytaniu, do 30 dni w logach serwera naszego dostawcy hostingu (zob. „Hosting i logi serwera”). Aplikacja usuwa go po jego dniu lub gdy anulują Państwo plan i przechowuje najwyżej 30 takich planów; jeśli usuną Państwo aplikację, zostanie usunięty także on. Jeśli później włączą Państwo powiadomienia, aplikacja przekaże te plany na nasz serwer i będzie się do nich stosować to, co mówi ta część.",
      "cs": "Naplánujete-li túru, když jsou oznámení vypnutá, zůstává i plán pouze ve vašem telefonu, v úložišti aplikace: název, souřadnice a výška vrcholu a den, u túry po trase také zjednodušená kopie trasy (nejvýše 150 bodů) s jejím názvem a zvoleným tempem. My jej neukládáme a upozornění k němu nejsou. Zobrazuje-li jej widget „Příští túra“, jsou název, souřadnice a výška vrcholu a den součástí adresy jeho požadavku, a tak jako u každého požadavku zůstávají až 30 dní v serverových logách našeho poskytovatele hostingu (viz „Hosting a serverové logy“). Aplikace jej smaže po jeho dni nebo když plán zrušíte, a uchovává nejvýše 30 takových plánů; smažete-li aplikaci, je smazán i on. Zapnete-li oznámení později, aplikace tyto plány přenese na náš server a platí pro ně to, co uvádí tento oddíl.",
      "sl": "Če turo načrtujete, ko so obvestila izklopljena, ostane tudi načrt samo na vašem telefonu, v shrambi aplikacije: ime, koordinate in višina vrha ter dan, pri turi po poti pa tudi poenostavljena kopija poti (največ 150 točk) z njenim imenom in izbranim tempom. Mi ga ne shranjujemo in zanj ni obvestil. Če ga prikazuje pripomoček »Naslednja tura«, so ime, koordinate in višina vrha ter dan del naslova njegove zahteve in tako, kot pri vsaki zahtevi, do 30 dni ostanejo v strežniških dnevnikih našega ponudnika gostovanja (glejte »Gostovanje in strežniški dnevniki«). Aplikacija ga izbriše po njegovem dnevu ali ko načrt prekličete, in hrani največ 30 takih načrtov; če izbrišete aplikacijo, je izbrisan tudi on. Če obvestila vklopite pozneje, aplikacija te načrte prenese na naš strežnik in zanje velja, kar piše v tem razdelku.",
      "pt": "Se você planeja uma trilha com as notificações desativadas, o plano também fica apenas no seu celular, no armazenamento do app: o nome, as coordenadas e a altitude do pico e o dia e, em uma trilha por uma rota, uma cópia simplificada da rota (no máximo 150 pontos) com o nome dela e o ritmo escolhido. Nós não o guardamos, e não há alertas para ele. Se o widget “Próxima trilha” o mostra, o nome, as coordenadas e a altitude do pico e o dia fazem parte do endereço da requisição dele e, como em toda requisição, ficam por até 30 dias nos arquivos de log do servidor do nosso provedor de hospedagem (veja “Hospedagem e arquivos de log do servidor”). O app o apaga depois do seu dia ou quando você cancela o plano, e guarda no máximo 30 planos desse tipo; se você apagar o app, ele também é apagado. Se você ativar as notificações mais tarde, o app transfere esses planos para o nosso servidor, e vale para eles o que esta seção diz.",
      "ja": "通知がオフのときに登山を計画すると、その計画もスマートフォンのアプリ内の保存領域にのみ残ります：山の名前、座標、標高と日付、ルート上の登山の場合はルートの簡略化したコピー（最大150点）とその名前、選んだペースです。当社はこの計画を保存せず、この計画についての通知もありません。「次の登山」ウィジェットがこの計画を表示する場合、山の名前、座標、標高と日付はウィジェットのリクエストのアドレスに含まれるため、すべてのリクエストと同じく、当社のホスティング事業者のサーバーログに最大30日間残ります（「ホスティングとサーバーログ」を参照）。アプリは計画日の翌日以降、または計画を取り消したときにこれを削除し、こうした計画は最大30件まで保持します。アプリを削除すると、この計画も削除されます。あとで通知をオンにすると、アプリはこれらの計画を当社のサーバーに送信し、以後はこのセクションの記載が適用されます。",
      "zh": "如果您在通知关闭时计划徒步，该计划也只保存在您的手机上、应用的存储空间中：山峰的名称、坐标和海拔以及日期；如果是沿路线的徒步，还有该路线的简化副本（最多 150 个点）及其名称和所选配速。我们不保存它，也不会为它发送提醒。如果“下次徒步”小组件显示该计划，山峰的名称、坐标和海拔以及日期会出现在其请求的地址中，因此与每一次请求一样，会在我们托管服务商的服务器日志中保留最多 30 天（见“托管和服务器日志”）。应用会在计划日期过后或您取消计划时将其删除，并且最多保留 30 个此类计划；删除应用时，它也会被删除。如果您之后开启通知，应用会把这些计划传送到我们的服务器，本节的内容即适用于它们。",
      "ko": "알림이 꺼진 상태에서 등산을 계획하면 그 계획도 휴대폰의 앱 저장 공간에만 남습니다: 산의 이름, 좌표, 고도와 날짜, 경로를 따라가는 등산이라면 경로의 간략한 사본(최대 150개 지점)과 그 이름, 선택한 속도입니다. 당사는 이 계획을 저장하지 않으며, 이 계획에 대한 알림도 없습니다. “다음 등산” 위젯이 이 계획을 표시하면 산의 이름, 좌표, 고도와 날짜가 위젯 요청의 주소에 포함되므로, 모든 요청과 마찬가지로 당사 호스팅 업체의 서버 로그에 최대 30일간 남습니다(“호스팅 및 서버 로그” 참조). 앱은 계획한 날이 지나거나 계획을 취소하면 이를 삭제하고, 이런 계획을 최대 30개까지만 보관합니다. 앱을 삭제하면 이 계획도 삭제됩니다. 나중에 알림을 켜면 앱이 이 계획들을 당사 서버로 전송하며, 그때부터는 이 항목의 내용이 적용됩니다."
    },
    "W": {
      "de": "Legen Sie ein Widget der App auf Ihren Startbildschirm, holt es seine Vorhersage in regelmäßigen Abständen selbst von unserem Server und nennt ihm dafür Sprache, Einheit und den gezeigten Ort: das Wetter-Widget den Namen der Stadt, das Widget „Nächste Tour“ Name, Koordinaten und Höhe des Gipfels und den Tag der geplanten Tour, auch wenn dieser Plan nur auf Ihrem Telefon liegt",
      "en": "If you put one of the app’s widgets on your home screen, it fetches its forecast from our server by itself at regular intervals and gives the server the language, the unit and the place it shows: the weather widget the name of the city, the “Next hike” widget the peak’s name, coordinates and height and the day of the planned hike, even when that plan is kept only on your phone",
      "fr": "Si vous placez un widget de l’application sur votre écran d’accueil, il récupère lui-même sa prévision auprès de notre serveur à intervalles réguliers et lui indique pour cela la langue, l’unité et le lieu affiché : le widget météo le nom de la ville, le widget « Prochaine randonnée » le nom, les coordonnées et l’altitude du sommet ainsi que le jour de la randonnée planifiée, même lorsque ce plan ne se trouve que sur votre téléphone",
      "es": "Si coloca un widget de la app en su pantalla de inicio, este obtiene por sí mismo su previsión de nuestro servidor a intervalos regulares y le indica para ello el idioma, la unidad y el lugar mostrado: el widget del tiempo el nombre de la ciudad, el widget «Próxima excursión» el nombre, las coordenadas y la altitud de la cumbre y el día de la excursión planificada, incluso cuando ese plan solo está en su teléfono",
      "it": "Se mette un widget dell’app sulla schermata Home, questo recupera da sé la propria previsione dal nostro server a intervalli regolari e gli indica a tal fine la lingua, l’unità e il luogo mostrato: il widget meteo il nome della città, il widget «Prossima escursione» il nome, le coordinate e l’altitudine della vetta e il giorno dell’escursione pianificata, anche quando quel piano si trova solo sul suo telefono",
      "nl": "Zet u een widget van de app op uw beginscherm, dan haalt die zijn verwachting met regelmatige tussenpozen zelf bij onze server op en geeft daarvoor de taal, de eenheid en de getoonde plaats door: de weerwidget de naam van de stad, de widget „Volgende tocht” de naam, de coördinaten en de hoogte van de top en de dag van de geplande tocht, ook wanneer dat plan alleen op uw telefoon staat",
      "pl": "Jeśli umieszczą Państwo widżet aplikacji na ekranie głównym, sam pobiera on w regularnych odstępach swoją prognozę z naszego serwera i podaje mu w tym celu język, jednostkę i pokazywane miejsce: widżet pogody nazwę miasta, widżet „Następna wędrówka” nazwę, współrzędne i wysokość szczytu oraz dzień planowanej wędrówki, także wtedy, gdy ten plan znajduje się tylko na Państwa telefonie",
      "cs": "Umístíte-li widget aplikace na domovskou obrazovku, načítá si svou předpověď v pravidelných intervalech sám z našeho serveru a sděluje mu k tomu jazyk, jednotku a zobrazené místo: widget počasí název města, widget „Příští túra“ název, souřadnice a výšku vrcholu a den plánované túry, i když je tento plán uložen jen ve vašem telefonu",
      "sl": "Če na začetni zaslon postavite pripomoček aplikacije, si ta svojo napoved v rednih presledkih sam prenese z našega strežnika in mu za to sporoči jezik, enoto in prikazani kraj: vremenski pripomoček ime mesta, pripomoček »Naslednja tura« ime, koordinate in višino vrha ter dan načrtovane ture, tudi kadar je ta načrt samo na vašem telefonu",
      "pt": "Se você coloca um widget do app na tela inicial, ele busca sozinho a sua previsão no nosso servidor em intervalos regulares e informa para isso o idioma, a unidade e o lugar mostrado: o widget do tempo o nome da cidade, o widget “Próxima trilha” o nome, as coordenadas e a altitude do pico e o dia da trilha planejada, mesmo quando esse plano está apenas no seu celular",
      "ja": "アプリのウィジェットをホーム画面に置くと、ウィジェットは定期的に自ら当社のサーバーから予報を取得し、そのために言語、単位、表示する場所を伝えます。天気ウィジェットは都市名を、「次の登山」ウィジェットは山の名前、座標、標高と計画した登山の日付を伝えます。その計画がスマートフォンにのみ保存されている場合も同じです",
      "zh": "如果您把应用的小组件放到主屏幕上，它会定期自行从我们的服务器获取预报，并为此告知语言、单位和所显示的地点：天气小组件告知城市名称，“下次徒步”小组件告知山峰的名称、坐标和海拔以及计划徒步的日期，即使该计划只保存在您的手机上也是如此",
      "ko": "앱의 위젯을 홈 화면에 두면 위젯이 일정한 간격으로 직접 당사 서버에서 예보를 가져오며, 이를 위해 언어, 단위, 표시하는 장소를 알립니다: 날씨 위젯은 도시 이름을, “다음 등산” 위젯은 산의 이름, 좌표, 고도와 계획한 등산 날짜를 알리며, 그 계획이 휴대폰에만 있는 경우에도 같습니다"
    }
  }
  for (const lang of CODES) {
    const s = render(h(PrivacyBody, { lang })).split('<section').slice(1).map(plain)
    assert.ok(s[1].includes(NEW.L[lang]), `${lang}: the section used last, among what stays on the device`)
    assert.ok(s[7].includes(NEW.P[lang]), `${lang}: a hike planned without notifications, under notifications`)
    assert.ok(s[6].includes(NEW.W[lang]), `${lang}: the widgets, under our own server`)
  }
  const de = render(h(PrivacyBody, { lang: 'de' })).split('<section').slice(1).map(plain)
  assert.ok(de[1].includes(`mit dem Gipfelfenster der zuletzt angesehenen Vorhersage. ${NEW.L.de} Die zuletzt angesehene Vorhersage wird zwischengespeichert, damit die App auch offline funktioniert.`))
  assert.ok(de[7].trimEnd().endsWith(`Rechtsgrundlage ist die Bereitstellung des von Ihnen eingeschalteten Dienstes (Art. 6 Abs. 1 lit. b DSGVO). ${NEW.P.de}`))
  assert.ok(de[6].includes(`Die genaue Position Ihres Geräts verlässt das Gerät dabei nicht. ${NEW.W.de}`))
})

// 2026-12-10, the check against Austrian consumer law (owner: "no clause may exclude liability for intent, gross
// negligence or personal injury. Replace blanket 'no warranty / as is' with wording that keeps statutory consumer
// rights while making clear forecasts can be wrong. Add a short clause on changing or discontinuing the free
// service"; privacy "complete per Art. 13 GDPR"). German first; the twelve translations follow on the owner's go,
// and until then the section count of the German /terms is one ahead of theirs (the first test above says so).
test('/terms German: no blanket "as is" or "ohne Gewähr"; the service described, the warranty kept, and the clause on changing or ending the service, word for word', () => {
  const text = plain(render(h(TermsBody, { lang: 'de' })))
  for (const gone of ['wie besehen', 'ohne Gewähr', 'keine Gewähr', 'keine Gewährleistung', 'ausschließlich deren Betreiber']) assert.ok(!text.includes(gone), gone)
  for (const sentence of [
    'Kostenloser Dienst in Entwicklung',
    'MetaBlend ist kostenlos und befindet sich in aktiver Entwicklung. Der Dienst fasst Wettervorhersagen verschiedener Quellen zusammen. Vorhersagen können falsch sein, und Funktionen können sich ändern oder zeitweise ausfallen. Eine bestimmte Genauigkeit, eine ununterbrochene Verfügbarkeit oder die Eignung für einen bestimmten Zweck sagen wir nicht zu. Die gesetzliche Gewährleistung (§ 9 KSchG) und die Haftung nach dem Abschnitt „Haftungsausschluss“ schließen diese Bedingungen nicht aus.',
    'Änderung und Einstellung des Dienstes',
    'Weil MetaBlend kostenlos ist, besteht kein Anspruch darauf, dass der Dienst oder einzelne Funktionen auf Dauer angeboten werden. Wir können Funktionen und Datenquellen ändern, einschränken oder entfernen und den Dienst ganz einstellen, zum Beispiel wenn eine Datenquelle wegfällt oder ihre Bedingungen ändert, aus technischen oder rechtlichen Gründen oder wenn der Betrieb nicht mehr zu leisten ist. Eine geplante Einstellung kündigen wir nach Möglichkeit vorab auf der Website an. Was auf Ihrem Gerät gespeichert ist, bleibt dort; für die bei uns gespeicherten Daten gilt die Datenschutzerklärung.',
    'Ändern sie sich inhaltlich, erscheint der Hinweis auf die Nutzungsbedingungen erneut, und in der App bestätigen Sie die neue Fassung mit „Weiter“.',
    'Zuletzt aktualisiert Dezember 2026',
  ]) assert.ok(text.includes(sentence), sentence)
})

test('/privacy German: what Art. 13 GDPR asks beyond the sections that stood: bases for the providers, the right to object on its own, no duty to provide data, no automated decisions, the caches, word for word', () => {
  const text = plain(render(h(PrivacyBody, { lang: 'de' })))
  for (const gone of ['keine Rechtsberatung', 'Dies ist eine Zusammenfassung']) assert.ok(!text.includes(gone), gone)
  for (const sentence of [
    'Diese Erklärung sagt Ihnen in einfacher Sprache, welche Daten das sind, wozu wir sie verarbeiten und welche Rechte Sie haben (Art. 13 DSGVO).',
    // the providers' own pages, read on 10 December 2026 (owner: "look them up on the providers' own pages ... Write them in with the source")
    'Die Logfiles werden nur für begrenzte Zeit gespeichert und danach gelöscht: nach den Angaben von Vercel je nach Tarif nach einem Tag bis 30 Tagen, bei uns nach bis zu 30 Tagen.',
    'Mit Plausible besteht ein Auftragsverarbeitungsvertrag; er gilt mit der Nutzung des Dienstes. Plausible verarbeitet und speichert die Besuchsdaten in der EU (Deutschland und Finnland) und bewahrt die Statistik auf, solange unser Konto dort besteht. Der Auswertungszeitraum beträgt bei Vercel Web Analytics 12 Monate und bei Vercel Speed Insights bis zu 30 Tage.',
    'Die Kacheln von OpenStreetMap liefert die OpenStreetMap Foundation (Cambridge, Vereinigtes Königreich) über ein weltweites Netz von Zwischenspeichern aus; für das Vereinigte Königreich besteht ein Angemessenheitsbeschluss der EU-Kommission (Art. 45 DSGVO). OpenTopoMap wird in Deutschland betrieben',
    'Anbieter ist die MeteoLab Inc. mit Sitz in den USA; Ihr Browser wendet sich nur dorthin, wenn Sie die Radarkarte öffnen',
    'Mit Supabase besteht ein Auftragsverarbeitungsvertrag; er ist Bestandteil der Nutzungsbedingungen von Supabase und schließt die Standardvertragsklauseln der EU-Kommission ein, falls Daten außerhalb der EU verarbeitet werden (Art. 46 Abs. 2 lit. c DSGVO).',
    // § 165 Abs. 3 TKG 2021 (owner, 2026-12-10: "add the basis for what the app/site stores on the device")
    'In der App behält Ihr Gerät außerdem die Textgröße Ihres Telefons, damit die Seiten sofort in dieser Größe erscheinen. Ihr Gerät merkt sich auch, ob der Abschnitt mit den Quellen aufgeklappt ist, und bei Ortsnamen, die es mehrfach oder in mehreren Sprachen gibt, welcher Ort gemeint war.',
    'Rechtsgrundlage für diese Speicherung auf Ihrem Gerät ist § 165 Abs. 3 TKG 2021: Sie ist unbedingt erforderlich, damit wir die von Ihnen gewünschten Funktionen bereitstellen können, also Ihre Einstellungen und Ihre gespeicherten Orte, Gipfel, Routen und Touren behalten, dort weitermachen, wo Sie waren, und die zuletzt angesehene Vorhersage ohne Netz zeigen. Eine Einwilligung ist dafür nicht nötig.',
    'In der App zählt Ihr Gerät außerdem, wie oft Sie eine Stadt geöffnet haben. Danach richten sich der Zeitpunkt, ab dem die App Benachrichtigungen anbietet (ab der dritten angesehenen Vorhersage), die vorgeschlagene Heimatstadt und die Städte, die ein Widget zur Auswahl stellt. Lehnen Sie das Angebot ab, merkt sich Ihr Gerät das und fragt nicht erneut. Beides verlässt Ihr Gerät nicht.',
    'Lawinenlageberichte der europäischen Lawinenwarndienste (EAWS, avalanche.report) und amtliche Wetterwarnungen (MeteoAlarm): unser Server ruft sie nach Tag und Land ab und sendet dabei keine Angaben über Sie oder den gesuchten Ort',
    'Rechtsgrundlage: Vorhersagen, Gipfelsuche und „In meiner Nähe“ fragen Sie selbst an, und unser Server holt dafür die Daten bei den genannten Anbietern (Art. 6 Abs. 1 lit. b DSGVO). Die Wetteranbieter, Photon, OpenStreetMap und Overpass erhalten dabei nur das oben Genannte von unserem Server, also weder Ihre IP-Adresse noch eine Kennung Ihres Geräts. Kartenkacheln und das Regenradar lädt Ihr Browser direkt bei OpenStreetMap, OpenTopoMap und RainViewer; Rechtsgrundlage dafür ist unser berechtigtes Interesse, Karten anzuzeigen, ohne eigene Kartenserver zu betreiben (Art. 6 Abs. 1 lit. f DSGVO).',
    'Zwischenspeicher ohne Bezug zu einzelnen Personen bleiben je nach Art länger: die zuletzt berechnete Antwort je Ort einen Tag, die Antworten der Gipfelsuche mit dem eingegebenen Suchtext 30 Tage, Routenlisten 60 Tage, Klimawerte je Ort 400 Tage, die Höhendaten von Routen ohne Frist. Zähler und Protokolle unserer eigenen Aufgaben, ohne Angaben über Besucherinnen und Besucher, bleiben bis zu 90 Tage.',
    'Widerspruchsrecht: Wo wir Daten auf Grundlage unseres berechtigten Interesses verarbeiten (Art. 6 Abs. 1 lit. f DSGVO: Hosting und Logfiles, Analyse, Schutz vor Missbrauch, Fehlerprotokoll, Wetter-Feedback, Karten), können Sie dieser Verarbeitung jederzeit aus Gründen widersprechen, die sich aus Ihrer besonderen Situation ergeben (Art. 21 DSGVO). Eine erteilte Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen. Sie sind weder gesetzlich noch vertraglich verpflichtet, uns Daten bereitzustellen; ohne die jeweiligen Angaben funktioniert nur das nicht, was sie braucht, zum Beispiel Benachrichtigungen ohne den Push-Token. Eine automatisierte Entscheidungsfindung einschließlich Profiling findet nicht statt.',
    'Zuletzt aktualisiert Dezember 2026',
  ]) assert.ok(text.includes(sentence), sentence)
})

// the periods the German notice names for the caches are the cleanup job's own
test('/privacy German: the cache periods are the ones the cleanup job and the place search run with', () => {
  // source-match-ok: the periods live in the job's source as numbers; no render shows them
  const job = fs.readFileSync(path.join(ROOT, 'app/api/cleanup/route.js'), 'utf8')
  assert.match(job, /from\('route_cache'\)\.delete\(\)\.lt\('fetched_at', new Date\(Date\.now\(\) - 60 \* 86_400_000\)/)
  assert.match(job, /from\('place_climate'\)\.delete\(\)\.lt\('fetched_at', new Date\(Date\.now\(\) - 400 \* 86_400_000\)/)
  assert.match(job, /from\('last_answers'\)\.delete\(\)\.lt\('made_at', daysAgo\(1\)\)/)
  assert.match(job, /from\('open_meteo_calls'\)\.delete\(\)\.lt\('day', new Date\(Date\.now\(\) - 90 \* 86_400_000\)/)
  assert.doesNotMatch(job, /route_heights/, 'route heights have no end date, as the notice says')
  assert.match(fs.readFileSync(path.join(ROOT, 'lib/hike/nominatim.js'), 'utf8'), /export const CACHE_DAYS = 30\b/)
})

// The twelve translations of the changes of 10 December 2026 carry the German's facts: the same paragraphs of law,
// the same periods, the same names. A translation that drops a period or a provider would be narrower than the
// original, one that adds none of them wider.
test('the translations of the December 2026 changes name the same law, periods and providers as the German, in all 13 languages', async () => {
  const { t, loadLanguage } = await import('./i18n.js')
  const sections = html => html.split('<section').slice(1).map(plain)
  for (const lang of CODES) {
    await loadLanguage(lang)
    const terms = render(h(TermsBody, { lang })), privacy = sections(render(h(PrivacyBody, { lang })))
    const ts = sections(terms)
    assert.equal(ts.length, 8, `${lang}: /terms sections`)
    assert.ok(ts[1].includes('§ 9 KSchG'), `${lang}: the warranty sentence names § 9 KSchG`)
    assert.ok(ts.at(-1).split('<footer')[0].includes(t(lang, 'termsNoticeContinue')), `${lang}: a changed version is confirmed with the button's own word`)
    assert.equal(privacy.length, 13, `${lang}: /privacy sections`) // with the Discord server's, the tenth
    const [, device, , , hosting, analytics, third, , , , retention, rights] = privacy
    assert.ok(device.includes('165') && device.includes('TKG 2021'), `${lang}: device storage`) // the order differs by language
    assert.match(device, /3/, `${lang}: the offer from the third forecast`)
    assert.match(hosting, /30/, `${lang}: log files up to 30 days`)
    assert.match(analytics, /12[^]*30/, `${lang}: 12 months and 30 days`)
    for (const name of ['avalanche.report', 'MeteoAlarm', 'OpenStreetMap Foundation', 'MeteoLab Inc.', 'Supabase', 'Photon', 'Overpass']) assert.ok(third.includes(name), `${lang}: ${name}`)
    assert.match(third, /Cambridge|ケンブリッジ|剑桥|케임브리지/, `${lang}: the foundation's seat, in the language's own script`)
    assert.match(third, /45/, `${lang}: Art. 45 for the United Kingdom`)
    assert.match(third, /46/, `${lang}: Art. 46 for Supabase`)
    assert.match(retention.slice(-700), /30[^]*60[^]*400[^]*90/, `${lang}: the caches' periods, in the German's order`)
    assert.match(rights, /77[^]*24[^]*21/, `${lang}: Art. 77, § 24 DSG, Art. 21`)
    assert.ok(rights.includes('DSG'), `${lang}: the Austrian act by its name`)
  }
  const imprint = render(h(Impressum))
  for (const lang of CODES) {
    const article = imprint.match(new RegExp(`<article[^>]*lang="${lang}"[^>]*>[^]*?</article>`))?.[0] ?? ''
    assert.equal(article.split('Rene Kostmann').length - 1, 2, `${lang}: the operator and the ownership line`)
  }
})

// Apple is not on the Data Privacy Framework list (looked up on 2026-12-11; Vercel Inc. and Google LLC are) and names
// standard contractual clauses in its own privacy policy. Until then the notice said both were certified.
test('/privacy in all 13 languages: the transfer to Google rests on the adequacy decision, Apple on standard contractual clauses', () => {
  for (const lang of CODES) {
    const item = [...render(h(PrivacyBody, { lang })).matchAll(/<li>(.*?)<\/li>/gs)].map(m => plain(m[1])).find(x => x.includes('APNs'))
    assert.ok(item, `${lang}: the push services' item`)
    assert.match(item, /45[^]*46/, `${lang}: Art. 45 for Google, then Art. 46 for Apple`)
    assert.equal(item.split('Apple').length - 1, 2, `${lang}: Apple once for the delivery, once for its own basis`)
    assert.equal(item.split('Googl').length - 1, 3, `${lang}: Google for the delivery, its certification, and the transfer to it`) // the stem: Slovenian declines the name
  }
  const de = [...render(h(PrivacyBody, { lang: 'de' })).matchAll(/<li>(.*?)<\/li>/gs)].map(m => plain(m[1])).find(x => x.includes('APNs'))
  assert.equal(de, "Apple (APNs) und Google (FCM) stellen Benachrichtigungen zu und erhalten dafür den Push-Token Ihres Telefons und den Text des Hinweises, beide in den USA; Google ist nach dem EU-US Data Privacy Framework zertifiziert, die Übermittlung an Google stützt sich auf den Angemessenheitsbeschluss der EU-Kommission (Art. 45 DSGVO); Apple ist dort nicht gelistet und stützt seine Übermittlungen nach eigenen Angaben auf Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO)")
})

// The Discord server (owner, 2026-12-11). The German is the original, word for word. What it says of the bot holds
// only with the bot as docs/discord-server.md describes it: change the server or the bot, change this text first.
const DISCORD_DE = {
  paragraphs: [
    'Wir betreiben auf Discord einen Server für Neuigkeiten und Fragen zu MetaBlend. Die Teilnahme ist freiwillig; Website und App funktionieren ohne Discord. Für die Daten, die Discord selbst über Ihr Konto und Ihre Nutzung erhebt, ist für Personen im Europäischen Wirtschaftsraum die Discord Netherlands BV verantwortlich; dafür gilt die Datenschutzerklärung von Discord. Discord verarbeitet Daten auch in den USA und stützt sich dafür nach eigenen Angaben auf Standardvertragsklauseln und auf das EU-US Data Privacy Framework.',
    'Was Sie in den öffentlichen Kanälen schreiben, sehen die anderen Mitglieder zusammen mit Ihrem Anzeigenamen. Wir und die Moderatoren können dort Beiträge und Mitglieder entfernen, die gegen die Regeln des Servers verstoßen; Discords automatische Moderation meldet auffällige Beiträge an uns. Die Moderatoren sehen nur die öffentlichen Kanäle. Tickets, ihre Mitschriften, Meldungen und das Protokoll sehen nur wir selbst.',
    'Auf dem Server arbeitet ein eigener Bot von MetaBlend. Er läuft auf unserem eigenen Rechner in Österreich. Nachrichten wertet er nur in Ticket-Kanälen aus, und nur in dem Moment, in dem ein Ticket geschlossen wird. Er verarbeitet Folgendes:',
    'Rechtsgrundlage ist unser berechtigtes Interesse, Fragen zu beantworten und den Server geordnet und sicher zu betreiben (Art. 6 Abs. 1 lit. f DSGVO). Möchten Sie die Mitschriften Ihrer Tickets oder Einträge zu Ihrer Person früher gelöscht haben, schreiben Sie an info@metablend.app.',
  ],
  items: [
    'Support-Tickets: Öffnen Sie ein Ticket, entsteht ein privater Kanal, den nur Sie und wir sehen. Beim Schließen speichert der Bot den Verlauf als Textdatei (Zeit, Anzeigename, Text und die Namen angehängter Dateien, nicht die Dateien selbst) in einem Kanal, den nur wir sehen, und löscht den Ticket-Kanal. Die Textdatei und eine Zeile dazu, wer das Ticket wann geöffnet und geschlossen hat und worum es ging, werden nach 90 Tagen automatisch gelöscht, auf Ihren Wunsch früher. Auf unserem Rechner merkt sich der Bot zu einem Ticket nur den Kanal, Ihre Discord-Kennung, das Thema und die Zeitpunkte; diesen Eintrag löscht er spätestens 25 Stunden nach dem Schließen',
    'Meldungen: Mit dem Befehl /report schicken Sie den Link zu einem Beitrag und, wenn Sie möchten, eine Begründung an uns. Wir sehen, wer gemeldet hat; die Moderatoren und die anderen Mitglieder sehen es nicht',
    'Wetterbefehle: Bei /weather, /peak und /compare fragt der Bot den eingegebenen Ort bei metablend.app ab, ohne Ihre Discord-Kennung und ohne Ihre IP-Adresse',
    'Hinweise auf neue Versionen: Schalten Sie die Rolle dafür ein, erwähnt der Server Sie bei neuen Versionen. Sie können sie jederzeit wieder ausschalten',
    'Protokoll: In einem Kanal, den nur wir sehen, hält der Bot fest, wer ein Ticket geöffnet oder geschlossen hat, wer die Rolle für Hinweise ein- oder ausgeschaltet hat, wer eine Begrenzung erreicht hat (zum Beispiel drei Tickets pro Tag) und wer welchen Moderationsbefehl ausgeführt hat. Die Einträge des Protokolls und alle Meldungen werden nach 90 Tagen gelöscht',
  ],
}

test('/privacy German: the section on the Discord server, word for word', () => {
  const sec = section(render(h(PrivacyBody, { lang: 'de' })), 'Unser Discord-Server')
  assert.deepEqual(paragraphs(sec), DISCORD_DE.paragraphs)
  assert.deepEqual([...sec.matchAll(/<li>(.*?)<\/li>/gs)].map(m => plain(m[1])), DISCORD_DE.items)
  assert.match(sec, /<a href="https:\/\/discord\.com\/privacy"[^>]*>Datenschutzerklärung von Discord<\/a>/)
})

test('/privacy in all 13 languages: the Discord section stands after the tester sign-up and before the retention section, with the same facts', () => {
  const titles = new Set()
  for (const lang of CODES) {
    const html = render(h(PrivacyBody, { lang }))
    const all = headings(html)
    assert.equal(all.length, 13, `${lang}: thirteen sections`)
    const sec = section(html, all[9])
    titles.add(all[9])
    assert.match(all[9], /Discord/, `${lang}: the tenth section is the Discord one`)
    assert.match(plain(section(html, all[8])), /Google Play/, `${lang}: it follows the tester sign-up`)
    assert.equal(paragraphs(sec).length, 4, `${lang}: four paragraphs`)
    assert.equal([...sec.matchAll(/<li>/g)].length, 5, `${lang}: five things the bot processes`)
    assert.match(sec, /<a href="https:\/\/discord\.com\/privacy"/, `${lang}: Discord's own policy is linked`)
    const text = plain(sec)
    for (const fact of ['Discord Netherlands BV', 'EU-US Data Privacy Framework', '/report', '/weather', '/peak', '/compare', 'metablend.app', 'info@metablend.app']) assert.ok(text.includes(fact), `${lang}: ${fact}`)
    assert.equal((text.match(/90/g) ?? []).length, 2, `${lang}: 90 days twice, for the transcripts and for the log and reports`)
    assert.equal((text.match(/25/g) ?? []).length, 1, `${lang}: 25 hours at the latest for the ticket's entry`)
    assert.doesNotMatch(text, /24/, `${lang}: not "24 hours after closing": the bot deletes the entry at the first hourly check 24 hours after the ticket was opened, so 25 hours after closing is the bound`)
  }
  assert.equal(titles.size, 13, 'every language has its own title')
})

// 2026-12-14: what happens to a route's points (owner, 2026-12-12, from the legal audit). The notice said "routes stay
// on your phone" and gave Open-Meteo "the place's coordinates". Opening a route sends its points to our server, which
// works out the weather along it and asks Open-Meteo for points along the way; a saved route without heights is sent
// at a start until it has them. Since the same deploy the server keeps nothing of a saved route
// (lib/route-heights-keeps-nothing.test.js). The German is the original, and every language is pinned word for word.
const ROUTES = {
  "de": {
    "om": "erhält von unserem Server die Koordinaten des Ortes, bei einer Route die Koordinaten von Punkten entlang der Strecke.",
    "own": "Öffnen Sie eine Route, in der App auch eine gespeicherte oder aus einer GPX-Datei importierte, sendet Ihr Gerät die Punkte der Strecke mit dem gewählten Tag, dem Tempo und einer gewählten Startzeit an unseren Server. Er berechnet daraus das Wetter entlang der Route und die Gehzeiten. Die Strecke speichert er dabei nicht; die Antworten des Höhen- und Wetterdienstes zu den abgefragten Punkten bleiben bis zu einem Tag in einem Zwischenspeicher. Fehlen einer in der App gespeicherten Route die Höhen, sendet die App ihre Punkte beim Start an unseren Server, bis er die Höhen ergänzt hat",
    "kept": "Gespeichert werden Routen nur auf Ihrem Telefon;"
  },
  "en": {
    "om": "receives the place’s coordinates from our server, and for a route the coordinates of points along it.",
    "own": "When you open a route, in the app also one you saved or imported from a GPX file, your device sends the points of the route with the chosen day, the pace and a chosen start time to our server. The server works out the weather along the route and the walking times from them. It does not store the route in doing so; the answers of the height and weather service for the points asked stay in a temporary cache for up to a day. If a route saved in the app has no heights, the app sends its points to our server at a start until the server has added the heights",
    "kept": "Routes are stored only on your phone;"
  },
  "fr": {
    "om": "reçoit de notre serveur les coordonnées du lieu et, pour un itinéraire, celles de points le long du parcours.",
    "own": "Lorsque vous ouvrez un itinéraire, dans l’application aussi un itinéraire enregistré ou importé depuis un fichier GPX, votre appareil envoie à notre serveur les points du parcours avec le jour choisi, l’allure et une heure de départ choisie. Le serveur en calcule la météo le long de l’itinéraire et les temps de marche. Il n’enregistre pas le parcours à cette occasion ; les réponses du service d’altitude et de météo pour les points demandés restent jusqu’à un jour dans un cache temporaire. Si un itinéraire enregistré dans l’application n’a pas d’altitudes, l’application envoie ses points à notre serveur au démarrage, jusqu’à ce que le serveur ait ajouté les altitudes",
    "kept": "Les itinéraires ne sont enregistrés que sur votre téléphone ;"
  },
  "es": {
    "om": "recibe de nuestro servidor las coordenadas del lugar y, en una ruta, las de puntos a lo largo del recorrido.",
    "own": "Al abrir una ruta, en la app también una guardada o importada de un archivo GPX, su dispositivo envía a nuestro servidor los puntos del recorrido con el día elegido, el ritmo y una hora de salida elegida. El servidor calcula con ellos el tiempo a lo largo de la ruta y los tiempos de marcha. Al hacerlo no guarda el recorrido; las respuestas del servicio de altitud y del tiempo para los puntos consultados permanecen hasta un día en una memoria temporal. Si a una ruta guardada en la app le faltan las altitudes, la app envía sus puntos a nuestro servidor al iniciarse, hasta que el servidor las haya añadido",
    "kept": "Las rutas solo se guardan en su teléfono;"
  },
  "it": {
    "om": "riceve dal nostro server le coordinate del luogo e, per un percorso, quelle di punti lungo il tracciato.",
    "own": "Quando apre un percorso, nell’app anche uno salvato o importato da un file GPX, il suo dispositivo invia al nostro server i punti del tracciato con il giorno scelto, il passo e un orario di partenza scelto. Il server ne calcola il meteo lungo il percorso e i tempi di cammino. Nel farlo non salva il tracciato; le risposte del servizio di altitudine e meteo per i punti richiesti restano fino a un giorno in una memoria temporanea. Se a un percorso salvato nell’app mancano le altitudini, l’app invia i suoi punti al nostro server all’avvio, finché il server non le ha aggiunte",
    "kept": "I percorsi vengono salvati solo sul suo telefono;"
  },
  "nl": {
    "om": "ontvangt van onze server de coördinaten van de plaats en bij een route die van punten langs het traject.",
    "own": "Opent u een route, in de app ook een opgeslagen of uit een GPX-bestand geïmporteerde route, dan stuurt uw apparaat de punten van het traject met de gekozen dag, het tempo en een gekozen starttijd naar onze server. De server berekent daaruit het weer langs de route en de looptijden. Het traject slaat hij daarbij niet op; de antwoorden van de hoogte- en weerdienst voor de opgevraagde punten blijven tot een dag in een tijdelijke opslag. Ontbreken bij een in de app opgeslagen route de hoogtes, dan stuurt de app de punten ervan bij het starten naar onze server, totdat de server de hoogtes heeft aangevuld",
    "kept": "Routes worden alleen op uw telefoon opgeslagen;"
  },
  "pl": {
    "om": "otrzymuje od naszego serwera współrzędne miejsca, a przy trasie współrzędne punktów wzdłuż niej.",
    "own": "Gdy otwierają Państwo trasę, w aplikacji także zapisaną lub zaimportowaną z pliku GPX, Państwa urządzenie wysyła do naszego serwera punkty trasy wraz z wybranym dniem, tempem i wybraną godziną startu. Serwer oblicza na ich podstawie pogodę wzdłuż trasy i czasy przejścia. Trasy przy tym nie zapisuje; odpowiedzi usługi wysokości i pogody dla odpytanych punktów pozostają do jednego dnia w pamięci tymczasowej. Jeśli trasie zapisanej w aplikacji brakuje wysokości, aplikacja wysyła jej punkty do naszego serwera przy uruchomieniu, dopóki serwer ich nie uzupełni",
    "kept": "Trasy są zapisywane tylko na Państwa telefonie;"
  },
  "cs": {
    "om": "dostává od našeho serveru souřadnice místa a u trasy souřadnice bodů podél ní.",
    "own": "Otevřete-li trasu, v aplikaci i uloženou nebo importovanou ze souboru GPX, odešle vaše zařízení našemu serveru body trasy spolu se zvoleným dnem, tempem a zvoleným časem startu. Server z nich vypočítá počasí podél trasy a časy chůze. Trasu při tom neukládá; odpovědi služby pro výšky a počasí k dotazovaným bodům zůstávají až jeden den v dočasné paměti. Chybějí-li trase uložené v aplikaci výšky, odesílá aplikace její body našemu serveru při spuštění, dokud je server nedoplní",
    "kept": "Trasy se ukládají jen ve vašem telefonu;"
  },
  "sl": {
    "om": "od našega strežnika prejme koordinate kraja, pri poti pa koordinate točk vzdolž nje.",
    "own": "Ko odprete pot, v aplikaciji tudi shranjeno ali uvoženo iz datoteke GPX, vaša naprava pošlje našemu strežniku točke poti z izbranim dnem, tempom in izbranim časom začetka. Strežnik iz njih izračuna vreme vzdolž poti in čase hoje. Poti pri tem ne shrani; odgovori storitve za višine in vreme za poizvedovane točke ostanejo do enega dne v začasnem pomnilniku. Če poti, shranjeni v aplikaciji, manjkajo višine, aplikacija ob zagonu pošilja njene točke našemu strežniku, dokler jih strežnik ne dopolni",
    "kept": "Poti se shranjujejo samo na vašem telefonu;"
  },
  "pt": {
    "om": "recebe do nosso servidor as coordenadas do lugar e, em uma rota, as de pontos ao longo do trajeto.",
    "own": "Quando você abre uma rota, no app também uma rota salva ou importada de um arquivo GPX, seu aparelho envia ao nosso servidor os pontos do trajeto com o dia escolhido, o ritmo e um horário de partida escolhido. O servidor calcula com eles o tempo ao longo da rota e os tempos de caminhada. Ao fazer isso, ele não guarda o trajeto; as respostas do serviço de altitude e de previsão para os pontos consultados ficam até um dia em um cache temporário. Se uma rota salva no app não tem altitudes, o app envia os pontos dela ao nosso servidor ao iniciar, até que o servidor as tenha acrescentado",
    "kept": "As rotas são guardadas apenas no seu celular;"
  },
  "ja": {
    "om": "当社のサーバーから場所の座標を、ルートの場合は経路上の地点の座標を受け取ります。",
    "own": "ルートを開くと（アプリでは保存したルートやGPXファイルから読み込んだルートも含みます）、お使いの端末は経路の地点を、選択した日付、ペース、選択した出発時刻とともに当社のサーバーに送信します。サーバーはそこからルート沿いの天気と歩行時間を計算します。その際、サーバーは経路を保存しません。問い合わせた地点についての標高・気象サービスの回答は、最長1日、一時的なキャッシュに残ります。アプリに保存したルートに標高がない場合、サーバーが標高を補うまで、アプリは起動時にその地点を当社のサーバーに送信します",
    "kept": "ルートはスマートフォンにのみ保存されます。"
  },
  "zh": {
    "om": "从我们的服务器接收地点的坐标；对于路线，则接收沿途若干点的坐标。",
    "own": "当您打开一条路线时（在应用中也包括已保存的路线或从 GPX 文件导入的路线），您的设备会把路线上的各点连同所选日期、配速和所选出发时间发送到我们的服务器。服务器据此计算沿途天气和行走时间。在此过程中，服务器不保存该路线；海拔和天气服务针对所查询各点的回答最多在临时缓存中保留一天。如果应用中保存的路线没有海拔数据，应用会在启动时把该路线的各点发送到我们的服务器，直到服务器补全海拔为止",
    "kept": "路线只保存在您的手机上；"
  },
  "ko": {
    "om": "자체 서버로부터 장소의 좌표를, 경로의 경우 경로상 지점들의 좌표를 받습니다.",
    "own": "경로를 열면(앱에서는 저장한 경로나 GPX 파일에서 가져온 경로도 포함) 기기가 경로의 지점들을 선택한 날짜, 페이스, 선택한 출발 시각과 함께 당사 서버로 보냅니다. 서버는 이를 바탕으로 경로상의 날씨와 보행 시간을 계산합니다. 이때 서버는 경로를 저장하지 않으며, 조회한 지점에 대한 고도 및 날씨 서비스의 응답은 최대 하루 동안 임시 캐시에 남습니다. 앱에 저장한 경로에 고도가 없으면, 서버가 고도를 채울 때까지 앱이 시작할 때 그 지점들을 당사 서버로 보냅니다",
    "kept": "경로는 휴대폰에만 저장됩니다."
  }
}

test('/privacy in all 13 languages: a route\'s points go to our server and, point by point, to Open-Meteo, and routes are stored only on the phone', () => {
  assert.deepEqual(Object.keys(ROUTES).sort(), [...CODES].sort())
  for (const lang of CODES) {
    const s = render(h(PrivacyBody, { lang })).split('<section').slice(1).map(plain)
    const r = ROUTES[lang]
    assert.ok(s[6].includes(r.om), `${lang}: the Open-Meteo item names the points along a route`)
    assert.ok(s[6].includes(r.own), `${lang}: under our own server, what opening a route sends, and that the route is not stored`)
    assert.equal(s[6].split('GPX').length - 1, 1, `${lang}: imported GPX files are named, once`)
    assert.ok(s[7].includes(r.kept), `${lang}: routes are stored only on the phone`)
  }
  const de = render(h(PrivacyBody, { lang: 'de' })).split('<section').slice(1).map(plain)
  assert.ok(!de[7].includes('Routen bleiben auf Ihrem Telefon'), 'the sentence that read as "nothing of a route leaves the phone" is gone')
  assert.ok(de[7].includes('Gespeichert werden Routen nur auf Ihrem Telefon; eine Route, auf der Sie eine Tour planen, wird mit dem Plan gespeichert, um ihre Hinweise zu senden, und mit ihm gelöscht.'))
  assert.ok(de[6].includes(`auch wenn dieser Plan nur auf Ihrem Telefon liegt. ${ROUTES.de.own}`), 'it follows the widgets, in the item on our own server')
})

// 2026-12-14: how the data is secured (owner, 2026-12-12, from the legal audit). Google Play's User Data policy lists
// "Secure data handling procedures for personal and sensitive user data" among what a privacy policy must include,
// and the notice had no sentence on it. Three statements, each checked before it was written: the site answers plain
// http with a redirect to https and sends Strict-Transport-Security (read from the live site on 2026-12-12), and no
// address in the code asks a provider over plain http (the test below this one); production's 32 tables all have row
// level security on, with no policy and no grant to the public roles (catalog read on 2026-12-12), and no file that
// runs in the browser loads the database client; the device key is stored as a SHA-256 hash (lib/push/validate.js).
const SECURITY = {
  "de": "Zum Schutz Ihrer Daten ist die Verbindung zwischen Ihrem Gerät und unserem Server verschlüsselt (HTTPS), ebenso die Verbindungen unseres Servers zu den unten genannten Anbietern. Unsere Datenbank ist für direkte Zugriffe aus dem Internet gesperrt; Ihr Browser und die App erreichen sie nur über unseren Server. Den Geräteschlüssel für Benachrichtigungen speichern wir nur als Hash, nicht im Klartext.",
  "en": "To protect your data, the connection between your device and our server is encrypted (HTTPS), and so are our server’s connections to the providers named below. Our database is closed to direct access from the internet; your browser and the app reach it only through our server. We store the device key for notifications only as a hash, not in plain text.",
  "fr": "Pour protéger vos données, la connexion entre votre appareil et notre serveur est chiffrée (HTTPS), de même que les connexions de notre serveur avec les prestataires mentionnés ci-dessous. Notre base de données est fermée à tout accès direct depuis Internet ; votre navigateur et l’application n’y accèdent que par notre serveur. Nous n’enregistrons la clé de l’appareil pour les notifications que sous forme de hachage, jamais en clair.",
  "es": "Para proteger sus datos, la conexión entre su dispositivo y nuestro servidor está cifrada (HTTPS), al igual que las conexiones de nuestro servidor con los proveedores mencionados más abajo. Nuestra base de datos está cerrada al acceso directo desde internet; su navegador y la app solo llegan a ella a través de nuestro servidor. La clave del dispositivo para las notificaciones solo la guardamos como hash, no en texto claro.",
  "it": "Per proteggere i suoi dati, la connessione tra il suo dispositivo e il nostro server è cifrata (HTTPS), così come le connessioni del nostro server con i fornitori indicati di seguito. Il nostro database è chiuso all’accesso diretto da internet; il suo browser e l’app lo raggiungono solo attraverso il nostro server. La chiave del dispositivo per le notifiche viene salvata solo come hash, non in chiaro.",
  "nl": "Om uw gegevens te beschermen is de verbinding tussen uw apparaat en onze server versleuteld (HTTPS), net als de verbindingen van onze server met de hieronder genoemde aanbieders. Onze database is afgesloten voor rechtstreekse toegang vanaf internet; uw browser en de app bereiken haar alleen via onze server. De apparaatsleutel voor meldingen slaan wij alleen als hash op, niet in leesbare vorm.",
  "pl": "Aby chronić Państwa dane, połączenie między Państwa urządzeniem a naszym serwerem jest szyfrowane (HTTPS), podobnie jak połączenia naszego serwera z wymienionymi niżej dostawcami. Nasza baza danych jest zamknięta dla bezpośredniego dostępu z internetu; Państwa przeglądarka i aplikacja docierają do niej wyłącznie przez nasz serwer. Klucz urządzenia do powiadomień przechowujemy wyłącznie w postaci skrótu (hash), nie w postaci jawnej.",
  "cs": "K ochraně vašich údajů je spojení mezi vaším zařízením a naším serverem šifrované (HTTPS), stejně jako spojení našeho serveru s níže uvedenými poskytovateli. Naše databáze je uzavřena přímému přístupu z internetu; váš prohlížeč a aplikace se k ní dostanou jen přes náš server. Klíč zařízení pro oznámení ukládáme pouze jako hash, nikoli v čitelné podobě.",
  "sl": "Za zaščito vaših podatkov je povezava med vašo napravo in našim strežnikom šifrirana (HTTPS), prav tako povezave našega strežnika s spodaj navedenimi ponudniki. Naša zbirka podatkov je zaprta za neposreden dostop z interneta; vaš brskalnik in aplikacija jo dosežeta samo prek našega strežnika. Ključ naprave za obvestila hranimo samo kot zgoščeno vrednost, ne v berljivi obliki.",
  "pt": "Para proteger seus dados, a conexão entre o seu aparelho e o nosso servidor é criptografada (HTTPS), assim como as conexões do nosso servidor com os provedores citados abaixo. Nosso banco de dados é fechado ao acesso direto pela internet; seu navegador e o app só chegam a ele por meio do nosso servidor. A chave do aparelho para as notificações é guardada apenas como hash, não em texto legível.",
  "ja": "お客様のデータを保護するため、お使いの端末と当社のサーバーとの間の通信は暗号化されています（HTTPS）。当社のサーバーと下記の提供者との間の通信も同じです。当社のデータベースはインターネットからの直接アクセスを受け付けず、ブラウザやアプリは当社のサーバーを通じてのみ利用します。通知用の端末キーはハッシュとしてのみ保存し、平文では保存しません。",
  "zh": "为保护您的数据，您的设备与我们的服务器之间的连接经过加密（HTTPS），我们的服务器与下述服务提供方之间的连接也是如此。我们的数据库不接受来自互联网的直接访问；您的浏览器和应用只能通过我们的服务器访问它。用于通知的设备密钥仅以哈希值形式保存，不以明文保存。",
  "ko": "귀하의 데이터를 보호하기 위해 기기와 당사 서버 사이의 연결은 암호화되어 있으며(HTTPS), 당사 서버와 아래에 언급한 제공자 사이의 연결도 같습니다. 당사 데이터베이스는 인터넷에서의 직접 접근이 차단되어 있으며, 브라우저와 앱은 당사 서버를 통해서만 접근합니다. 알림용 기기 키는 해시로만 저장하며 평문으로는 저장하지 않습니다."
}

test('/privacy in all 13 languages: the section on technical data ends with how the data is secured', () => {
  assert.deepEqual(Object.keys(SECURITY).sort(), [...CODES].sort())
  for (const lang of CODES) {
    const s = render(h(PrivacyBody, { lang })).split('<section').slice(1).map(plain)
    assert.ok(s[3].trimEnd().endsWith(SECURITY[lang]), `${lang}: the three sentences, word for word, at the end of the fourth section`)
    assert.equal(s[3].split('HTTPS').length - 1, 1, `${lang}: HTTPS named once`)
  }
})

test('what the notice says about security holds in the code: no provider is asked over plain http, the schema closes every table it creates, the device key is kept as a hash', async () => {
  // source-match-ok: a rule over every source file and over the schema, checked as a scan; nothing renders it
  const files = fs.readdirSync(ROOT, { recursive: true }).map(String).filter(f => /^(app|lib)[\\/]/.test(f) && /\.(js|jsx|mjs)$/.test(f) && !/\.test\./.test(f) && !/test-/.test(path.basename(f)))
  assert.ok(files.length > 200, 'the scan saw the source')
  for (const f of files) {
    const plainHttp = [...fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/['"`]http:\/\/([^'"`\s/$]*)/g)].map(m => m[1]).filter(host => host && !/^(localhost|127\.0\.0\.1|www\.w3\.org)/.test(host))
    assert.deepEqual(plainHttp, [], f)
  }
  const schema = fs.readFileSync(path.join(ROOT, 'supabase/dev-schema.sql'), 'utf8')
  const created = [...schema.matchAll(/create table if not exists (?:public\.)?(\w+)/g)].map(m => m[1])
  assert.ok(created.length >= 30)
  for (const t of created) assert.match(schema, new RegExp(`alter table (?:public\\.)?${t}\\s+enable row level security`), t)
  const { hashDeviceKey } = await import('./push/validate.js')
  const key = 'k'.repeat(43)
  assert.match(hashDeviceKey(key), /^[0-9a-f]{64}$/)
  assert.ok(!hashDeviceKey(key).includes(key))
})
