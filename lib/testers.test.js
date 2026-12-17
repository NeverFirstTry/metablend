import { test } from 'node:test'
import assert from 'node:assert/strict'
import { feedbackMailto, osLabel } from './testers.js'

test('feedbackMailto — to info@, subject with platform, version and language, device line in the body', () => {
  const url = feedbackMailto({ version: '1.0 (3)', platform: 'android', os: 'Android 14', lang: 'de' })
  assert.match(url, /^mailto:info@metablend\.app\?subject=/)
  const q = new URLSearchParams(url.split('?')[1])
  assert.equal(q.get('subject'), 'MetaBlend feedback (android 1.0 (3), de)')
  assert.match(q.get('body'), /Android 14/)
  assert.equal(new URLSearchParams(feedbackMailto({ platform: 'web', lang: 'en' }).split('?')[1]).get('subject'), 'MetaBlend feedback (web, en)')
})

test('osLabel — the phone OS from the user agent, empty when unknown', () => {
  assert.equal(osLabel('Mozilla/5.0 (Linux; Android 14; SM-A528B) AppleWebKit/537.36 MetaBlendApp'), 'Android 14')
  assert.equal(osLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15'), 'iOS 17.5')
  assert.equal(osLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/131.0'), '')
})
