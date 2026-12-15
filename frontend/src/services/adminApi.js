
import api from './api'

// ---------------- ADMIN AUTHENTICATION ----------------

export const loginAdmin = async (credentials) => {
  const response = await api.post(
    '/admin/auth/login',
    credentials,
    { withCredentials: true }
  )
  return response.data
}

export const getAdminSession = async () => {
  const response = await api.get(
    '/admin/auth/me',
    { withCredentials: true }
  )
  return response.data
}

export const logoutAdmin = async () => {
  const response = await api.post(
    '/admin/auth/logout',
    {},
    { withCredentials: true }
  )
  return response.data
}

// ---------------- STUDENT MANAGEMENT ----------------

export const getAdminStudents = async (params = {}) => {
  const response = await api.get('/admin/students', {
    params,
    withCredentials: true,
  })

  return response.data
}

export const getAdminStudentStats = async () => {
  const response = await api.get('/admin/students/stats', {
    withCredentials: true,
  })

  return response.data
}

export const getAdminStudentDetails = async (clerkId) => (await api.get(`/admin/students/${encodeURIComponent(clerkId)}`, { withCredentials: true })).data
export const updateAdminStudent = async (clerkId, updates) => (await api.put(`/admin/students/${encodeURIComponent(clerkId)}`, updates, { withCredentials: true })).data

// ---------------- RESOURCE MANAGEMENT ----------------

export const getAdminResources = async (params = {}) => {
  const response = await api.get('/admin/resources', {
    params,
    withCredentials: true,
  })

  return response.data
}

export const getAdminResourceStats = async () => {
  const response = await api.get('/admin/resources/stats', {
    withCredentials: true,
  })

  return response.data
}

export const updateAdminResourceStatus = async (id, status) => {
  const response = await api.patch(
    `/admin/resources/${id}/status`,
    { status },
    { withCredentials: true }
  )

  return response.data
}

export const deleteAdminResource = async (id) => {
  const response = await api.delete(
    `/admin/resources/${id}`,
    { withCredentials: true }
  )

  return response.data
}

export const getAdminAcademicResources = async (params = {}) => (await api.get('/admin/academic-resources', { params, withCredentials: true })).data
export const createAdminAcademicResource = async (payload) => (await api.post('/admin/academic-resources', payload, { withCredentials: true })).data
export const updateAdminAcademicResource = async (id, payload) => (await api.put(`/admin/academic-resources/${id}`, payload, { withCredentials: true })).data
export const deleteAdminAcademicResource = async (id) => (await api.delete(`/admin/academic-resources/${id}`, { withCredentials: true })).data

// Campus operations and approval workflows
export const getAdminDashboard = async (params = {}) => (await api.get('/admin/dashboard', { params, withCredentials: true })).data
export const getAdminEvents = async (params = {}) => (await api.get('/admin/events', { params, withCredentials: true })).data
export const createAdminEvent = async (payload) => (await api.post('/admin/events', payload, { withCredentials: true })).data
export const reviewAdminEvent = async (id, status, reviewNote = '') => (await api.patch(`/admin/events/${id}/status`, { status, reviewNote }, { withCredentials: true })).data
export const deleteAdminEvent = async (id) => (await api.delete(`/admin/events/${id}`, { withCredentials: true })).data
export const getAdminApprovals = async () => (await api.get('/admin/approvals', { withCredentials: true })).data
export const reviewAdminBooking = async (id, status, reviewNote = '') => (await api.patch(`/admin/approvals/bookings/${id}`, { status, reviewNote }, { withCredentials: true })).data
export const reviewAdminPermission = async (id, status, reviewNote = '') => (await api.patch(`/admin/approvals/permissions/${id}`, { status, reviewNote }, { withCredentials: true })).data
export const reviewAdminResourceRequest = async (id, status) => (await api.patch(`/admin/approvals/resources/${id}`, { status }, { withCredentials: true })).data
export const getAdminBookings = async (params = {}) => (await api.get('/admin/bookings', { params, withCredentials: true })).data
export const getAdminLostFound = async (params = {}) => (await api.get('/admin/lost-found', { params, withCredentials: true })).data
export const updateAdminLostFound = async (id, status) => (await api.patch(`/admin/lost-found/${id}`, { status }, { withCredentials: true })).data
export const deleteAdminLostFound = async (id) => (await api.delete(`/admin/lost-found/${id}`, { withCredentials: true })).data
export const getAdminPosts = async () => (await api.get('/admin/posts', { withCredentials: true })).data
export const deleteAdminPost = async (id) => (await api.delete(`/admin/posts/${id}`, { withCredentials: true })).data
export const getAdminStudyGroups = async () => (await api.get('/admin/study-groups', { withCredentials: true, timeout: 15000 })).data
export const deleteAdminStudyGroup = async (id) => (await api.delete(`/admin/study-groups/${id}`, { withCredentials: true })).data
export const getAdminAnnouncements = async () => (await api.get('/admin/announcements', { withCredentials: true })).data
export const createAdminAnnouncement = async (payload) => (await api.post('/admin/announcements', payload, { withCredentials: true })).data
export const deleteAdminAnnouncement = async (id) => (await api.delete(`/admin/announcements/${id}`, { withCredentials: true })).data
export const getAdminMessages = async () => (await api.get('/admin/messages', { withCredentials: true })).data
export const getAdminConversation = async (studentId) => (await api.get(`/admin/messages/${encodeURIComponent(studentId)}`, { withCredentials: true })).data
export const sendAdminMessage = async (studentId, text) => (await api.post(`/admin/messages/${encodeURIComponent(studentId)}`, { text }, { withCredentials: true })).data
export const getAdminAnalytics = async () => (await api.get('/admin/analytics', { withCredentials: true })).data
export const getAdminAuditLogs = async () => (await api.get('/admin/audit-logs', { withCredentials: true })).data
export const getAdminReports = async () => (await api.get('/admin/reports', { withCredentials: true })).data
export const updateAdminReport = async (id, status, resolution = '') => (await api.patch(`/admin/reports/${id}`, { status, resolution }, { withCredentials: true })).data

export default {
  loginAdmin,
  getAdminSession,
  logoutAdmin,
  getAdminStudents,
  getAdminStudentStats,
  getAdminResources,
  getAdminResourceStats,
  updateAdminResourceStatus,
  deleteAdminResource,
  getAdminDashboard,
  getAdminEvents,
  createAdminEvent,
  reviewAdminEvent,
  deleteAdminEvent,
  getAdminApprovals,
  reviewAdminBooking,
  reviewAdminPermission,
  reviewAdminResourceRequest,
  getAdminBookings,
  getAdminLostFound,
  updateAdminLostFound,
  deleteAdminLostFound,
  getAdminPosts,
  deleteAdminPost,
  getAdminStudyGroups,
  deleteAdminStudyGroup,
  getAdminAnnouncements,
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  getAdminMessages,
  getAdminConversation,
  sendAdminMessage,
  getAdminAnalytics,
  getAdminAuditLogs,
  getAdminReports,
  updateAdminReport,
}
