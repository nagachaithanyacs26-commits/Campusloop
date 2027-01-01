import express from 'express'
import authMiddleware from '../middleware/authMiddleware.js'
import { listGroups, createGroup, toggleGroupMembership, toggleSavedGroup, reviewGroupJoinRequest, removeGroupMember, listGroupActivities, createGroupActivity, updateGroupActivity } from '../controllers/groupController.js'
const router = express.Router()
router.get('/', listGroups)
router.post('/', authMiddleware, createGroup)
router.patch('/:id/save', authMiddleware, toggleSavedGroup)
router.patch('/:id/membership', authMiddleware, toggleGroupMembership)
router.patch('/:id/requests', authMiddleware, reviewGroupJoinRequest)
router.delete('/:id/members/:memberId', authMiddleware, removeGroupMember)
router.get('/:id/activities', authMiddleware, listGroupActivities)
router.post('/:id/activities', authMiddleware, createGroupActivity)
router.patch('/:id/activities/:activityId', authMiddleware, updateGroupActivity)
export default router
