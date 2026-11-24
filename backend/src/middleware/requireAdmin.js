import {
  ADMIN_SESSION_COOKIE,
  readCookie,
  verifyAdminSession,
} from '../utils/adminSession.js'

const requireAdmin = (req, res, next) => {
  try {
    const session = verifyAdminSession(readCookie(req, ADMIN_SESSION_COOKIE))
    const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()

    if (!session || !configuredEmail || session.sub !== configuredEmail) {
      return res.status(401).json({
        success: false,
        message: 'Your administrator session has expired. Please sign in again.',
      })
    }

    req.adminUser = {
      id: 'campusloop-admin',
      email: configuredEmail,
      name: 'CampusLoop Admin',
    }
    return next()
  } catch (error) {
    console.error('Admin session verification error:', error.message)
    return res.status(500).json({
      success: false,
      message: 'Unable to verify the administrator session.',
    })
  }
}

export default requireAdmin
