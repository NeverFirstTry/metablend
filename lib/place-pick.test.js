// pickPlace without a position (lib/weather.js): which town a bare name means. The home-screen widgets, the
// alerts, a shared link and the compare view ask by name only, and until 2026-12-15 the name went to the most
// populous town that carries it in any language: "Baden" was South San Francisco, which was once called Baden.
// The candidates are the ones our own towns table gave for each name on that day (place-pick.fixture.json),
// and each case records the town the name goes to now.
import './test-jsx-hooks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as weather from './weather.js'
import { CITIES } from './cities.js'
import { CAPITALS } from './capitals.js'

const { cases } = JSON.parse(readFileSync(new URL('./place-pick.fixture.json', import.meta.url), 'utf8'))
const town = ([id, name, names, country_code, population, latitude, longitude]) => ({ id, name, names, country_code, population, latitude, longitude })
const towns = c => c.rows.map(town)
const pick = c => weather.pickPlace(towns(c), c.q, null, c.lang)
const of = group => cases.filter(c => c.group === group)
const the = (q, lang = 'en') => { const c = cases.find(x => x.q === q && x.lang === lang); assert.ok(c, `no case ${q} (${lang})`); return c }
const told = r => `${r?.name} (${r?.country_code}, ${r?.population})`

test('every recorded name goes to its recorded town', () => {
  assert.equal(cases.length, 161)
  for (const c of cases) assert.equal(pick(c)?.id, c.want, `${c.q} (${c.lang}) went to ${told(pick(c))}`)
})

test('Austrian towns asked by their German name: six reach the Austrian town, five share their name with a bigger town of the same language area', () => {
  const austria = of('austria')
  assert.equal(austria.length, 11)
  const home = austria.filter(c => pick(c)?.id === c.home).map(c => c.q)
  assert.deepEqual(home, ['Baden', 'Höchst', 'Freistadt', 'Fürstenfeld', 'Hart', 'Haag'])
  assert.equal(pick(the('Baden', 'de')).country_code, 'AT') // not South San Francisco, and not Baden-Baden, which also carries the name
  assert.equal(pick(the('Freistadt', 'de')).country_code, 'AT') // not Slobozia, whose German name it is
  assert.equal(pick(the('Haag', 'de')).country_code, 'AT') // not The Hague, which is "Haag" in Czech
  // two towns of one name in Austria, or in Austria and Germany: only the position can tell them apart
  for (const q of ['Sankt Peter', 'Neunkirchen', 'Sankt Martin', 'Wilhelmsburg', 'Horn']) {
    const c = the(q, 'de'), got = pick(c), meant = towns(c).find(r => r.id === c.home)
    assert.equal(placeName(got), placeName(meant), `${q}: a town of the same name`)
    assert.ok(got.population > meant.population && ['AT', 'DE'].includes(got.country_code), `${q} went to ${told(got)}`)
  }
})
const placeName = r => weather.placeKey(r.name)

test('the load test\'s names (2,500 largest towns in our server\'s area): 35 of the 42 that went elsewhere reach the town in our area; seven stay with a city more than ten times its size', () => {
  const load = of('load')
  assert.equal(load.length, 42)
  for (const c of load) assert.notEqual(c.was ?? c.want, c.home, `${c.q} went elsewhere before`)
  const stay = load.filter(c => pick(c)?.id !== c.home)
  assert.deepEqual(stay.map(c => c.q), ['León', 'Guadalajara', 'Edmonton', 'Washington', 'Mérida', 'Cuenca', 'Hamilton'])
  for (const c of stay) {
    const got = pick(c), meant = towns(c).find(r => r.id === c.home)
    assert.ok(got.population > 10 * meant.population, `${c.q}: ${told(got)} against ${told(meant)}`)
  }
  // the first 18 are the ones stage 3 of the load test met (1,199 towns): all but Guadalajara and León
  assert.equal(load.slice(0, 18).filter(c => pick(c)?.id === c.home).length, 16)
  assert.equal(pick(the('Valencia')).country_code, 'ES')
  assert.equal(pick(the('Alessandria')).country_code, 'IT') // not Alexandria in Egypt, whose Italian name it is
  assert.equal(pick(the('Venice')).country_code, 'IT')
})

test('the 54 city pages keep their city: the most populous town of the name, as before', () => {
  const pages = of('pages')
  assert.deepEqual(pages.map(c => c.q).sort(), CITIES.map(c => c.name).sort())
  for (const c of pages) {
    assert.equal(c.was, undefined, `${c.q} moved`)
    assert.equal(pick(c).id, c.rows[0][0], `${c.q} went to ${told(pick(c))}`)
  }
})

