import { timingSafeEqual } from 'node:crypto'
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  adminCookieOptions,
  createAdminSession,
} from '../utils/adminSession.js'

const loginAttempts = new Map()
const LOGIN_WINDOW_MS = 15 * 60 * 1000
const MAX_LOGIN_ATTEMPTS = 8

const constantTimeEqual = (left, right) => {
  const leftBuffer = Buffer.from(String(left))
  const rightBuffer = Buffer.from(String(right))
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer)
}

const registerFailedAttempt = (key) => {
  const now = Date.now()
  const entry = loginAttempts.get(key)
  const next = !entry || now - entry.startedAt >= LOGIN_WINDOW_MS
    ? { startedAt: now, count: 1 }
    : { ...entry, count: entry.count + 1 }
  loginAttempts.set(key, next)
  return next
}

export const loginAdmin = (req, res) => {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const configuredPassword = process.env.ADMIN_PASSWORD
  const sessionSecret = process.env.ADMIN_SESSION_SECRET

  if (!configuredEmail || !configuredPassword || !sessionSecret || sessionSecret.length < 32) {
    return res.status(503).json({
      success: false,
      message: 'Admin login is not configured on the server.',
    })
  }

  const attemptKey = req.ip || req.socket.remoteAddress || 'unknown'
  const prior = loginAttempts.get(attemptKey)
  if (prior && Date.now() - prior.startedAt < LOGIN_WINDOW_MS && prior.count >= MAX_LOGIN_ATTEMPTS) {
    return res.status(429).json({
      success: false,
      message: 'Too many sign-in attempts. Wait 15 minutes and try again.',
    })
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const valid = constantTimeEqual(email, configuredEmail) && constantTimeEqual(password, configuredPassword)

  if (!valid) {
    registerFailedAttempt(attemptKey)
    return res.status(401).json({
      success: false,
      message: 'Email or password is incorrect.',
    })
  }

  loginAttempts.delete(attemptKey)
  res.cookie(ADMIN_SESSION_COOKIE, createAdminSession(configuredEmail), adminCookieOptions())
  return res.status(200).json({
    success: true,
    admin: { email: configuredEmail, name: 'CampusLoop Admin' },
    expiresIn: ADMIN_SESSION_MAX_AGE,
  })
}

export const logoutAdmin = (req, res) => {
  res.clearCookie(ADMIN_SESSION_COOKIE, {
    ...adminCookieOptions(),
    maxAge: undefined,
  })
  return res.status(200).json({ success: true })
}

export const getAdminSession = (req, res) => res.status(200).json({
  success: true,
  message: 'Administrator verified successfully',
  admin: req.adminUser,
})
