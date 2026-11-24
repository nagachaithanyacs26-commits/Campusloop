import express from 'express'
import requireAdmin from '../middleware/requireAdmin.js'
import {
  getAdminSession,
  loginAdmin,
  logoutAdmin,
} from '../controllers/adminAuthController.js'

const router = express.Router()

router.post('/login', loginAdmin)
router.post('/logout', logoutAdmin)
router.get('/me', requireAdmin, getAdminSession)

export default router
