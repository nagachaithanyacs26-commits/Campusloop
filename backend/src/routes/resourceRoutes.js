import express from 'express'

import authMiddleware, { optionalAuthMiddleware } from '../middleware/authMiddleware.js'

import {
  getResources,
  createResource,
  updateResource,
  deleteResource,
} from '../controllers/resourceController.js'

const router = express.Router()

// Get all resources (public)
router.get('/', optionalAuthMiddleware, getResources)

// Add a resource (login required)
router.post('/', authMiddleware, createResource)

// Update a resource (login required)
router.put('/:id', authMiddleware, updateResource)

// Delete a resource (login required)
router.delete('/:id', authMiddleware, deleteResource)

export default router
