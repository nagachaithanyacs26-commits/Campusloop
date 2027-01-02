import bcrypt from 'bcryptjs'
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { getSmtpConfig, sendPasswordResetEmail, sendVerificationEmail } from '../services/emailService.js'

const cookieName = 'campusloop_session'
const isProduction = () => process.env.NODE_ENV === 'production'
const cookieBaseOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: isProduction() ? 'none' : 'lax',
  path: '/',
})
const cookieOptions = () => ({
  ...cookieBaseOptions(),
  ...(isProduction() ? { partitioned: true } : {}),
  maxAge: 7 * 24 * 60 * 60 * 1000,
})
const clearSessionCookies = (res) => {
  // Remove any legacy unpartitioned session and the CHIPS cookie consistently.
  res.clearCookie(cookieName, cookieBaseOptions())
  if (isProduction()) res.clearCookie(cookieName, { ...cookieBaseOptions(), partitioned: true })
}
const safeUser = (user) => ({ _id: user._id, id: user.clerkId || user._id.toString(), name: user.name, email: user.email, headline: user.headline, avatar: user.avatar, college: user.college, department: user.department, course: user.course, year: user.year })
const setSession = (res, user) => {
  const token = jwt.sign({ ver: user.tokenVersion || 0 }, process.env.JWT_SECRET, { subject: user._id.toString(), expiresIn: '7d', algorithm: 'HS256' })
  clearSessionCookies(res)
  res.cookie(cookieName, token, cookieOptions())
}
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const validPassword = (password) => typeof password === 'string' && password.length >= 10 && password.length <= 128 && /[A-Za-z]/.test(password) && /\d/.test(password)
const hashResetToken = (token) => createHash('sha256').update(token).digest('hex')
const hashOtp = (email, otp) => createHmac('sha256', process.env.JWT_SECRET).update(`${email}:${otp}`).digest('hex')
const safeEqualHex = (left, right) => {
  if (!/^[a-f\d]{64}$/i.test(left || '') || !/^[a-f\d]{64}$/i.test(right || '')) return false
  return timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'))
}

export async function register(req, res, next) {
  try {
    if (!getSmtpConfig()) return res.status(503).json({ success: false, message: 'Email verification is not configured. Add SMTP settings to backend/.env and restart the backend.' })
    const { name, email, password, confirmPassword, college = '', department = '', course = '', year = '' } = req.body || {}
    const cleanName = typeof name === 'string' ? name.trim() : ''
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    if (!cleanName || cleanName.length > 100 || !validEmail(cleanEmail) || !validPassword(password)) return res.status(400).json({ success: false, message: 'Enter a name, valid email, and password with at least 10 characters including a number.' })
    if (password !== confirmPassword) return res.status(400).json({ success: false, message: 'Passwords do not match.' })
    const existing = await User.findOne({ email: cleanEmail }).select('+emailVerified +passwordHash')
    if (existing) {
      if (existing.emailVerified === false) {
        return resendOtp({ ...req, body: { email: cleanEmail } }, res, next)
      }
      return res.status(409).json({ success: false, message: 'An account with this email already exists. Sign in or use password recovery.' })
    }
    const otp = randomInt(100000, 1000000).toString()
    const user = new User({ name: cleanName, email: cleanEmail, emailVerified: false, emailVerificationOTPHash: hashOtp(cleanEmail, otp), emailVerificationExpiresAt: new Date(Date.now() + 5 * 60 * 1000), emailVerificationAttempts: 0, emailVerificationLastSentAt: new Date(), passwordHash: await bcrypt.hash(password, 12), college: String(college).trim().slice(0, 160), department: String(department).trim().slice(0, 160), course: String(course).trim().slice(0, 160), year: String(year).trim().slice(0, 80) })
    user.clerkId = user._id.toString()
    await user.save()
    try { await sendVerificationEmail({ email: cleanEmail, name: cleanName, code: otp }) }
    catch (error) {
      await User.updateOne({ _id: user._id, emailVerificationOTPHash: user.emailVerificationOTPHash }, { $unset: { emailVerificationOTPHash: 1, emailVerificationExpiresAt: 1, emailVerificationLastSentAt: 1 } })
      return res.status(503).json({ success: false, message: error.message || 'We could not send the verification email. Check SMTP settings and try again.' })
    }
    return res.status(201).json({ success: true, verificationRequired: true, email: cleanEmail, message: 'Check your email for a 6-digit verification code.' })
  } catch (error) { if (error.code === 11000) return res.status(409).json({ success: false, message: 'An account with this email already exists.' }); next(error) }
}

