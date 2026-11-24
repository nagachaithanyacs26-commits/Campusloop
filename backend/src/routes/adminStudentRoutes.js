
import express from 'express'
import requireAdmin from '../middleware/requireAdmin.js'

import {
  getAdminStudents,
  getAdminStudentStats,
} from '../controllers/adminStudentController.js'

const router = express.Router()

router.use(requireAdmin)

router.get('/', getAdminStudents)
router.get('/stats', getAdminStudentStats)

export default router
