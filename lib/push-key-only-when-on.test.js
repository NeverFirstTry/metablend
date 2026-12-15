// The device key is made and sent only by a phone that turned notifications on in the app (owner, 2026-12-12, from the
// legal audit). Before: the app made the key at its first start and sent it at every start with the widgets' request,
// to a server that answered "unknown"; and where the system grants the permission without asking (Android 12 and
// older), planning a hike sent the whole plan with it. The privacy notice names the key only for a phone with
// notifications on. Now lib/push-client.js pushApi answers "unknown" itself for a phone that has not said yes here,
// except for the registration that turning notifications on sends, and a key left by an earlier version goes at the
// next start. The Capacitor plugins and the server are stand-ins.
import './test-jsx-hooks.js'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const standIn = name => 'data:text/javascript,' + encodeURIComponent(`export const ${name} = globalThis.__phone.${name}`)
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === '@capacitor/preferences') return { url: standIn('Preferences'), shortCircuit: true }
    if (spec === '@capacitor/push-notifications') return { url: standIn('PushNotifications'), shortCircuit: true }
    if (spec === '@capacitor/core') return { url: standIn('registerPlugin'), shortCircuit: true }
    return next(spec, ctx)
  },
})

const KEY = 'mb_device_key', OPTED = 'mb_push_on', VIEWS = 'mb_city_views', LOCAL_PLANS = 'mb_local_plans'
const phone = { stored: new Map(), receive: 'granted', sent: [], widget: [], listeners: {} }
const server = new Map() // device key -> { home, plans }: the phones the server knows
globalThis.__phone = {
  Preferences: {
    get: async ({ key }) => ({ value: phone.stored.get(key) ?? null }),
    set: async ({ key, value }) => { phone.stored.set(key, value) },
    remove: async ({ key }) => { phone.stored.delete(key) },
  },
  PushNotifications: {
    checkPermissions: async () => ({ receive: phone.receive }),
    requestPermissions: async () => ({ receive: phone.receive }),
    addListener: async (name, fn) => { phone.listeners[name] = fn; return { remove() { delete phone.listeners[name] } } },
    register: async () => { queueMicrotask(() => phone.listeners.registration?.({ value: 'token-1' })) },
    createChannel: async () => {},
  },
  // the widget bridge keeps what it was handed; the icon plugin answers like a build without it
  registerPlugin: name => (name === 'WidgetBridge' ? { sync: async ({ json }) => { phone.widget.push(JSON.parse(json)) } } : { get: async () => null }),
}
globalThis.window = { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } }
globalThis.fetch = async (url, init = {}) => {
  const call = { url: String(url), method: init.method ?? 'GET', key: init.headers?.['x-device-key'], body: init.body ? JSON.parse(init.body) : null }
  phone.sent.push(call)
  const answer = (status, json = {}) => new Response(JSON.stringify(json), { status })
  if (call.url === '/api/push/register' && call.method === 'POST') { if (!server.has(call.key)) server.set(call.key, { home: null, plans: [] }); return answer(200, { settings: {} }) }
  const dev = server.get(call.key)
  if (!dev) return answer(404, { registered: false })
  if (call.url === '/api/push/settings' && call.method === 'PUT') { dev.home = call.body.home_name ?? dev.home; return answer(200, { settings: { home_name: dev.home } }) }
  if (call.url === '/api/push/settings') return answer(200, { registered: true, settings: { home_name: dev.home }, plans: dev.plans })
  if (call.url === '/api/push/plans' && call.method === 'POST') { const plan = { id: 'p1', ...call.body }; dev.plans.push(plan); return answer(200, { plan }) }
  if (call.url === '/api/push/plans') return answer(200, { plans: dev.plans })
  return answer(200)
}

const { pushApi, pushApiRegistered, permission, enablePush, disablePush, initPush } = await import('./push-client.js')
const { syncWidgets } = await import('./app-widget-client.js')
const { makePlansStore } = await import('./plans.js')
const { readLocalPlans, writeLocalPlans } = await import('./local-plans.js')

const HIKE = { name: 'Hochstein', lat: 46.8208, lon: 12.7019, elev: 2057, date: '2099-07-01' }
const reset = (stored = [], receive = 'granted') => {
  phone.stored = new Map(stored)
  Object.assign(phone, { receive, sent: [], widget: [], listeners: {} })
  server.clear()
}
const settled = () => new Promise(r => setTimeout(r, 20))

test('a phone that never turned notifications on: a request is answered "unknown" here, nothing is sent, no key is made', async () => {
  reset()
  const r = await pushApi('settings')
  assert.equal(r.status, 404)
  assert.deepEqual(phone.sent, [])
  assert.equal(phone.stored.has(KEY), false)
})

