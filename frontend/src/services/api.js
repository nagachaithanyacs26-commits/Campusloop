import axios from 'axios'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
// Render's frontend and API are separate services. Use the configured backend
// origin in production so API paths resolve to the service that owns them.
const apiOrigin = import.meta.env.PROD
  ? configuredApiUrl || 'https://campusloop-3ft1.onrender.com'
  : configuredApiUrl || 'http://localhost:5000'
const normalizedApiBaseURL = apiOrigin
  .replace(/\/+$/, '')
  .replace(/(?:\/api)+$/i, '') + '/api'

const api = axios.create({
  // All API calls, including login and session refresh, share credentialed
  // requests so browsers can send the HttpOnly session cookie.
  baseURL: normalizedApiBaseURL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

// Student sessions are stored in an HttpOnly cookie. Older page helpers still
// pass Clerk-style tokens, so discard the empty placeholder and let the cookie
// authenticate the request instead of sending `Bearer null`.
api.interceptors.request.use((config) => {
  const authorization = config.headers?.get?.('Authorization') || config.headers?.Authorization || config.headers?.authorization
  if (typeof authorization === 'string' && /^Bearer\s+(?:null|undefined)$/i.test(authorization.trim())) {
    if (typeof config.headers?.delete === 'function') config.headers.delete('Authorization')
    else {
      delete config.headers.Authorization
      delete config.headers.authorization
    }
  }
  return config
})

api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) window.dispatchEvent(new Event('campusloop:unauthorized'))
  return Promise.reject(error)
})

export const changePassword = async (passwords) => (await api.post('/auth/change-password', passwords)).data

