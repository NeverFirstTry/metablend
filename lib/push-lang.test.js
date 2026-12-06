// A language switched in the app without a restart (More → Language, lib/lang-switch.js) reaches push as a restart
// did through initPush: Android's notification channels are renamed in it, and a phone that said yes here tells the
// server, which writes its notifications in that language. The two Capacitor plugins are stand-ins, as in
// lib/push-forget.test.js.
import './test-jsx-hooks.js'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const standIn = name => 'data:text/javascript,' + encodeURIComponent(`export const ${name} = globalThis.__phone.${name}`)
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === '@capacitor/preferences') return { url: standIn('Preferences'), shortCircuit: true }
    if (spec === '@capacitor/push-notifications') return { url: standIn('PushNotifications'), shortCircuit: true }
    return next(spec, ctx)
  },
})

const OPTED = 'mb_push_on'
const phone = { stored: new Map(), receive: 'granted', channels: [], sent: [], listeners: {} }
globalThis.__phone = {
  Preferences: {
    get: async ({ key }) => ({ value: phone.stored.get(key) ?? null }),
    set: async ({ key, value }) => { phone.stored.set(key, value) },
    remove: async ({ key }) => { phone.stored.delete(key) },
  },
  PushNotifications: {
    checkPermissions: async () => ({ receive: phone.receive }),
    createChannel: async c => { phone.channels.push(c) },
    addListener: async (name, fn) => { phone.listeners[name] = fn; return { remove: () => { delete phone.listeners[name] } } },
    register: async () => { phone.listeners.registration?.({ value: 'token-1' }) },
  },
}
const shell = platform => { globalThis.window = { Capacitor: { isNativePlatform: () => !!platform, getPlatform: () => platform } } }
globalThis.fetch = async (url, init = {}) => {
  phone.sent.push({ url: String(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null })
  return new Response('{}', { status: 200 })
}
const { pushLangChanged } = await import('./push-client.js')
const { t, loadLanguage } = await import('./i18n.js')
await loadLanguage('de')

const as = ({ platform, opted, receive = 'granted' }) => {
  shell(platform)
  phone.stored = new Map(opted ? [[OPTED, '1'], ['mb_device_key', 'k']] : [['mb_device_key', 'k']])
  Object.assign(phone, { receive, channels: [], sent: [] })
}

test('Android, notifications on: the channels take the new names and the server the new language', async () => {
  as({ platform: 'android', opted: true })
  await pushLangChanged({ lang: 'de', unit: 'C' })
  assert.deepEqual(phone.channels.map(c => c.name), ['notifAlerts', 'notifBriefing', 'notifHikes'].map(k => t('de', k)))
  assert.deepEqual(phone.sent.map(s => [s.method, s.url, s.body?.lang, s.body?.unit, s.body?.token]), [['POST', '/api/push/register', 'de', 'C', 'token-1']])
})

test('a phone that never said yes here: the channels are renamed, nothing goes to the server', async () => {
  as({ platform: 'android', opted: false })
  await pushLangChanged({ lang: 'de', unit: 'C' })
  assert.equal(phone.channels.length, 3)
  assert.deepEqual(phone.sent, [])
  as({ platform: 'android', opted: true, receive: 'denied' }) // said yes, then turned off in the phone's settings
  await pushLangChanged({ lang: 'de', unit: 'C' })
  assert.deepEqual(phone.sent, [])
})

test('iPhone: no channels to name; the website: nothing at all', async () => {
  as({ platform: 'ios', opted: true })
  await pushLangChanged({ lang: 'de', unit: 'F' })
  assert.deepEqual(phone.channels, [])
  assert.deepEqual(phone.sent.map(s => [s.body?.lang, s.body?.unit]), [['de', 'F']])
  as({ platform: null, opted: true })
  await pushLangChanged({ lang: 'de', unit: 'C' })
  assert.deepEqual([phone.channels, phone.sent], [[], []])
})