test('Android 12 and older, permission granted without asking, notifications never turned on: planning a hike sends nothing, and the plan can stay on the phone', async () => {
  reset([], 'granted')
  assert.equal(await permission(), 'granted', 'the system says allowed although nobody was asked')
  const r = await pushApiRegistered('plans', { method: 'POST', body: HIKE }, { lang: 'de', unit: 'C' })
  assert.equal(r.status, 404, 'the plan screen keeps the plan on the phone on this answer')
  // the Mountains tab reading the plans: the same phone, nothing asked either
  const store = makePlansStore({ permission, api: pushApi, local: { read: readLocalPlans, write: writeLocalPlans }, today: () => '2099-01-01' })
  await store.addLocal(HIKE)
  assert.deepEqual((await store.load()).map(p => p.name), ['Hochstein'])
  assert.deepEqual(phone.sent, [], 'neither the plan nor a key left the phone')
  assert.equal(phone.stored.has(KEY), false)
})

test('the widgets of a phone that never turned notifications on still get their settings, without a request', async () => {
  reset([[VIEWS, JSON.stringify({ Lienz: 3, Wien: 1 })], [LOCAL_PLANS, JSON.stringify([{ id: 'local-1', local: true, ...HIKE }])]])
  await syncWidgets({ refresh: true })
  assert.equal(phone.widget.length, 1, 'the bridge was handed the settings')
  assert.equal(phone.widget[0].home, 'Lienz', 'the most opened place, as before')
  assert.deepEqual(phone.widget[0].hikes.map(h => h.name), ['Hochstein'], 'the plan kept on the phone')
  assert.deepEqual(phone.sent, [])
  assert.equal(phone.stored.has(KEY), false)
})

test('turning notifications on makes the key and registers with it; from then on requests carry it', async () => {
  reset([], 'prompt')
  phone.receive = 'granted' // the answer to the system's question
  const r = await enablePush({ lang: 'de', unit: 'C' })
  assert.deepEqual(r, { ok: true })
  assert.deepEqual(phone.sent.map(s => [s.method, s.url]), [['POST', '/api/push/register']])
  const key = phone.sent[0].key
  assert.match(key, /^[A-Za-z0-9_-]{43}$/, '32 random bytes')
  assert.equal(phone.stored.get(KEY), key)
  assert.equal(phone.stored.get(OPTED), '1')
  const saved = await pushApi('settings', { method: 'PUT', body: { home_name: 'Lienz' } })
  assert.equal(saved.status, 200)
  assert.equal(phone.sent[1].key, key)
  const plan = await pushApiRegistered('plans', { method: 'POST', body: HIKE }, { lang: 'de', unit: 'C' })
  assert.equal(plan.status, 200, 'with notifications on the server keeps the plan')
})

test('the widgets of a phone with notifications on get the home city and the planned hikes from the server', async () => {
  const key = 'k'.repeat(43)
  reset([[KEY, key], [OPTED, '1'], [VIEWS, JSON.stringify({ Wien: 5 })]])
  server.set(key, { home: 'Innsbruck', plans: [{ id: 'p9', ...HIKE }] }) // not the place the test above ended with: the same settings are not handed over twice
  await syncWidgets({ refresh: true })
  assert.deepEqual(phone.sent.map(s => [s.method, s.url, s.key]), [['GET', '/api/push/settings', key]])
  assert.equal(phone.widget.length, 1)
  assert.equal(phone.widget[0].home, 'Innsbruck', 'the home city set for the notifications')
  assert.deepEqual(phone.widget[0].hikes.map(h => h.name), ['Hochstein'])
})

test('at start a phone that never turned notifications on drops a key left by an earlier version, and asks nothing', async () => {
  reset([[KEY, 'left-by-an-earlier-version']])
  const off = await initPush({ lang: 'de', unit: 'C', onOpen() {} })
  await settled()
  off()
  assert.equal(phone.stored.has(KEY), false)
  assert.deepEqual(phone.sent, [])
})

test('at start a phone with notifications on keeps its key and registers with it as before', async () => {
  const key = 'k'.repeat(43)
  reset([[KEY, key], [OPTED, '1']])
  const off = await initPush({ lang: 'de', unit: 'C', onOpen() {} })
  await settled()
  off()
  assert.equal(phone.stored.get(KEY), key)
  assert.deepEqual(phone.sent.map(s => [s.method, s.url, s.key]), [['POST', '/api/push/register', key]])
})

test('the off switch: the server deletes the phone, and the key goes from the phone together with the note', async () => {
  const key = 'k'.repeat(43)
  reset([[KEY, key], [OPTED, '1']])
  server.set(key, { home: 'Lienz', plans: [] })
  assert.equal(await disablePush(), true)
  assert.deepEqual(phone.sent.map(s => [s.method, s.url, s.key]), [['DELETE', '/api/push/register', key]])
  assert.equal(phone.stored.has(OPTED), false)
  assert.equal(phone.stored.has(KEY), false, 'turning notifications on again makes a new key')
})
