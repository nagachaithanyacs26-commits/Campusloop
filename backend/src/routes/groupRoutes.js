import express from 'express'
import clerkAuth from '../middleware/clerkAuth.js'
import { listGroups, createGroup, toggleGroupMembership, toggleSavedGroup, reviewGroupJoinRequest, removeGroupMember, listGroupActivities, createGroupActivity, updateGroupActivity } from '../controllers/groupController.js'
const router = express.Router()
router.get('/', listGroups)
router.post('/', clerkAuth, createGroup)
router.patch('/:id/save', clerkAuth, toggleSavedGroup)
router.patch('/:id/membership', clerkAuth, toggleGroupMembership)
router.patch('/:id/requests', clerkAuth, reviewGroupJoinRequest)
router.delete('/:id/members/:memberId', clerkAuth, removeGroupMember)
router.get('/:id/activities', clerkAuth, listGroupActivities)
router.post('/:id/activities', clerkAuth, createGroupActivity)
router.patch('/:id/activities/:activityId', clerkAuth, updateGroupActivity)
export default router