export async function verifyEmail(req, res, next) {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : ''
    if (!validEmail(email) || !/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: 'Enter a valid email and 6-digit code.' })
    const user = await User.findOne({ email }).select('+emailVerified +emailVerificationOTPHash +emailVerificationExpiresAt +emailVerificationAttempts')
    if (!user || user.emailVerified || !user.emailVerificationOTPHash) return res.status(400).json({ success: false, message: 'This code is invalid or expired. Request a new code.' })
    const now = new Date()
    if (!user.emailVerificationExpiresAt || user.emailVerificationExpiresAt <= now) return res.status(400).json({ success: false, message: 'This code has expired. Request a new code.' })
    if (user.emailVerificationAttempts >= 5) return res.status(429).json({ success: false, message: 'Too many incorrect codes. Request a new code.' })
    const otpHash = user.emailVerificationOTPHash
    if (!safeEqualHex(otpHash, hashOtp(email, otp))) {
      const updated = await User.findOneAndUpdate({ _id: user._id, emailVerified: false, emailVerificationOTPHash: otpHash, emailVerificationExpiresAt: { $gt: now }, emailVerificationAttempts: { $lt: 5 } }, { $inc: { emailVerificationAttempts: 1 } }, { returnDocument: 'after' }).select('+emailVerificationAttempts')
      const locked = !updated || updated.emailVerificationAttempts >= 5
      if (locked) await User.updateOne({ _id: user._id, emailVerificationOTPHash: otpHash }, { $unset: { emailVerificationOTPHash: 1, emailVerificationExpiresAt: 1 } })
      return res.status(locked ? 429 : 400).json({ success: false, message: locked ? 'Too many incorrect codes. Request a new code.' : 'That code is incorrect.' })
    }
    const verified = await User.findOneAndUpdate({ _id: user._id, emailVerified: false, emailVerificationOTPHash: otpHash, emailVerificationExpiresAt: { $gt: now }, emailVerificationAttempts: { $lt: 5 } }, { $set: { emailVerified: true, emailVerificationAttempts: 0 }, $unset: { emailVerificationOTPHash: 1, emailVerificationExpiresAt: 1, emailVerificationLastSentAt: 1 } }, { returnDocument: 'after' })
    if (!verified) return res.status(400).json({ success: false, message: 'This code is invalid or expired. Request a new code.' })
    return res.json({ success: true, message: 'Email verified. You can now sign in.' })
  } catch (error) { next(error) }
}

export async function resendOtp(req, res, next) {
  try {
    if (!getSmtpConfig()) return res.status(503).json({ success: false, message: 'Email verification is not configured. Add SMTP settings to backend/.env.' })
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address.' })
    const user = await User.findOne({ email }).select('+emailVerified +emailVerificationLastSentAt')
    if (!user || user.emailVerified) return res.json({ success: true, message: 'If this account needs verification, a new code has been sent.' })
    const elapsed = user.emailVerificationLastSentAt ? Date.now() - user.emailVerificationLastSentAt.getTime() : 60000
    if (elapsed < 60000) return res.status(429).json({ success: false, retryAfterSeconds: Math.ceil((60000 - elapsed) / 1000), message: 'Please wait before requesting another code.' })
    const otp = randomInt(100000, 1000000).toString()
    const otpHash = hashOtp(email, otp)
    const sentAt = new Date()
    const reserved = await User.findOneAndUpdate({ _id: user._id, emailVerified: false, $or: [{ emailVerificationLastSentAt: { $exists: false } }, { emailVerificationLastSentAt: { $lte: new Date(Date.now() - 60000) } }] }, { $set: { emailVerificationOTPHash: otpHash, emailVerificationExpiresAt: new Date(Date.now() + 5 * 60 * 1000), emailVerificationAttempts: 0, emailVerificationLastSentAt: sentAt } }, { returnDocument: 'after' })
    if (!reserved) return res.status(429).json({ success: false, retryAfterSeconds: 60, message: 'Please wait before requesting another code.' })
    try { await sendVerificationEmail({ email, name: user.name, code: otp }) }
    catch (error) {
      await User.updateOne({ _id: user._id, emailVerificationOTPHash: otpHash }, { $unset: { emailVerificationOTPHash: 1, emailVerificationExpiresAt: 1, emailVerificationLastSentAt: 1 } })
      return res.status(503).json({ success: false, message: error.message || 'We could not send the verification email. Check SMTP settings and try again.' })
    }
    return res.json({ success: true, message: 'A new verification code has been sent.' })
  } catch (error) { next(error) }
}

