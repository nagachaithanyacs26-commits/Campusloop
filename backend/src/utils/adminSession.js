import { createHmac, timingSafeEqual } from 'node:crypto'

export const ADMIN_SESSION_COOKIE = 'campusloop_admin_session'
export const ADMIN_SESSION_MAX_AGE = 8 * 60 * 60 * 1000

const encode = (value) => Buffer.from(value).toString('base64url')

const getSessionSecret = () => {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must contain at least 32 characters.')
  }
  return secret
}

export const createAdminSession = (email) => {
  const payload = encode(JSON.stringify({
    sub: email,
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE / 1000,
  }))
  const signature = createHmac('sha256', getSessionSecret()).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export const verifyAdminSession = (token) => {
  if (typeof token !== 'string') return null

  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra) return null

  const expected = createHmac('sha256', getSessionSecret()).update(payload).digest()
  let received
  try {
    received = Buffer.from(signature, 'base64url')
  } catch {
    return null
  }
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (typeof session.sub !== 'string' || session.exp <= Math.floor(Date.now() / 1000)) return null
    return session
  } catch {
    return null
  }
}

export const adminCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/admin',
  maxAge: ADMIN_SESSION_MAX_AGE,
})

export const readCookie = (req, name) => {
  const prefix = `${name}=`
  const value = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length)

  if (!value) return undefined
  try {
    return decodeURIComponent(value)
  } catch {
    return undefined
  }
}

