import { Router } from 'express'
import { rateLimit, ipKeyGenerator } from 'express-rate-limit'
import { createHash } from 'node:crypto'
import authMiddleware from '../middleware/authMiddleware.js'
import { changePassword, forgotPassword, login, logout, me, register, resendOtp, resetPassword, verifyEmail } from '../controllers/authController.js'

const router = Router()
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Too many attempts. Try again later.' } })
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Too many registration attempts. Try again later.' } })
const otpLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Too many verification attempts. Try again later.' } })
const resendLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Too many code requests. Try again later.' } })
const recoveryLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Too many recovery requests. Try again later.' } })
const emailAndIpKey = (req) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const emailKey = createHash('sha256').update(email).digest('hex').slice(0, 24)
  return `${ipKeyGenerator(req.ip || '127.0.0.1')}:${emailKey}`
}
const registrationEmailLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, keyGenerator: emailAndIpKey, message: { success: false, message: 'Too many registration or verification code requests for this email. Try again later.' } })
const otpEmailLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, keyGenerator: emailAndIpKey, message: { success: false, message: 'Too many verification attempts or code requests for this email. Try again later.' } })
const recoveryEmailLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, keyGenerator: emailAndIpKey, message: { success: false, message: 'Too many password recovery requests for this email. Try again later.' } })
router.post('/register', registerLimit, registrationEmailLimit, register)
router.post('/verify-email', otpLimit, otpEmailLimit, verifyEmail)
router.post('/resend-otp', resendLimit, otpEmailLimit, resendOtp)
router.post('/login', loginLimit, login)
router.get('/me', me)
router.post('/logout', authMiddleware, logout)
router.post('/change-password', authMiddleware, changePassword)
router.post('/forgot-password', recoveryLimit, recoveryEmailLimit, forgotPassword)
router.post('/reset-password', recoveryLimit, recoveryEmailLimit, resetPassword)
export default router
