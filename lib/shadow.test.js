import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nearestStation, chooseTruth, summitErrors, stationTemps, summitShown, airLevels, freeAirUrl, freeAirAt, summitVariants } from './shadow.js'

const STATIONS = [[11204, 46.8263, 12.7867], [11252, 47.0, 12.45], [11035, 48.2486, 16.3564]]

test('nearestStation: the closest official station within 10 km, or none', () => {
  const lienz = nearestStation(STATIONS, 46.8298, 12.7694)
  assert.equal(lienz.id, 11204)
  assert.ok(lienz.km > 1 && lienz.km < 2, `${lienz.km}`)
  assert.equal(nearestStation(STATIONS, 40, 10), null)
  // the list carries each station's height since 2026-11-15: it comes back with the station
  assert.equal(nearestStation([[11204, 46.8263, 12.7867, 661]], 46.8298, 12.7694).alt, 661)
})

test('chooseTruth: a station in town beats an airport up to 60 km away; the airport is used without one', () => {
  assert.deepEqual(chooseTruth({ stationTemp: 5.2, stationKm: 1.4, metarTemps: [7, 9], metarKm: 40 }), { truth: 'station', actual: 5.2, km: 1.4 })
  assert.deepEqual(chooseTruth({ stationTemp: null, stationKm: 1.4, metarTemps: [7, 9], metarKm: 40 }), { truth: 'metar', actual: 8, km: 40 })
  assert.deepEqual(chooseTruth({ stationTemp: 0, stationKm: 3, metarTemps: [], metarKm: null }), { truth: 'station', actual: 0, km: 3 }) // zero degrees is a reading
  assert.equal(chooseTruth({ stationTemp: null, stationKm: null, metarTemps: [], metarKm: null }), null)
})

const parsed = {
  series: [
    { id: 'ecmwf', hourly: [{ t: '2026-11-06T17:00', temp: -9 }, { t: '2026-11-06T18:00', temp: -8.5 }, { t: '2026-11-06T19:00', temp: -8 }] },
    { id: 'icon', hourly: [{ t: '2026-11-06T18:00', temp: -11.25 }] },
    { id: 'gem', hourly: [{ t: '2026-11-06T17:00', temp: -7 }] }, // no value for this hour: it doesn't vote
  ],
}

test('summitErrors: each model at the current local hour, against the summit station', () => {
  assert.deepEqual(summitErrors(parsed, '2026-11-06T18', -10), { ecmwf: 1.5, icon: -1.25 })
})

test('stationTemps: the latest reading per station; a missing reading is left out, not zero', () => {
  const body = { features: [
    { properties: { station: '11204', parameters: { TL: { data: [null] } } } },
    { properties: { station: '11343', parameters: { TL: { data: [-9.4] } } } },
    { properties: { station: '11126', parameters: { TL: { data: [0] } } } },
  ] }
  const temps = stationTemps(body)
  assert.equal(temps.get(11343), -9.4)
  assert.equal(temps.get(11126), 0)
  assert.equal(temps.has(11204), false)
  assert.equal(stationTemps(null).size, 0)
})

// The shadow run's summit rows had no shown value, so the reports could not score what the app displayed on a
// summit (interim report of 2026-11-21). summitShown is the peak view's own blend for the hour: the same
// function (lib/hike/blend.js) and the outlook's weights by lead time.
test('summitShown: the temperature the peak view shows for this hour, from the same blend and weights', () => {
  // no weights yet: every model that has the hour counts the same
  assert.equal(summitShown(parsed, '2026-11-06T18', {}), -9.9)
  // the outlook's weights for the first hours: icon counts three times ecmwf
  assert.equal(summitShown(parsed, '2026-11-06T18', { h48: { ecmwf: 1, icon: 3 } }), -10.6)
  // no model has that hour: nothing was shown, and a later hour is not taken for it
  assert.equal(summitShown(parsed, '2026-11-06T16', {}), null)
  assert.equal(summitShown(null, '2026-11-06T18', {}), null)
})

// The peak view is too cold: Open-Meteo brings each model's value from the model's own ground up to the summit
// with a fixed 6.5 degrees per km, and that ground lies 100 to 1,700 m below the tops (11 summit stations,
// 6 Nov to 5 Dec 2026: 3.4 degrees off on average in Austria, 7.8 on 1 to 5 Dec). The air itself at the
// summit's height, from the models' pressure levels, was 1.2 off. Owner, 2026-12-05: shadow only, "half ICON
// as today, half free air at summit height" written into the hourly station comparison; nothing visible.
test('airLevels: the three pressure levels around a summit\'s height', () => {
  assert.deepEqual(airLevels(3106), [800, 700, 600]) // Hoher Sonnblick: 700 hPa lies at about 3,000 m
  assert.deepEqual(airLevels(2246), [850, 800, 700]) // Patscherkofel
  assert.deepEqual(airLevels(1445), [925, 850, 800]) // Schöckl
  assert.deepEqual(airLevels(300), [1000, 925, 850]) // below the lowest level there is nothing to go down to
  assert.deepEqual(airLevels(8849), [500, 400, 300])
})

