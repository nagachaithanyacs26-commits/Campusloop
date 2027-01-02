import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const sessionCookieName = 'campusloop_session'
const logAuthDiagnostic = (req, event, details = {}) => {
  const routePath = `${req.baseUrl || ''}${req.path || ''}`
  const diagnosticRoute = /^\/api\/(?:auth|users)(?:\/|$)/i.test(routePath)
  if (process.env.AUTH_DIAGNOSTICS === 'true' && diagnosticRoute) {
    console.info('[auth-diagnostic]', event, details)
  }
}

export const getSessionUserId = (req) => req.user?.clerkId || req.user?._id?.toString() || null

async function resolveSession(req) {
  const cookieToken = req.cookies?.[sessionCookieName]
  const headerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null
  const token = cookieToken || headerToken
  logAuthDiagnostic(req, 'session_received', {
    cookiesParsed: Boolean(req.cookies && typeof req.cookies === 'object'),
    sessionCookiePresent: Boolean(cookieToken),
    bearerTokenPresent: Boolean(headerToken),
  })
  if (!token) {
    logAuthDiagnostic(req, 'session_rejected', { reason: 'session_token_missing' })
    return null
  }

  let payload
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch (error) {
    const reason = error.name === 'TokenExpiredError'
      ? 'jwt_expired'
      : error.name === 'JsonWebTokenError'
        ? 'jwt_invalid_signature_or_format'
        : 'jwt_verification_failed'
    logAuthDiagnostic(req, 'session_rejected', { reason })
    throw error
  }
  logAuthDiagnostic(req, 'jwt_verified', { jwtVerified: true })

  const user = await User.findById(payload.sub).select('+tokenVersion')
  if (!user) {
    logAuthDiagnostic(req, 'session_rejected', { reason: 'user_not_found' })
    return null
  }
  if (user.tokenVersion !== payload.ver) {
    logAuthDiagnostic(req, 'session_rejected', { reason: 'token_version_mismatch' })
    return null
  }

  logAuthDiagnostic(req, 'session_verified', { jwtVerified: true })
  req.user = user
  const auth = () => ({ userId: getSessionUserId(req) })
  auth.userId = getSessionUserId(req)
  req.auth = auth
  return user
}

export async function optionalAuthMiddleware(req, res, next) {
  try {
    req.auth = () => ({ userId: null })
    req.auth.userId = null
    await resolveSession(req)
    next()
  } catch { req.user = null; req.auth = () => ({ userId: null }); req.auth.userId = null; next() }
}

export default async function authMiddleware(req, res, next) {
  try {
    const user = await resolveSession(req)
    if (!user) {
      logAuthDiagnostic(req, 'protected_route_rejected', { reason: 'session_missing_or_invalid' })
      return res.status(401).json({ success: false, message: 'Authentication required.' })
    }
    next()
  } catch {
    logAuthDiagnostic(req, 'protected_route_rejected', { reason: 'session_verification_error' })
    return res.status(401).json({ success: false, message: 'Authentication required.' })
  }
}
