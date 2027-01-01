
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Student routes
import userRoutes from './routes/userRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import resourceRoutes from './routes/resourceRoutes.js'
import resourceRequestRoutes from './routes/resourceRequestRoutes.js'
import academicResourceRoutes from './routes/academicResourceRoutes.js'
import chatRoutes from './routes/chatRoutes.js'
import postRoutes from './routes/postRoutes.js'
import eventRoutes from './routes/eventRoutes.js'
import groupRoutes from './routes/groupRoutes.js'
import messageRoutes from './routes/messageRoutes.js'
import bookingRoutes from './routes/bookingRoutes.js'
import lostFoundRoutes from './routes/lostFoundRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import authRoutes from './routes/authRoutes.js'
import { optionalAuthMiddleware } from './middleware/authMiddleware.js'

// Admin routes
import adminAuthRoutes from './routes/adminAuthRoutes.js'
import adminStudentRoutes from './routes/adminStudentRoutes.js'
import adminResourceRoutes from './routes/adminResourceRoutes.js'
import adminOperationsRoutes from './routes/adminOperationsRoutes.js'

const app = express()
const currentDir = path.dirname(fileURLToPath(import.meta.url))
const frontendDist = path.resolve(currentDir, '../../frontend/dist')

// ---------------- MIDDLEWARE ----------------

const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((origin) => origin.trim()).filter(Boolean)
app.use(cors({ origin: (origin, callback) => !origin || configuredOrigins.includes(origin) ? callback(null, true) : callback(new Error('Origin is not allowed by CORS')), credentials: true }))

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())
app.use(optionalAuthMiddleware)
const allowedOrigins = new Set(configuredOrigins)
app.use((req, res, next) => {
  const origin = req.get('origin')
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  if (unsafe && origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ success: false, message: 'Request origin is not allowed.' })
  }
  next()
})

// Let the SPA own browser routes (including /) in production. API routes below
// still fall through to their handlers because they are not static files.
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(frontendDist))
}

// ---------------- ROOT ROUTE ----------------

app.get('/', (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.sendFile(path.join(frontendDist, 'index.html'))
  res.status(200).json({
    success: true,
    message: 'Welcome to CampusLoop API',
  })
})

// ---------------- STUDENT API ROUTES ----------------

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/resources', resourceRoutes)
app.use('/api/resource-requests', resourceRequestRoutes)
app.use('/api/academic-resources', academicResourceRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/posts', postRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/groups', groupRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/lost-found', lostFoundRoutes)
app.use('/api/notifications', notificationRoutes)

// ---------------- ADMIN AUTHENTICATION ----------------

app.use('/api/admin/auth', adminAuthRoutes)

// ---------------- ADMIN STUDENT MANAGEMENT ----------------

app.use('/api/admin/students', adminStudentRoutes)
app.use('/api/admin/resources', adminResourceRoutes)
app.use('/api/admin', adminOperationsRoutes)

// Serve the frontend and its client-side routes before the API 404 handler.
if (process.env.NODE_ENV === 'production') {
  app.get('/*path', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(path.join(frontendDist, 'index.html'))
  })
}

// ---------------- 404 NOT FOUND ----------------

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: 'API route not found',
    path: req.originalUrl,
  })
})

// ---------------- GENERAL ERROR HANDLER ----------------

app.use((error, req, res, next) => {
  console.error('API ERROR:', error)

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Internal server error',
  })
})

export default app
