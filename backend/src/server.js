
import './config/loadEnv.js'

import app from './app.js'
import connectDB from './config/db.js'
import { verifySmtpConnection } from './services/emailService.js'

const PORT = process.env.PORT || 5000
const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing from backend .env')
    }

    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET with at least 32 characters is required in backend .env')
    }

    if (
      !process.env.ADMIN_EMAIL ||
      !process.env.ADMIN_PASSWORD ||
      !process.env.ADMIN_SESSION_SECRET ||
      process.env.ADMIN_SESSION_SECRET.length < 32
    ) {
      throw new Error('ADMIN_EMAIL, ADMIN_PASSWORD, and a 32+ character ADMIN_SESSION_SECRET are required in backend .env')
    }

    await connectDB()

    if (process.env.NODE_ENV !== 'production') {
      const smtp = await verifySmtpConnection()
      if (!smtp.configured) console.warn('[email] SMTP is not configured; registration and password recovery emails cannot be delivered.')
      else if (smtp.connected) console.log('[email] SMTP connection verified.')
      else console.warn('[email] SMTP connection check failed. Email delivery will report errors until configuration is fixed.')
    }

    app.listen(PORT, () => {
      console.log(`CampusLoop backend running at http://localhost:${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
