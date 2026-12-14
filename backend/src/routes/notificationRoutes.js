import express from 'express'
import clerkAuth from '../middleware/clerkAuth.js'
import { getMyNotifications, markAllNotificationsRead, markNotificationRead } from '../controllers/notificationController.js'

const router = express.Router()
router.use(clerkAuth)
router.get('/', getMyNotifications)
router.patch('/read-all', markAllNotificationsRead)
router.patch('/:id/read', markNotificationRead)

export default router
