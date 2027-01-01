import express from 'express'
import authMiddleware from '../middleware/authMiddleware.js'

import {
  createResourceRequest,
  getMyResourceRequests,
  updateResourceRequestStatus,
} from '../controllers/resourceRequestController.js'

const router = express.Router()

// Send a resource request
router.post('/', authMiddleware, createResourceRequest)

// Get requests sent and received by the logged-in user
router.get('/my-requests', authMiddleware, getMyResourceRequests)

// Approve or reject a request
router.patch('/:id/status', authMiddleware, updateResourceRequestStatus)

export default router