test('freeAirUrl: the levels\' temperature and height for three models, the same day and clock as the summit request, no height step', () => {
  const url = new URL(freeAirUrl({ lat: 47.0541, lon: 12.95743, elev: 3106 }))
  assert.equal(url.origin + url.pathname, 'https://api.open-meteo.com/v1/forecast')
  assert.equal(url.searchParams.get('hourly'), 'temperature_800hPa,geopotential_height_800hPa,temperature_700hPa,geopotential_height_700hPa,temperature_600hPa,geopotential_height_600hPa')
  assert.equal(url.searchParams.get('models'), 'ecmwf_ifs025,gfs_seamless,icon_seamless')
  assert.equal(url.searchParams.get('forecast_days'), '1')
  assert.equal(url.searchParams.get('timezone'), 'auto')
  assert.equal(url.searchParams.get('latitude') + ',' + url.searchParams.get('longitude'), '47.0541,12.95743')
  assert.equal(url.searchParams.has('elevation'), false, 'the air is not brought to a height: its height comes with it')
})

const AIR = {
  time: ['2026-12-05T17:00', '2026-12-05T18:00'],
  temperature_800hPa_ecmwf_ifs025: [0, -2], geopotential_height_800hPa_ecmwf_ifs025: [2000, 2000],
  temperature_700hPa_ecmwf_ifs025: [-5, -8], geopotential_height_700hPa_ecmwf_ifs025: [3000, 3000],
  temperature_800hPa_gfs_seamless: [1, 0], geopotential_height_800hPa_gfs_seamless: [2000, 1900],
  temperature_700hPa_gfs_seamless: [-4, -6], geopotential_height_700hPa_gfs_seamless: [3000, 3100],
  temperature_800hPa_icon_seamless: [2, null], geopotential_height_800hPa_icon_seamless: [2000, 2000],
  temperature_700hPa_icon_seamless: [-3, -7], geopotential_height_700hPa_icon_seamless: [3000, 3000],
}

test('freeAirAt: the air\'s temperature at the summit\'s height, between the two levels around it, the models\' mean', () => {
  // 18:00 at 2,500 m: ECMWF halfway between -2 (2,000 m) and -8 (3,000 m) = -5; GFS halfway between 0 (1,900 m)
  // and -6 (3,100 m) = -3; ICON has no value at 800 hPa this hour and does not vote
  assert.equal(freeAirAt(AIR, '2026-12-05T18', 2500, [800, 700]), -4)
  // 17:00: all three, -2.5, -1.5 and -0.5
  assert.equal(freeAirAt(AIR, '2026-12-05T17', 2500, [800, 700]), -1.5)
  // a summit above a model's highest level asked: that model does not vote (nothing is carried on beyond a level)
  assert.equal(freeAirAt(AIR, '2026-12-05T18', 3050, [800, 700]), -5.75, 'GFS alone: 1,150 of the 1,200 m from 0 to -6')
  assert.equal(freeAirAt(AIR, '2026-12-05T18', 3200, [800, 700]), null)
  assert.equal(freeAirAt(AIR, '2026-12-05T18', 1800, [800, 700]), null, 'below the lowest level as well')
  // an hour the answer does not have, or no answer
  assert.equal(freeAirAt(AIR, '2026-12-05T19', 2500, [800, 700]), null)
  assert.equal(freeAirAt(null, '2026-12-05T18', 2500, [800, 700]), null)
})

test('summitVariants: the free air, and half ICON as today with half free air, each against the station like every entry', () => {
  assert.deepEqual(summitVariants({ icon: -11.2, freeAir: -6.4, actual: -7 }), { 'variant:free-air': 0.6, 'variant:half-icon-free-air': -1.8 })
  assert.deepEqual(summitVariants({ icon: undefined, freeAir: -6.4, actual: -7 }), { 'variant:free-air': 0.6 }, 'ICON without a value this hour: no half and half')
  assert.deepEqual(summitVariants({ icon: -11.2, freeAir: null, actual: -7 }), {}, 'no free air, nothing to record')
  assert.deepEqual(summitVariants({ icon: 0, freeAir: 0, actual: 0 }), { 'variant:free-air': 0, 'variant:half-icon-free-air': 0 }, 'zero degrees is a value')
})
