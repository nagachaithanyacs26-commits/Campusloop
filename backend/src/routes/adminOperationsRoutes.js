import express from 'express'
import requireAdmin from '../middleware/requireAdmin.js'
import { createAdminAcademicResource, deleteAdminAcademicResource, getAdminAcademicResources, updateAdminAcademicResource } from '../controllers/adminAcademicResourceController.js'
import {
  createAdminAnnouncement,
  createAdminEvent,
  deleteAdminAnnouncement,
  deleteAdminEvent,
  deleteAdminGroup,
  deleteAdminPost,
  deleteLostFound,
  getAdminAnalytics,
  getAdminAnnouncements,
  getAdminApprovals,
  getAdminAuditLogs,
  getAdminBookings,
  getAdminConversation,
  getAdminEvents,
  getAdminGroups,
  getAdminLostFound,
  getAdminMessages,
  getAdminOverview,
  getAdminReports,
  getAdminPosts,
  reviewAdminEvent,
  reviewBooking,
  reviewPermission,
  reviewResourceRequest,
  sendAdminMessage,
  updateLostFound,
  updateAdminReport,
} from '../controllers/adminOperationsController.js'

const router = express.Router()
router.use(requireAdmin)

router.get('/dashboard', getAdminOverview)
router.get('/analytics', getAdminAnalytics)
router.get('/audit-logs', getAdminAuditLogs)
router.get('/reports', getAdminReports)
router.patch('/reports/:id', updateAdminReport)

router.get('/events', getAdminEvents)
router.post('/events', createAdminEvent)
router.patch('/events/:id/status', reviewAdminEvent)
router.delete('/events/:id', deleteAdminEvent)

router.get('/approvals', getAdminApprovals)
router.patch('/approvals/bookings/:id', reviewBooking)
router.patch('/approvals/permissions/:id', reviewPermission)
router.patch('/approvals/resources/:id', reviewResourceRequest)
router.get('/bookings', getAdminBookings)

router.get('/lost-found', getAdminLostFound)
router.patch('/lost-found/:id', updateLostFound)
router.delete('/lost-found/:id', deleteLostFound)

router.get('/academic-resources', getAdminAcademicResources)
router.post('/academic-resources', createAdminAcademicResource)
router.put('/academic-resources/:id', updateAdminAcademicResource)
router.delete('/academic-resources/:id', deleteAdminAcademicResource)

router.get('/posts', getAdminPosts)
router.delete('/posts/:id', deleteAdminPost)
router.get('/study-groups', getAdminGroups)
router.delete('/study-groups/:id', deleteAdminGroup)

router.get('/announcements', getAdminAnnouncements)
router.post('/announcements', createAdminAnnouncement)
router.delete('/announcements/:id', deleteAdminAnnouncement)

router.get('/messages', getAdminMessages)
router.get('/messages/:studentId', getAdminConversation)
router.post('/messages/:studentId', sendAdminMessage)

export default router