// PROFILE APIs
export const getMyProfile = async (token) => {
  const response = await api.get('/users/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateMyProfile = async (profileData, token) => {
  const response = await api.put('/users/me', profileData, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const getMySettings = async (token) => (await api.get('/users/settings', { headers: { Authorization: `Bearer ${token}` } })).data
export const updateMySettings = async (settings, token) => (await api.put('/users/settings', settings, { headers: { Authorization: `Bearer ${token}` } })).data

// RESOURCE EXCHANGE APIs
export const getResources = async () => {
  const response = await api.get('/resources')
  return response.data
}

export const createResource = async (resourceData, token) => {
  const response = await api.post('/resources', resourceData, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateResource = async (id, resourceData, token) => {
  const response = await api.put(`/resources/${id}`, resourceData, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const deleteResource = async (id, token) => {
  const response = await api.delete(`/resources/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

// RESOURCE REQUEST APIs
export const createResourceRequest = async (requestData, token) => {
  const response = await api.post('/resource-requests', requestData, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const getMyResourceRequests = async (token) => {
  const response = await api.get('/resource-requests/my-requests', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateResourceRequestStatus = async (id, status, token, extra = {}) => {
  const response = await api.patch(
    `/resource-requests/${id}/status`,
    { status, ...extra },
    { headers: { Authorization: `Bearer ${token}` } },
  )
  return response.data
}

// ACADEMIC RESOURCES APIs
export const getAcademicResources = async (filters = {}) => {
  const response = await api.get('/academic-resources', {
    params: filters,
  })
  return response.data
}

export const createAcademicResource = async (resourceData, token) => {
  const response = await api.post('/academic-resources', resourceData, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateAcademicResource = async (id, resourceData, token) => (await api.put(`/academic-resources/${id}`, resourceData, { headers: { Authorization: `Bearer ${token}` } })).data
export const getSavedAcademicResources = async (token) => (await api.get('/academic-resources/saved', { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleSavedAcademicResource = async (id, token) => (await api.patch(`/academic-resources/${id}/save`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const reportAcademicResource = async (id, reason, token) => (await api.post(`/academic-resources/${id}/report`, { reason }, { headers: { Authorization: `Bearer ${token}` } })).data

export const deleteAcademicResource = async (id, token) => {
  const response = await api.delete(`/academic-resources/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const downloadAcademicResource = async (id) => {
  const response = await api.post(`/academic-resources/${id}/download`)
  return response.data
}
export const getAcademicResourcePreview = async (id, signal) => (await api.get(`/academic-resources/${id}/preview`, { responseType: 'blob', signal })).data

// CAMPUS FEED APIs

// Fetch all posts
export const getCampusPosts = async (token, params = {}) => {
  const response = await api.get('/posts', {
    headers: token
      ? { Authorization: `Bearer ${token}` }
      : {},
    params,
  })
  return { ...response.data, posts: (response.data.posts || []).map((post) => ({ ...post, id: post.id || post._id })) }
}

// Create a post
export const createCampusPost = async (postData, token) => {
  const response = await api.post('/posts', postData, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return { ...response.data, post: { ...response.data.post, id: response.data.post?.id || response.data.post?._id } }
}

// Like or unlike a post
export const toggleCampusPostLike = async (postId, token) => {
  const response = await api.patch(
    `/posts/${postId}/like`,
    {},
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  return response.data
}

// Add a comment
export const addCampusPostComment = async (postId, content, token) => {
  const response = await api.post(
    `/posts/${postId}/comments`,
    { content },
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  return response.data
}

export const updateCampusPost = async (postId, postData, token) => (await api.put(`/posts/${postId}`, postData, { headers: { Authorization: `Bearer ${token}` } })).data
export const deleteCampusPost = async (postId, token) => (await api.delete(`/posts/${postId}`, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleCampusPostReaction = async (postId, type, token) => (await api.patch(`/posts/${postId}/reaction`, { type }, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleCampusPostBookmark = async (postId, token) => (await api.patch(`/posts/${postId}/bookmark`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const getMyCampusBookmarks = async (token) => (await api.get('/posts/bookmarks', { headers: { Authorization: `Bearer ${token}` } })).data
export const voteCampusPoll = async (postId, optionIndex, token) => (await api.post(`/posts/${postId}/poll/vote`, { optionIndex }, { headers: { Authorization: `Bearer ${token}` } })).data
export const reportCampusPost = async (postId, reason, token) => (await api.post(`/posts/${postId}/report`, { reason }, { headers: { Authorization: `Bearer ${token}` } })).data
export const replyToCampusComment = async (postId, commentId, content, token) => (await api.post(`/posts/${postId}/comments/${commentId}/replies`, { content }, { headers: { Authorization: `Bearer ${token}` } })).data
export const updateCampusComment = async (postId, commentId, content, token) => (await api.put(`/posts/${postId}/comments/${commentId}`, { content }, { headers: { Authorization: `Bearer ${token}` } })).data
export const deleteCampusComment = async (postId, commentId, token) => (await api.delete(`/posts/${postId}/comments/${commentId}`, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleCampusCommentLike = async (postId, commentId, token) => (await api.patch(`/posts/${postId}/comments/${commentId}/like`, {}, { headers: { Authorization: `Bearer ${token}` } })).data

export const getCampusStudents = async (token, params = {}) => (await api.get('/users/students', { headers: { Authorization: `Bearer ${token}` }, params })).data
export const getCampusStudent = async (clerkId, token) => (await api.get(`/users/students/${encodeURIComponent(clerkId)}`, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleStudentFollow = async (clerkId, token) => (await api.patch(`/users/students/${encodeURIComponent(clerkId)}/follow`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const getMyFollowing = async (token) => (await api.get('/users/students/me/following', { headers: { Authorization: `Bearer ${token}` } })).data

export const getMyNotifications = async (token, params = {}) => (await api.get('/notifications', { headers: { Authorization: `Bearer ${token}` }, params })).data
export const markCampusNotificationRead = async (id, token) => (await api.patch(`/notifications/${id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const markAllCampusNotificationsRead = async (token) => (await api.patch('/notifications/read-all', {}, { headers: { Authorization: `Bearer ${token}` } })).data

export const getEvents = async (token) => (await api.get('/events', { headers: token ? { Authorization: `Bearer ${token}` } : {} })).data
export const createEvent = async (data, token) => (await api.post('/events', data, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleEventRegistration = async (id, token) => (await api.patch(`/events/${id}/register`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const getStudyGroups = async (token) => (await api.get('/groups', { headers: token ? { Authorization: `Bearer ${token}` } : {} })).data
export const createStudyGroup = async (data, token) => (await api.post('/groups', data, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleStudyGroupMembership = async (id, token) => (await api.patch(`/groups/${id}/membership`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleSavedStudyGroup = async (id, token) => (await api.patch(`/groups/${id}/save`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const reviewStudyGroupRequest = async (id, requesterId, decision, token) => (await api.patch(`/groups/${id}/requests`, { requesterId, decision }, { headers: { Authorization: `Bearer ${token}` } })).data
export const removeStudyGroupMember = async (id, memberId, token) => (await api.delete(`/groups/${id}/members/${encodeURIComponent(memberId)}`, { headers: { Authorization: `Bearer ${token}` } })).data
export const getStudyGroupActivities = async (id, token) => (await api.get(`/groups/${id}/activities`, { headers: { Authorization: `Bearer ${token}` } })).data
export const createStudyGroupActivity = async (id, data, token) => (await api.post(`/groups/${id}/activities`, data, { headers: { Authorization: `Bearer ${token}` } })).data
export const updateStudyGroupActivity = async (id, activityId, data, token) => (await api.patch(`/groups/${id}/activities/${activityId}`, data, { headers: { Authorization: `Bearer ${token}` } })).data
export const getConversations = async (token) => (await api.get('/messages', { headers: { Authorization: `Bearer ${token}` } })).data
export const startConversation = async (recipient) => (await api.post('/messages/conversations', recipient)).data
export const getConversationMessages = async (userId, token) => (await api.get(`/messages/${userId}`, { headers: { Authorization: `Bearer ${token}` } })).data
export const sendDirectMessage = async (userId, text, token) => (await api.post(`/messages/${userId}`, { text }, { headers: { Authorization: `Bearer ${token}` } })).data
export const getLostFoundItems = async (token) => (await api.get('/lost-found', { headers: { Authorization: `Bearer ${token}` } })).data
export const createLostFoundItem = async (data, token) => (await api.post('/lost-found', data, { headers: { Authorization: `Bearer ${token}` } })).data
export const resolveLostFoundItem = async (id, token) => (await api.patch(`/lost-found/${id}/resolve`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const updateLostFoundItem = async (id, data, token) => (await api.put(`/lost-found/${id}`, data, { headers: { Authorization: `Bearer ${token}` } })).data
export const deleteLostFoundItem = async (id, token) => (await api.delete(`/lost-found/${id}`, { headers: { Authorization: `Bearer ${token}` } })).data
export const toggleSavedLostFoundItem = async (id, token) => (await api.patch(`/lost-found/${id}/save`, {}, { headers: { Authorization: `Bearer ${token}` } })).data
export const getSavedLostFoundItems = async (token) => (await api.get('/lost-found/saved', { headers: { Authorization: `Bearer ${token}` } })).data
export const createLostFoundClaim = async (id, verificationDetails, token) => (await api.post(`/lost-found/${id}/claims`, { verificationDetails }, { headers: { Authorization: `Bearer ${token}` } })).data
export const getMyLostFoundClaims = async (token) => (await api.get('/lost-found/claims/mine', { headers: { Authorization: `Bearer ${token}` } })).data
export const getLostFoundItemClaims = async (id, token) => (await api.get(`/lost-found/${id}/claims`, { headers: { Authorization: `Bearer ${token}` } })).data
export const updateLostFoundClaim = async (claimId, status, token) => (await api.patch(`/lost-found/claims/${claimId}/status`, { status }, { headers: { Authorization: `Bearer ${token}` } })).data
export const updateLostFoundRecovery = async (id, recoveryStatus, token) => (await api.patch(`/lost-found/${id}/recovery`, { recoveryStatus }, { headers: { Authorization: `Bearer ${token}` } })).data
export const reportLostFoundItem = async (id, reason, token) => (await api.post(`/lost-found/${id}/report`, { reason }, { headers: { Authorization: `Bearer ${token}` } })).data

export default api