test('a world city does not move to a small namesake in our area', () => {
  for (const [q, lang, cc] of [['Lagos', 'en', 'NG'], ['Lagos', 'de', 'NG'], ['Lagos', 'pt', 'NG'], ['Boston', 'en', 'US'], ['Boston', 'de', 'US'], ['Perth', 'en', 'AU'], ['Santiago', 'en', 'CL'],
    ['Cairo', 'en', 'EG'], ['Alexandria', 'en', 'EG'], ['Wellington', 'en', 'NZ'], ['Houston', 'en', 'US'], ['Richmond', 'en', 'US'], ['Sydney', 'en', 'AU'], ['Melbourne', 'en', 'AU']]) {
    const c = the(q, lang), got = pick(c)
    assert.equal(got.country_code, cc, `${q} (${lang}) went to ${told(got)}`)
    assert.equal(got.id, c.rows[0][0])
  }
  // and a city known by a short form of its name stays ahead of a village that has exactly that name
  for (const [q, name] of [['Rom', 'Rome'], ['Halle', 'Halle (Saale)'], ['Frankfurt', 'Frankfurt am Main'], ['Ludwigshafen', 'Ludwigshafen am Rhein'], ['München', 'Munich'], ['Wien', 'Vienna'], ['Köln', 'Köln']]) {
    assert.equal(pick(the(q, 'de')).name, name)
  }
})

test('a national capital counts once more: Tripoli is Libya\'s capital, not its namesake in our area', () => {
  const c = the('Tripoli'), got = pick(c)
  assert.equal(got.country_code, 'LY')
  assert.ok(CAPITALS.has(got.id))
  const lebanon = towns(c).find(r => r.country_code === 'LB')
  assert.ok(lebanon.latitude >= weather.HOME_AREA[0] && got.latitude < weather.HOME_AREA[0], 'the namesake lies in our area, the capital does not')
  // one town per state, by the id our towns table has for it
  assert.equal(CAPITALS.size, 190)
  for (const id of [2761369, 2950159, 2643743, 4140963, 2210247]) assert.ok(CAPITALS.has(id)) // Vienna, Berlin, London, Washington, Tripoli
  // not a capital: a seat of government (The Hague), a biggest city (Lagos), the chief town of an overseas region (Saint-Denis)
  const row = (q, lang, cc) => towns(the(q, lang)).find(r => r.country_code === cc)
  for (const r of [row('Haag', 'de', 'NL'), row('Lagos', 'en', 'NG'), row('Saint-Denis', 'en', 'RE')]) assert.equal(CAPITALS.has(r.id), false, r.name)
  // and no capital among the 161 names loses its name to another town
  for (const k of cases) {
    const capital = towns(k).find(r => CAPITALS.has(r.id) && [r.name, r.names?.[k.lang]].some(n => n && weather.placeKey(n) === weather.placeKey(k.q)))
    if (capital) assert.equal(pick(k).id, capital.id, `${k.q} (${k.lang})`)
  }
})

test('the request\'s language tells namesakes apart where it can', () => {
  assert.equal(pick(the('Latina', 'it')).country_code, 'IT')
  assert.equal(pick(the('Latina', 'en')).country_code, 'ES') // English says nothing about the country: the bigger one, as before
  assert.equal(pick(the('Brest', 'fr')).country_code, 'FR')
  assert.equal(pick(the('Brest', 'en')).country_code, 'BY')
  assert.equal(pick(the('León', 'es')).country_code, 'ES') // both countries speak Spanish: the one in our area
  assert.equal(pick(the('Marburg', 'de')).country_code, 'DE') // not Maribor, whose old German name it is
})

test('without a language the town\'s main name and our area still decide, and a list without positions or people falls back to the first', () => {
  const c = the('Baden', 'de')
  assert.equal(weather.pickPlace(towns(c), 'Baden').country_code, 'AT')
  assert.equal(weather.pickPlace(towns(c), ' baden ').country_code, 'AT')
  const bare = [{ name: 'Somewhere', country_code: 'XX' }, { name: 'Elsewhere', country_code: 'YY' }]
  assert.equal(weather.pickPlace(bare, 'Somewhere').country_code, 'XX')
  assert.equal(weather.pickPlace([], 'Baden'), undefined)
})

test('with a position nothing changes: the nearest town of the name within 50 km', () => {
  const c = the('Neunkirchen', 'de'), meant = towns(c).find(r => r.id === c.home)
  const got = weather.pickPlace(towns(c), 'Neunkirchen', { lat: meant.latitude, lon: meant.longitude }, 'de')
  assert.equal(got.id, c.home)
})

test('the area is the box of our own weather server, as the settings row has it', () => {
  const sql = readFileSync(new URL('../supabase/settings.sql', import.meta.url), 'utf8')
  const box = sql.match(/'\{box\}', '\[([-\d.,\s]+)\]'/)
  assert.ok(box, 'the box line of supabase/settings.sql')
  assert.deepEqual(weather.HOME_AREA, box[1].split(',').map(Number))
})
