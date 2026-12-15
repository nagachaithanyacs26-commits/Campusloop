
import 'dotenv/config'

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import app from './app.js'
import connectDB from './config/db.js'

const PORT = process.env.PORT || 5000
const currentDir = path.dirname(fileURLToPath(import.meta.url))
const frontendDist = path.resolve(currentDir, '../../frontend/dist')

const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing from backend .env')
    }

    if (
      !process.env.CLERK_SECRET_KEY ||
      !process.env.CLERK_PUBLISHABLE_KEY
    ) {
      throw new Error('Clerk keys are missing from backend .env')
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

    if (process.env.NODE_ENV === 'production') {
      app.use(express.static(frontendDist))
      app.get('*path', (req, res, next) => {
        if (req.path.startsWith('/api/')) return next()
        res.sendFile(path.join(frontendDist, 'index.html'))
      })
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
