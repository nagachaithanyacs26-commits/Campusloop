
import express from 'express'

import authMiddleware from '../middleware/authMiddleware.js'

import {
  getAcademicResources,
  createAcademicResource,
  updateAcademicResource,
  deleteAcademicResource,
  downloadAcademicResource,
  previewAcademicResource,
  getSavedAcademicResources,
  toggleSavedAcademicResource,
  reportAcademicResource,
} from '../controllers/academicResourceController.js'

const router = express.Router()

// Get all academic resources (public to signed-in or anonymous visitors)
router.get('/', getAcademicResources)
router.get('/saved', authMiddleware, getSavedAcademicResources)

// Add an academic resource
router.post('/', authMiddleware, createAcademicResource)
router.patch('/:id/save', authMiddleware, toggleSavedAcademicResource)
router.post('/:id/report', authMiddleware, reportAcademicResource)
router.get('/:id/preview', previewAcademicResource)
router.put('/:id', authMiddleware, updateAcademicResource)

// Delete an uploaded academic resource
router.delete('/:id', authMiddleware, deleteAcademicResource)

// Track a resource download
router.post('/:id/download', downloadAcademicResource)

export default router
