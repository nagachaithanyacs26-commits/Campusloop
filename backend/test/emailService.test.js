import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { getSmtpConfig } from '../src/services/emailService.js'

const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']
const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]))

afterEach(() => {
  for (const key of keys) {
    if (original[key] === undefined) delete process.env[key]
    else process.env[key] = original[key]
  }
})

test('email delivery is disabled when Gmail SMTP credentials are incomplete', () => {
  for (const key of keys) delete process.env[key]
  process.env.SMTP_HOST = 'smtp.gmail.com'
  process.env.SMTP_PORT = '587'
  process.env.SMTP_SECURE = 'false'

  assert.equal(getSmtpConfig(), null)
})

test('Gmail SMTP uses STARTTLS and the configured sender', () => {
  process.env.SMTP_HOST = 'smtp.gmail.com'
  process.env.SMTP_PORT = '587'
  process.env.SMTP_SECURE = 'false'
  process.env.SMTP_USER = 'campusloop@example.com'
  process.env.SMTP_PASS = 'test app password'
  process.env.SMTP_FROM = 'CampusLoop <campusloop@example.com>'

  const config = getSmtpConfig()
  assert.equal(config.transport.host, 'smtp.gmail.com')
  assert.equal(config.transport.port, 587)
  assert.equal(config.transport.secure, false)
  assert.equal(config.transport.requireTLS, true)
  assert.equal(config.transport.tls.minVersion, 'TLSv1.2')
  assert.deepEqual(config.transport.auth, { user: 'campusloop@example.com', pass: 'testapppassword' })
  assert.equal(config.from, 'CampusLoop <campusloop@example.com>')
})
