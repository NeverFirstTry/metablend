// The city list of the launch-day load test (load/launch.js): the largest towns inside the box our own
// Open-Meteo server holds, from our own towns table. The dev database is enough, it holds the same towns.
// Reads the database address and key from the environment and prints neither.
// usage: node load/make-cities.mjs [how many, default 2500]   ->   load/cities.json
import { writeFileSync } from 'node:fs'

// the box of the settings row open_meteo_self ([34, -25, 72, 45]), half a degree in from every edge
const BOX = { south: 34.5, west: -24.5, north: 71.5, east: 44.5 }
const want = Number(process.argv[2]) || 2500
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) { console.error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be in the environment'); process.exit(1) }

// a PostGIS point as the REST API gives it: EWKB in hex (byte order, type with the SRID flag, SRID, x, y)
function point(hex) {
  const b = Buffer.from(hex, 'hex'), le = b[0] === 1
  const type = le ? b.readUInt32LE(1) : b.readUInt32BE(1)
  const at = type & 0x20000000 ? 9 : 5
  return le ? [b.readDoubleLE(at), b.readDoubleLE(at + 8)] : [b.readDoubleBE(at), b.readDoubleBE(at + 8)]
}

const cities = [], seen = new Set()
for (let from = 0; cities.length < want; from += 1000) {
  const res = await fetch(`${url}/rest/v1/towns?select=name,country,population,geog&population=gte.15000&order=population.desc,id.asc&offset=${from}&limit=1000`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!res.ok) { console.error(`towns: ${res.status}`); process.exit(1) }
  const rows = await res.json()
  if (!rows.length) break
  for (const r of rows) {
    if (typeof r.geog !== 'string') continue
    const [lon, lat] = point(r.geog)
    if (!(lat > BOX.south && lat < BOX.north && lon > BOX.west && lon < BOX.east)) continue
    const id = `${r.name}|${r.country}`
    if (seen.has(id)) continue
    seen.add(id)
    cities.push({ name: r.name, country: r.country, lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 })
    if (cities.length === want) break
  }
}

// the parser read real coordinates: Vienna lies where Vienna lies
const vienna = cities.find(c => c.country === 'AT' && /^(Vienna|Wien)$/.test(c.name))
if (!vienna || Math.abs(vienna.lat - 48.21) > 0.1 || Math.abs(vienna.lon - 16.37) > 0.1) { console.error('self-check failed: Vienna is missing or misplaced'); process.exit(1) }

writeFileSync(new URL('./cities.json', import.meta.url), `[\n${cities.map(c => JSON.stringify(c)).join(',\n')}\n]\n`)
console.log(`${cities.length} cities in ${new Set(cities.map(c => c.country)).size} countries written to load/cities.json`)
