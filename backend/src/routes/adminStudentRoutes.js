
import express from 'express'
import requireAdmin from '../middleware/requireAdmin.js'

import {
  getAdminStudentDetails,
  getAdminStudents,
  getAdminStudentStats,
  updateAdminStudent,
} from '../controllers/adminStudentController.js'

const router = express.Router()

router.use(requireAdmin)

router.get('/', getAdminStudents)
router.get('/stats', getAdminStudentStats)
router.get('/:clerkId', getAdminStudentDetails)
router.put('/:clerkId', updateAdminStudent)

export default router
