
import express from 'express'

import authMiddleware from '../middleware/authMiddleware.js'

import {
  getMyProfile,
  updateMyProfile,
  getMySettings,
  updateMySettings,
} from '../controllers/userController.js'
import { getCampusStudent, getCampusStudents, getMyFollowing, toggleFollowStudent } from '../controllers/socialController.js'

const router = express.Router()

router.get('/students', authMiddleware, getCampusStudents)
router.get('/students/me/following', authMiddleware, getMyFollowing)
router.get('/students/:clerkId', authMiddleware, getCampusStudent)
router.patch('/students/:clerkId/follow', authMiddleware, toggleFollowStudent)

router.get('/me', authMiddleware, getMyProfile)

router.put('/me', authMiddleware, updateMyProfile)
router.get('/settings', authMiddleware, getMySettings)
router.put('/settings', authMiddleware, updateMySettings)

export default router
