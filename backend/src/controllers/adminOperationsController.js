import mongoose from 'mongoose'
import Announcement from '../models/Announcement.js'
import AuditLog from '../models/AuditLog.js'
import Booking from '../models/Booking.js'
import Event from '../models/Event.js'
import LostFoundItem from '../models/LostFoundItem.js'
import Message from '../models/Message.js'
import Notification from '../models/Notification.js'
import PermissionRequest from '../models/PermissionRequest.js'
import Post from '../models/Post.js'
import Report from '../models/Report.js'
import Resource from '../models/Resource.js'
import ResourceRequest from '../models/ResourceRequest.js'
import StudyGroup from '../models/StudyGroup.js'
import User from '../models/User.js'

const ADMIN_ID = 'campusloop-admin'
const safeRegex = (value = '') => new RegExp(value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')

const audit = async (req, action, targetType, targetId = '', targetLabel = '', details = '') => {
  await AuditLog.create({
    actor: req.adminUser?.name || 'CampusLoop Admin',
    actorEmail: req.adminUser?.email || process.env.ADMIN_EMAIL || '',
    action,
    targetType,
    targetId: String(targetId || ''),
    targetLabel,
    details,
  })
}

const rangeStart = (days) => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))
  return start
}

const dailyCounts = async (Model, start) => Model.aggregate([
  { $match: { createdAt: { $gte: start } } },
  { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
])

export const getAdminOverview = async (req, res, next) => {
  try {
    const requestedDays = Number.parseInt(req.query.days, 10)
    const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 7
    const start = rangeStart(days)
    const [
      students, resources, availableResources, events, pendingEvents,
      posts, groups, openLostFound, pendingBookings, pendingResourceRequests,
      pendingPermissions, openReports, userDaily, eventDaily, postDaily, resourceDaily, recentActivity,
      recentStudents, recentEvents, recentResources, departmentBreakdown, totalRegistrations,
    ] = await Promise.all([
      User.countDocuments(), Resource.countDocuments(), Resource.countDocuments({ status: 'Available' }),
      Event.countDocuments(), Event.countDocuments({ status: 'Pending' }), Post.countDocuments(),
      StudyGroup.countDocuments(), LostFoundItem.countDocuments({ status: 'Open' }),
      Booking.countDocuments({ status: 'Pending' }), ResourceRequest.countDocuments({ status: 'Pending' }),
      PermissionRequest.countDocuments({ status: 'Pending' }), Report.countDocuments({ status: { $in: ['Open', 'In review'] } }),
      dailyCounts(User, start), dailyCounts(Event, start), dailyCounts(Post, start), dailyCounts(Resource, start),
      AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
      User.find().select('name department year course avatar createdAt').sort({ createdAt: -1 }).limit(5).lean(),
      Event.find({ status: 'Approved', date: { $gte: new Date().toISOString().slice(0, 10) } }).select('title date time location organizer attendees status').sort({ date: 1, time: 1 }).limit(5).lean(),
      Resource.find().select('title category type owner createdAt downloads status').sort({ createdAt: -1 }).limit(5).lean(),
      User.aggregate([{ $match: { department: { $nin: ['', null] } } }, { $group: { _id: '$department', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 6 }]),
      Event.aggregate([{ $match: { status: 'Approved' } }, { $project: { count: { $size: { $ifNull: ['$attendees', []] } } } }, { $group: { _id: null, total: { $sum: '$count' } } }]),
    ])

    const byDay = (items) => new Map(items.map((item) => [item._id, item.count]))
    const userMap = byDay(userDaily)
    const eventMap = byDay(eventDaily)
    const postMap = byDay(postDaily)
    const resourceMap = byDay(resourceDaily)
    const trend = Array.from({ length: days }, (_, index) => {
      const day = new Date(start)
      day.setDate(start.getDate() + index)
      const key = day.toISOString().slice(0, 10)
      return { date: key, students: userMap.get(key) || 0, events: eventMap.get(key) || 0, posts: postMap.get(key) || 0, resources: resourceMap.get(key) || 0 }
    })

    return res.json({
      success: true,
      updatedAt: new Date().toISOString(),
      stats: {
        students, resources, availableResources, events, pendingEvents, posts, groups,
        openLostFound, pendingBookings, pendingResourceRequests, pendingPermissions, openReports,
      },
      trend,
      recentActivity,
      rangeDays: days,
      insights: {
        recentStudents,
        upcomingEvents: recentEvents,
        recentResources,
        departments: departmentBreakdown,
        totalRegistrations: totalRegistrations[0]?.total || 0,
      },
    })
  } catch (error) { return next(error) }
}

export const getAdminEvents = async (req, res, next) => {
  try {
    const filter = {}
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status
    if (req.query.search) {
      const regex = safeRegex(req.query.search)
      filter.$or = [{ title: regex }, { organizer: regex }, { location: regex }, { description: regex }]
    }
    const events = await Event.find(filter).sort({ createdAt: -1 }).limit(200).lean()
    return res.json({ success: true, events: events.map((event) => ({ ...event, status: event.status || 'Approved' })) })
  } catch (error) { return next(error) }
}

export const createAdminEvent = async (req, res, next) => {
  try {
    const { title, date, time, location, description } = req.body
    if (![title, date, time, location, description].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ success: false, message: 'Title, date, time, location and description are required.' })
    }
    const event = await Event.create({
      ...req.body,
      title: title.trim(), date, time, location: location.trim(), description: description.trim(),
      organizer: (req.body.organizer || 'CampusLoop Administration').trim(),
      ownerClerkId: ADMIN_ID,
      status: 'Approved',
    })
    await audit(req, 'Published a campus event', 'event', event._id, event.title)
    return res.status(201).json({ success: true, event })
  } catch (error) { return next(error) }
}

