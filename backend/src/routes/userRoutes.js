
import express from 'express'

import clerkAuth from '../middleware/clerkAuth.js'

import {
  getMyProfile,
  updateMyProfile,
  getMySettings,
  updateMySettings,
} from '../controllers/userController.js'
import { getCampusStudent, getCampusStudents, getMyFollowing, toggleFollowStudent } from '../controllers/socialController.js'

const router = express.Router()

router.get('/students', clerkAuth, getCampusStudents)
router.get('/students/me/following', clerkAuth, getMyFollowing)
router.get('/students/:clerkId', clerkAuth, getCampusStudent)
router.patch('/students/:clerkId/follow', clerkAuth, toggleFollowStudent)

router.get('/me', clerkAuth, getMyProfile)

router.put('/me', clerkAuth, updateMyProfile)
router.get('/settings', clerkAuth, getMySettings)
router.put('/settings', clerkAuth, updateMySettings)

export default router
