import { getAuth } from '../utils/getAuth.js'
import mongoose from 'mongoose'
import Resource from '../models/Resource.js'
import ResourceRequest from '../models/ResourceRequest.js'
import User from '../models/User.js'
import createNotification from '../utils/createNotification.js'

const profileSummary = (user) => user ? { clerkId: user.clerkId, name: user.name, avatar: user.avatar, department: user.department, year: user.year } : null
const addActivity = (request, action, description, userId, userName) => request.activities.push({ action, description, actorClerkId: userId, actorName: userName || 'Student', createdAt: new Date() })

export const createResourceRequest = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { resourceId, message = '', durationDays } = req.body
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in to request a resource.' })
    if (!mongoose.isValidObjectId(resourceId)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' })
    if (typeof message !== 'string' || message.length > 500) return res.status(400).json({ success: false, message: 'Request message must be 500 characters or less.' })
    const resource = await Resource.findById(resourceId)
    if (!resource) return res.status(404).json({ success: false, message: 'Resource not found.' })
    if (resource.status !== 'Available') return res.status(400).json({ success: false, message: 'This resource is currently unavailable.' })
    const ownerQuery = mongoose.isValidObjectId(resource.ownerClerkId)
      ? { $or: [{ _id: resource.ownerClerkId }, { clerkId: resource.ownerClerkId }] }
      : { clerkId: resource.ownerClerkId }
    const owner = await User.findOne(ownerQuery).select('_id')
    if (owner && owner._id.equals(req.user._id)) return res.status(400).json({ success: false, message: 'You cannot request your own resource.' })
    const days = durationDays === undefined || durationDays === '' || durationDays === null ? null : Number(durationDays)
    if (days !== null && (!Number.isInteger(days) || days < 1 || days > 365)) return res.status(400).json({ success: false, message: 'Borrowing duration must be 1 to 365 days.' })
    const user = await User.findOne({ clerkId: userId })
    const requesterName = user?.name || 'Student'
    const submittedAt = new Date()
    const request = await ResourceRequest.create({ resourceId: resource._id, requesterClerkId: userId, requesterName, ownerClerkId: resource.ownerClerkId, message: message.trim(), requestType: resource.type, durationDays: days, activities: [{ action: 'Submitted', description: 'Request sent to the resource owner.', actorClerkId: userId, actorName: requesterName, createdAt: submittedAt }, { action: 'Delivered', description: 'Request added to the resource owner’s received requests.', actorClerkId: resource.ownerClerkId, actorName: resource.owner, createdAt: submittedAt }] })
    await createNotification({ userId: resource.ownerClerkId, title: 'New resource request', message: `${requesterName} requested ${resource.title}.`, type: 'resource', link: '/my-requests' })
    res.status(201).json({ success: true, message: 'Resource request sent successfully.', request })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'You have already requested this resource.' })
    next(error)
  }
}

export const getMyResourceRequests = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    const [sentRequests, receivedRequests] = await Promise.all([
      ResourceRequest.find({ requesterClerkId: userId }).populate('resourceId').sort({ createdAt: -1 }),
      ResourceRequest.find({ ownerClerkId: userId }).populate('resourceId').sort({ createdAt: -1 }),
    ])
    const now = Date.now()
    for (const request of sentRequests) {
      if (request.status === 'Borrowed' && request.expectedReturnAt && !request.returnReminderSentAt && request.expectedReturnAt.getTime() > now && request.expectedReturnAt.getTime() - now <= 86400000) {
        request.returnReminderSentAt = new Date()
        await request.save()
        await createNotification({ userId, title: 'Return deadline coming up', message: `${request.resourceId?.title || 'A borrowed resource'} is due back within 24 hours.`, type: 'resource', link: '/my-requests' })
      }
    }
    const peopleIds = [...new Set([userId, ...sentRequests.map((item) => item.ownerClerkId), ...receivedRequests.map((item) => item.requesterClerkId)])]
    const people = await User.find({ clerkId: { $in: peopleIds } }).select('clerkId name avatar department year').lean()
    const peopleById = new Map(people.map((person) => [person.clerkId, profileSummary(person)]))
    const attachProfiles = (items, sent) => items.map((item) => {
      const record = item.toObject()
      return { ...record, ownerProfile: peopleById.get(item.ownerClerkId) || null, requesterProfile: peopleById.get(item.requesterClerkId) || null, ...(sent ? { ownerName: peopleById.get(item.ownerClerkId)?.name || 'Student' } : {}) }
    })
    res.status(200).json({ success: true, sentRequests: attachProfiles(sentRequests, true), receivedRequests: attachProfiles(receivedRequests, false) })
  } catch (error) { next(error) }
}