export const reviewAdminEvent = async (req, res, next) => {
  try {
    const { status, reviewNote = '' } = req.body
    if (!['Approved', 'Rejected', 'Pending'].includes(status)) return res.status(400).json({ success: false, message: 'Choose Approved, Rejected or Pending.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' })
    const event = await Event.findByIdAndUpdate(req.params.id, { status, reviewNote, reviewedAt: new Date() }, { returnDocument: 'after', runValidators: true })
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' })
    await audit(req, `${status} an event`, 'event', event._id, event.title, reviewNote)
    return res.json({ success: true, event })
  } catch (error) { return next(error) }
}

export const deleteAdminEvent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' })
    const event = await Event.findByIdAndDelete(req.params.id)
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' })
    await audit(req, 'Deleted an event', 'event', event._id, event.title)
    return res.json({ success: true })
  } catch (error) { return next(error) }
}

export const getAdminApprovals = async (req, res, next) => {
  try {
    const [events, bookings, resourceRequests, permissions] = await Promise.all([
      Event.find({ status: 'Pending' }).sort({ createdAt: 1 }).lean(),
      Booking.find({ status: 'Pending' }).sort({ createdAt: 1 }).lean(),
      ResourceRequest.find({ status: 'Pending' }).populate('resourceId').sort({ createdAt: 1 }).lean(),
      PermissionRequest.find({ status: 'Pending' }).sort({ createdAt: 1 }).lean(),
    ])
    const userIds = [...new Set([...bookings.map((item) => item.userId), ...permissions.map((item) => item.requesterClerkId)])]
    const users = await User.find({ clerkId: { $in: userIds } }).select('clerkId name email department').lean()
    const userMap = new Map(users.map((user) => [user.clerkId, user]))
    return res.json({
      success: true,
      approvals: {
        events,
        bookings: bookings.map((item) => ({ ...item, requester: userMap.get(item.userId) || null })),
        resourceRequests,
        permissions: permissions.map((item) => ({ ...item, requester: userMap.get(item.requesterClerkId) || null })),
      },
    })
  } catch (error) { return next(error) }
}

export const reviewBooking = async (req, res, next) => {
  try {
    const { status, reviewNote = '' } = req.body
    if (!['Approved', 'Rejected'].includes(status)) return res.status(400).json({ success: false, message: 'Choose Approved or Rejected.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid booking ID.' })
    const booking = await Booking.findOneAndUpdate({ _id: req.params.id, status: 'Pending' }, { status, reviewNote, reviewedAt: new Date() }, { returnDocument: 'after' })
    if (!booking) return res.status(404).json({ success: false, message: 'Pending booking not found.' })
    await audit(req, `${status} a facility booking`, 'booking', booking._id, booking.facility, reviewNote)
    return res.json({ success: true, booking })
  } catch (error) { return next(error) }
}

export const reviewPermission = async (req, res, next) => {
  try {
    const { status, reviewNote = '' } = req.body
    if (!['Approved', 'Rejected'].includes(status)) return res.status(400).json({ success: false, message: 'Choose Approved or Rejected.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid request ID.' })
    const item = await PermissionRequest.findOneAndUpdate({ _id: req.params.id, status: 'Pending' }, { status, reviewNote, reviewedAt: new Date() }, { returnDocument: 'after' })
    if (!item) return res.status(404).json({ success: false, message: 'Pending permission request not found.' })
    await audit(req, `${status} a permission request`, 'permission', item._id, item.permissionType, reviewNote)
    return res.json({ success: true, request: item })
  } catch (error) { return next(error) }
}

