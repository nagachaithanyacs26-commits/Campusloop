
import express from 'express'

import clerkAuth from '../middleware/clerkAuth.js'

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
router.get('/saved', clerkAuth, getSavedAcademicResources)

// Add an academic resource
router.post('/', clerkAuth, createAcademicResource)
router.patch('/:id/save', clerkAuth, toggleSavedAcademicResource)
router.post('/:id/report', clerkAuth, reportAcademicResource)
router.get('/:id/preview', previewAcademicResource)
router.put('/:id', clerkAuth, updateAcademicResource)

// Delete an uploaded academic resource
router.delete('/:id', clerkAuth, deleteAcademicResource)

// Track a resource download
router.post('/:id/download', downloadAcademicResource)

export default router