export async function login(req, res, next) {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = req.body?.password
    const user = await User.findOne({ email }).select('+passwordHash +tokenVersion')
    if (user?.emailVerified === false) return res.status(403).json({ success: false, code: 'EMAIL_NOT_VERIFIED', message: 'Verify your email before signing in.' })
    if (!user?.passwordHash || typeof password !== 'string' || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ success: false, message: 'Email or password is incorrect.' })
    if (!user.clerkId) { user.clerkId = user._id.toString(); await user.save() }
    setSession(res, user)
    return res.json({ success: true, user: safeUser(user) })
  } catch (error) { next(error) }
}

export function me(req, res) { return res.json({ success: true, authenticated: Boolean(req.user), user: req.user ? safeUser(req.user) : null }) }
export async function logout(req, res) {
  if (req.user) await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } })
  clearSessionCookies(res)
  return res.json({ success: true })
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {}
    const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion')
    if (!user.passwordHash || !(await bcrypt.compare(String(currentPassword || ''), user.passwordHash))) return res.status(400).json({ success: false, message: 'Current password is incorrect.' })
    if (!validPassword(newPassword) || newPassword !== confirmPassword) return res.status(400).json({ success: false, message: 'New password must be at least 10 characters with a number, and both entries must match.' })
    user.passwordHash = await bcrypt.hash(newPassword, 12)
    user.tokenVersion += 1
    user.passwordChangedAt = new Date()
    await user.save()
    clearSessionCookies(res)
    return res.json({ success: true, message: 'Password updated. Please sign in again.' })
  } catch (error) { next(error) }
}

export async function forgotPassword(req, res, next) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  let user
  let token
  let resetTokenHash
  try {
    user = await User.findOne({ email })
    if (!user || user.emailVerified === false) return res.json({ success: true, message: 'If an account exists with this email, you will receive password reset instructions shortly.' })
    if (!getSmtpConfig()) return res.status(503).json({ success: false, recoveryAvailable: false, message: 'Password recovery needs SMTP settings. Add them to backend/.env and restart the backend.' })
    token = randomBytes(32).toString('hex')
    resetTokenHash = hashResetToken(token)
    user.passwordResetTokenHash = resetTokenHash
    user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000)
    await user.save()
  } catch (error) { return next(error) }
  try {
    const resetUrl = new URL('/reset-password', process.env.CLIENT_URL || 'http://localhost:5173')
    resetUrl.searchParams.set('email', email)
    resetUrl.searchParams.set('token', token)
    await sendPasswordResetEmail({ email, name: user.name, resetUrl: resetUrl.toString() })
    return res.json({ success: true, message: 'If an account exists with this email, you will receive password reset instructions shortly.' })
  } catch (error) {
    if (resetTokenHash) await User.updateOne({ _id: user._id, passwordResetTokenHash: resetTokenHash }, { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } }).catch(() => {})
    return res.status(503).json({ success: false, message: error.message || 'The reset email could not be sent. Check the SMTP settings and try again.' })
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { email, token, password, confirmPassword } = req.body || {}
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    if (typeof token !== 'string' || token.length !== 64 || !validPassword(password) || password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'The reset link or password is invalid. Passwords need 10 characters and a number.' })
    }
    const user = await User.findOne({ email: cleanEmail }).select('+passwordHash +tokenVersion +passwordResetTokenHash +passwordResetExpiresAt')
    const suppliedHash = Buffer.from(hashResetToken(token), 'hex')
    const storedHash = user?.passwordResetTokenHash ? Buffer.from(user.passwordResetTokenHash, 'hex') : Buffer.alloc(suppliedHash.length)
    const tokenMatches = storedHash.length === suppliedHash.length && timingSafeEqual(storedHash, suppliedHash)
    if (!user || !tokenMatches || !user.passwordResetExpiresAt || user.passwordResetExpiresAt <= new Date()) {
      return res.status(400).json({ success: false, message: 'This password reset link is invalid or expired. Request another link.' })
    }
    const updated = await User.findOneAndUpdate({ _id: user._id, passwordResetTokenHash: user.passwordResetTokenHash, passwordResetExpiresAt: { $gt: new Date() } }, { $set: { passwordHash: await bcrypt.hash(password, 12), passwordChangedAt: new Date() }, $inc: { tokenVersion: 1 }, $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } }, { returnDocument: 'after' })
    if (!updated) return res.status(400).json({ success: false, message: 'This password reset link is invalid or expired. Request another link.' })
    return res.json({ success: true, message: 'Password reset. You can now sign in with your new password.' })
  } catch (error) { next(error) }
}