export const reviewResourceRequest = async (req, res, next) => {
  try {
    const { status } = req.body
    if (!['Approved', 'Rejected'].includes(status)) return res.status(400).json({ success: false, message: 'Choose Approved or Rejected.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid request ID.' })
    const request = await ResourceRequest.findOneAndUpdate({ _id: req.params.id, status: 'Pending' }, { status }, { returnDocument: 'after' }).populate('resourceId')
    if (!request) return res.status(404).json({ success: false, message: 'Pending resource request not found.' })
    await audit(req, `${status} a resource request`, 'resource request', request._id, request.resourceId?.title || '')
    return res.json({ success: true, request })
  } catch (error) { return next(error) }
}

export const getAdminBookings = async (req, res, next) => {
  try {
    const filter = req.query.status && req.query.status !== 'All' ? { status: req.query.status } : {}
    const bookings = await Booking.find(filter).sort({ createdAt: -1 }).limit(200).lean()
    const users = await User.find({ clerkId: { $in: [...new Set(bookings.map((item) => item.userId))] } }).select('clerkId name email department').lean()
    const userMap = new Map(users.map((user) => [user.clerkId, user]))
    return res.json({ success: true, bookings: bookings.map((item) => ({ ...item, requester: userMap.get(item.userId) || null })) })
  } catch (error) { return next(error) }
}

export const getAdminLostFound = async (req, res, next) => {
  try {
    const filter = req.query.status && req.query.status !== 'All' ? { status: req.query.status } : {}
    const items = await LostFoundItem.find(filter).sort({ createdAt: -1 }).limit(200).lean()
    return res.json({ success: true, items })
  } catch (error) { return next(error) }
}

export const updateLostFound = async (req, res, next) => {
  try {
    if (!['Open', 'Resolved'].includes(req.body.status)) return res.status(400).json({ success: false, message: 'Choose Open or Resolved.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    const item = await LostFoundItem.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: 'after', runValidators: true })
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found.' })
    await audit(req, `Marked a lost-and-found listing ${item.status.toLowerCase()}`, 'lost-and-found', item._id, item.title)
    return res.json({ success: true, item })
  } catch (error) { return next(error) }
}

export const deleteLostFound = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    const item = await LostFoundItem.findByIdAndDelete(req.params.id)
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found.' })
    await audit(req, 'Removed a lost-and-found listing', 'lost-and-found', item._id, item.title)
    return res.json({ success: true })
  } catch (error) { return next(error) }
}

export const getAdminPosts = async (req, res, next) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).limit(200).lean()
    return res.json({ success: true, posts })
  } catch (error) { return next(error) }
}

export const deleteAdminPost = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid post ID.' })
    const post = await Post.findByIdAndDelete(req.params.id)
    if (!post) return res.status(404).json({ success: false, message: 'Post not found.' })
    await audit(req, 'Removed a campus feed post', 'post', post._id, post.title)
    return res.json({ success: true })
  } catch (error) { return next(error) }
}

export const getAdminGroups = async (req, res, next) => {
  try {
    const groups = await StudyGroup.find().sort({ createdAt: -1 }).limit(200).lean()
    return res.json({ success: true, groups })
  } catch (error) { return next(error) }
}

export const deleteAdminGroup = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid group ID.' })
    const group = await StudyGroup.findByIdAndDelete(req.params.id)
    if (!group) return res.status(404).json({ success: false, message: 'Study group not found.' })
    await audit(req, 'Removed a study group', 'study group', group._id, group.name)
    return res.json({ success: true })
  } catch (error) { return next(error) }
}

export const getAdminAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find().sort({ pinned: -1, createdAt: -1 }).limit(200).lean()
    return res.json({ success: true, announcements })
  } catch (error) { return next(error) }
}

export const createAdminAnnouncement = async (req, res, next) => {
  try {
    const { title, message, audience = 'Everyone', category = 'Campus update' } = req.body
    if (!title?.trim() || !message?.trim()) return res.status(400).json({ success: false, message: 'Title and message are required.' })
    if (!['Everyone', 'Students'].includes(audience)) return res.status(400).json({ success: false, message: 'Invalid audience.' })
    const announcement = await Announcement.create({ title: title.trim(), message: message.trim(), audience, category, createdBy: req.adminUser.email })
    await Post.create({
      authorClerkId: ADMIN_ID,
      author: 'CampusLoop Administration',
      initials: 'CL',
      department: 'Official announcement',
      category: 'Announcement',
      title: title.trim(),
      content: message.trim(),
    })
    const users = await User.find({ clerkId: { $exists: true, $ne: '' } }).select('clerkId').lean()
    if (users.length) {
      await Notification.insertMany(users.map((user) => ({ userId: user.clerkId, title: title.trim(), message: message.trim().slice(0, 1000), type: 'announcement', link: '/feed' })), { ordered: false })
    }
    await audit(req, 'Published a campus announcement', 'announcement', announcement._id, announcement.title)
    return res.status(201).json({ success: true, announcement, notifiedStudents: users.length })
  } catch (error) { return next(error) }
}