export const updateResourceRequestStatus = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { id } = req.params
    const { status, expectedReturnAt, durationDays, ownerResponse = '' } = req.body
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid request ID.' })
    const request = await ResourceRequest.findById(id).populate('resourceId')
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' })
    const isOwner = request.ownerClerkId === userId
    const isRequester = request.requesterClerkId === userId
    if (!isOwner && !isRequester) return res.status(403).json({ success: false, message: 'You cannot update this request.' })
    const actor = await User.findOne({ clerkId: userId }).select('name').lean()
    const actorName = actor?.name || 'Student'
    const previousStatus = request.status
    let notificationUserId = ''
    let notificationTitle = 'Resource request updated'
    let notificationMessage = ''
    if (['Approved', 'Rejected'].includes(status) && isOwner && previousStatus === 'Pending') {
      if (status === 'Approved' && request.resourceId?.status === 'Unavailable') return res.status(409).json({ success: false, message: 'This resource has already been reserved or borrowed.' })
      request.status = status
      request.ownerResponse = typeof ownerResponse === 'string' ? ownerResponse.trim().slice(0, 500) : ''
      if (status === 'Approved') {
        const days = durationDays === undefined || durationDays === '' ? request.durationDays : Number(durationDays)
        if (days !== null && days !== undefined && (!Number.isInteger(days) || days < 1 || days > 365)) return res.status(400).json({ success: false, message: 'Borrowing duration must be 1 to 365 days.' })
        if (days) {
          request.durationDays = days
          const dueDate = expectedReturnAt ? new Date(expectedReturnAt) : new Date(Date.now() + days * 86400000)
          if (Number.isNaN(dueDate.getTime()) || dueDate <= new Date()) return res.status(400).json({ success: false, message: 'Expected return date must be in the future.' })
          request.expectedReturnAt = dueDate
        }
        if (request.resourceId) { request.resourceId.status = 'Unavailable'; await request.resourceId.save() }
        notificationMessage = `Your request for ${request.resourceId?.title || 'a resource'} was accepted.`
      } else notificationMessage = `Your request for ${request.resourceId?.title || 'a resource'} was declined.`
      notificationUserId = request.requesterClerkId
    } else if (status === 'Cancelled' && isRequester && previousStatus === 'Pending') {
      request.status = 'Cancelled'
      notificationTitle = 'Resource request cancelled'
      notificationMessage = `${actorName} cancelled the request for ${request.resourceId?.title || 'a resource'}.`
      notificationUserId = request.ownerClerkId
    } else if (status === 'Borrowed' && isOwner && previousStatus === 'Approved') {
      request.status = 'Borrowed'; request.borrowedAt = new Date()
      if (request.resourceId) { request.resourceId.status = 'Unavailable'; await request.resourceId.save() }
      notificationMessage = `${request.resourceId?.title || 'Your resource'} has been marked as picked up.`
      notificationUserId = request.requesterClerkId
    } else if (status === 'Return Requested' && isRequester && previousStatus === 'Borrowed') {
      request.status = 'Return Requested'
      notificationTitle = 'Return requested'
      notificationMessage = `${actorName} requested to return ${request.resourceId?.title || 'a resource'}.`
      notificationUserId = request.ownerClerkId
    } else if (status === 'Returned' && isOwner && previousStatus === 'Return Requested') {
      request.status = 'Returned'; request.returnedAt = new Date()
      notificationTitle = 'Resource return confirmed'
      notificationMessage = `${request.resourceId?.title || 'The resource'} return was confirmed. Please complete the request.`
      notificationUserId = request.requesterClerkId
      if (request.resourceId) { request.resourceId.status = 'Available'; await request.resourceId.save() }
    } else if (status === 'Completed' && (isOwner || isRequester) && previousStatus === 'Returned') {
      request.status = 'Completed'; request.completedAt = new Date()
      notificationTitle = 'Request completed'
      notificationMessage = `${request.resourceId?.title || 'The resource request'} has been completed.`
      notificationUserId = isOwner ? request.requesterClerkId : request.ownerClerkId
    } else {
      return res.status(400).json({ success: false, message: 'This status change is not allowed for your role or the current request status.' })
    }
    addActivity(request, request.status, `${actorName} updated the request from ${previousStatus} to ${request.status}.`, userId, actorName)
    await request.save()
    if (notificationUserId) await createNotification({ userId: notificationUserId, title: notificationTitle, message: notificationMessage, type: 'resource', link: '/my-requests' })
    res.status(200).json({ success: true, message: `Request ${request.status.toLowerCase()} successfully.`, request })
  } catch (error) { next(error) }
}
