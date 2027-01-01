import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export const getSessionUserId = (req) => req.user?.clerkId || req.user?._id?.toString() || null

async function resolveSession(req) {
  const cookieToken = req.cookies?.campusloop_session
  const headerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null
  const token = cookieToken || headerToken
  if (!token) return null
  const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  const user = await User.findById(payload.sub).select('+tokenVersion')
  if (!user || user.tokenVersion !== payload.ver) return null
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
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' })
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Authentication required.' })
  }
}