export const deleteAdminAnnouncement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid announcement ID.' })
    const announcement = await Announcement.findByIdAndDelete(req.params.id)
    if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found.' })
    await audit(req, 'Deleted a campus announcement', 'announcement', announcement._id, announcement.title)
    return res.json({ success: true })
  } catch (error) { return next(error) }
}

export const getAdminMessages = async (req, res, next) => {
  try {
    const messages = await Message.find({ $or: [{ senderId: ADMIN_ID }, { recipientId: ADMIN_ID }] }).sort({ createdAt: -1 }).limit(1000).lean()
    const latestByStudent = new Map()
    for (const message of messages) {
      const studentId = message.senderId === ADMIN_ID ? message.recipientId : message.senderId
      if (studentId !== ADMIN_ID && !latestByStudent.has(studentId)) latestByStudent.set(studentId, message)
    }
    const ids = [...latestByStudent.keys()]
    const users = await User.find({ clerkId: { $in: ids } }).select('clerkId name email department avatar').lean()
    const userMap = new Map(users.map((user) => [user.clerkId, user]))
    const conversations = ids.map((id) => ({ student: userMap.get(id) || { clerkId: id, name: 'Campus member' }, lastMessage: latestByStudent.get(id) }))
    return res.json({ success: true, conversations })
  } catch (error) { return next(error) }
}

export const getAdminConversation = async (req, res, next) => {
  try {
    const { studentId } = req.params
    const messages = await Message.find({ $or: [{ senderId: ADMIN_ID, recipientId: studentId }, { senderId: studentId, recipientId: ADMIN_ID }] }).sort({ createdAt: 1 }).limit(500).lean()
    return res.json({ success: true, messages: messages.map((message) => ({ id: message._id, text: message.text, time: message.createdAt, sender: message.senderId === ADMIN_ID ? 'admin' : 'student' })) })
  } catch (error) { return next(error) }
}

export const sendAdminMessage = async (req, res, next) => {
  try {
    const { studentId } = req.params
    const text = req.body.text?.trim()
    if (!text) return res.status(400).json({ success: false, message: 'Message text is required.' })
    if (!(await User.exists({ clerkId: studentId }))) return res.status(404).json({ success: false, message: 'Student account not found.' })
    const message = await Message.create({ senderId: ADMIN_ID, recipientId: studentId, text })
    await audit(req, 'Sent a student message', 'conversation', studentId, 'Student support conversation')
    return res.status(201).json({ success: true, message: { id: message._id, text: message.text, time: message.createdAt, sender: 'admin' } })
  } catch (error) { return next(error) }
}

export const getAdminAnalytics = async (req, res, next) => {
  try {
    const [departments, eventCategories, resourceCategories, postCategories, monthlyUsers] = await Promise.all([
      User.aggregate([{ $match: { department: { $nin: ['', null] } } }, { $group: { _id: '$department', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
      Event.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Resource.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Post.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      User.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 180 * 86400000) } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    ])
    return res.json({ success: true, analytics: { departments, eventCategories, resourceCategories, postCategories, monthlyUsers } })
  } catch (error) { return next(error) }
}

export const getAdminAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(250).lean()
    return res.json({ success: true, logs })
  } catch (error) { return next(error) }
}

export const getAdminReports = async (req, res, next) => {
  try {
    const reports = await Report.find().sort({ createdAt: -1 }).limit(250).lean()
    return res.json({ success: true, reports })
  } catch (error) { return next(error) }
}

export const updateAdminReport = async (req, res, next) => {
  try {
    const { status, resolution = '' } = req.body
    if (!['Open', 'In review', 'Resolved', 'Dismissed'].includes(status)) return res.status(400).json({ success: false, message: 'Choose a valid report status.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid report ID.' })
    const report = await Report.findByIdAndUpdate(req.params.id, { status, resolution, reviewedAt: new Date() }, { returnDocument: 'after', runValidators: true })
    if (!report) return res.status(404).json({ success: false, message: 'Report not found.' })
    await audit(req, `Marked a report ${status.toLowerCase()}`, 'report', report._id, report.subject, resolution)
    return res.json({ success: true, report })
  } catch (error) { return next(error) }
}

