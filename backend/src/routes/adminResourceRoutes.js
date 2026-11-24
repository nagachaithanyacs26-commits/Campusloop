
import express from 'express'
import requireAdmin from '../middleware/requireAdmin.js'

import {
  getAdminResources,
  getAdminResourceStats,
  updateAdminResourceStatus,
  deleteAdminResource,
} from '../controllers/adminResourceController.js'

const router = express.Router()

// All resource-management endpoints require an admin session.
router.use(requireAdmin)

router.get('/', getAdminResources)
router.get('/stats', getAdminResourceStats)
router.patch('/:id/status', updateAdminResourceStatus)
router.delete('/:id', deleteAdminResource)

export default router
