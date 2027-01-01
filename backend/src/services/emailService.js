import nodemailer from 'nodemailer'

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])

export function getSmtpConfig() {
  const port = Number(process.env.SMTP_PORT)
  // Google displays App Passwords grouped with spaces; remove formatting before SMTP auth.
  const password = process.env.SMTP_PASS?.replace(/\s+/g, '')
  const host = process.env.SMTP_HOST?.trim()
  const user = process.env.SMTP_USER?.trim()
  const from = process.env.SMTP_FROM?.trim()
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from) return null
  const secure = process.env.SMTP_SECURE?.toLowerCase() === 'true'
  return {
    transport: { host, port, secure, requireTLS: !secure && port === 587, tls: { minVersion: 'TLSv1.2' }, auth: { user, pass: password } },
    from,
  }
}

function safeSmtpError(error) {
  const code = typeof error?.code === 'string' ? error.code : 'SMTP_ERROR'
  const responseCode = Number.isInteger(error?.responseCode) ? error.responseCode : undefined
  let message = 'SMTP delivery failed. Check the email provider settings and try again.'
  if (responseCode === 534) message = 'Gmail rejected SMTP authentication. Use a Google App Password in SMTP_PASS; a regular Gmail password will not work.'
  else if (code === 'EAUTH' || responseCode === 535) message = 'SMTP authentication failed. Check the configured SMTP_USER and SMTP_PASS values.'
  else if (code === 'ETIMEDOUT' || code === 'ESOCKETTIMEDOUT') message = 'SMTP connection timed out. Check SMTP_HOST, SMTP_PORT, and network access.'
  else if (code === 'ECONNECTION' || code === 'ESOCKET') message = 'Could not connect to the SMTP server. Check SMTP_HOST and SMTP_PORT.'
  else if (code === 'EENVELOPE' || (responseCode && responseCode >= 550)) message = 'The SMTP server rejected the recipient or sender address. Check SMTP_FROM and the destination email.'
  return { code, responseCode, message }
}

export async function verifySmtpConnection() {
  const config = getSmtpConfig()
  if (!config) return { configured: false, connected: false, message: 'SMTP is not configured; email delivery is disabled.' }
  try {
    await nodemailer.createTransport(config.transport).verify()
    return { configured: true, connected: true }
  } catch (error) {
    const diagnostic = safeSmtpError(error)
    console.error('[email] SMTP connection check failed:', diagnostic)
    return { configured: true, connected: false, message: diagnostic.message }
  }
}

async function sendEmail({ to, subject, text, html }) {
  const config = getSmtpConfig()
  if (!config) throw new Error('Gmail SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, and SMTP_FROM in backend/.env, then restart the backend.')
  try {
    const transporter = nodemailer.createTransport(config.transport)
    await transporter.sendMail({ from: config.from, to, subject, text, html })
  } catch (error) {
    const diagnostic = safeSmtpError(error)
    console.error('[email] SMTP delivery failed:', diagnostic)
    throw new Error(diagnostic.message)
  }
}

export function sendVerificationEmail({ email, name, code }) {
  const greeting = escapeHtml(name || 'student')
  return sendEmail({
    to: email,
    subject: 'Verify Your CampusLoop Account',
    text: `Hello ${name || 'student'},\n\nWelcome to CampusLoop!\n\nYour email verification code is ${code}. It expires in 5 minutes.\n\nIf you did not request this, you can ignore this email.\n\nRegards,\nCampusLoop Team`,
    html: `<div style="margin:0;background:#f4f5fb;padding:32px 12px;font-family:Arial,sans-serif;color:#18213b"><div style="max-width:560px;margin:0 auto;overflow:hidden;border:1px solid #e3e7f2;border-radius:18px;background:#fff"><div style="padding:25px 30px;background:linear-gradient(110deg,#4338ca,#6366f1);color:#fff;font-size:22px;font-weight:800">CampusLoop</div><div style="padding:30px"><p style="margin:0 0 14px">Hello ${greeting},</p><h1 style="margin:0 0 12px;font-size:24px;color:#20264a">Verify your email</h1><p style="line-height:1.6;color:#5c6478">Welcome to CampusLoop! Enter this code in the app to verify your email address.</p><div style="margin:24px 0;padding:18px;border-radius:12px;background:#eef2ff;text-align:center;color:#4338ca;font-size:34px;font-weight:800;letter-spacing:10px">${code}</div><p style="font-size:14px;color:#687086">This code expires in 5 minutes. If you did not request this, you can ignore this email.</p><p style="margin:24px 0 0;color:#5c6478">Regards,<br><strong>CampusLoop Team</strong></p></div></div></div>`,
  })
}

export function sendPasswordResetEmail({ email, name, resetUrl }) {
  const greeting = escapeHtml(name || 'student')
  const safeUrl = escapeHtml(resetUrl)
  return sendEmail({
    to: email,
    subject: 'Reset Your CampusLoop Password',
    text: `Hello ${name || 'student'},\n\nWe received a request to reset your CampusLoop password.\n\nCreate a new password using this one-time link. It expires in 15 minutes.\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.\n\nRegards,\nCampusLoop Team`,
    html: `<div style="margin:0;background:#f4f5fb;padding:32px 12px;font-family:Arial,sans-serif;color:#18213b"><div style="max-width:560px;margin:0 auto;overflow:hidden;border:1px solid #e3e7f2;border-radius:18px;background:#fff"><div style="padding:25px 30px;background:linear-gradient(110deg,#4338ca,#6366f1);color:#fff;font-size:22px;font-weight:800">CampusLoop</div><div style="padding:30px"><p style="margin:0 0 14px">Hello ${greeting},</p><h1 style="margin:0 0 12px;font-size:24px;color:#20264a">Reset your password</h1><p style="line-height:1.6;color:#5c6478">We received a request to reset your CampusLoop password. Use the button below to create a new password. This one-time link expires in 15 minutes.</p><p style="margin:26px 0"><a href="${safeUrl}" style="display:inline-block;border-radius:10px;background:#4f46e5;padding:14px 22px;color:#fff;text-decoration:none;font-weight:700">Reset password</a></p><p style="font-size:13px;line-height:1.6;color:#687086">If you did not request this password reset, ignore this email.</p><p style="margin-top:24px;color:#5c6478">Regards,<br><strong>CampusLoop Team</strong></p></div></div></div>`,
  })
}
