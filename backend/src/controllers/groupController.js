import { getAuth } from '../utils/getAuth.js'
import mongoose from 'mongoose'
import StudyGroup from '../models/StudyGroup.js'
import GroupActivity from '../models/GroupActivity.js'
import User from '../models/User.js'
import createNotification from '../utils/createNotification.js'
import { deleteCampusAttachment, uploadCampusAttachment } from '../utils/cloudinary.js'

const shape = (group, userId, savedIds = [], profiles = []) => {
  const isMember = Boolean(userId && group.members.includes(userId))
  const isOwner = Boolean(userId && group.ownerClerkId === userId)
  const data = { ...group.toObject(), id: group._id.toString(), members: group.members.length, joined: isMember, joinRequestStatus: userId && group.joinRequests.some((request) => request.userId === userId) ? 'Pending' : '', saved: savedIds.includes(group._id.toString()), initials: group.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() }
  if (isMember || isOwner) { data.memberIds = group.members; data.memberProfiles = profiles.filter((profile) => group.members.includes(profile.clerkId)) }
  else { delete data.joinRequests; delete data.members; data.memberCount = group.members.length; if (group.visibility === 'Private') { delete data.rules; delete data.requirements; delete data.topics; delete data.memberIds; delete data.location; delete data.schedule; delete data.time; delete data.course; delete data.department; delete data.semester; delete data.academicYear } }
  if (!isOwner) delete data.joinRequests
  return data
}
const validCover = (image) => image && typeof image.dataUrl === 'string' && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z\d+/]+=*$/.test(image.dataUrl) && ['image/jpeg', 'image/png', 'image/webp'].includes(image.mimeType) && typeof image.name === 'string' && image.name.trim().length > 0 && image.name.length <= 255
const validId = (id) => mongoose.isValidObjectId(id)

export const listGroups = async (req, res, next) => {
  try {
    const userId = req.auth?.userId
    const savedIds = userId ? (await User.findOne({ clerkId: userId }).select('savedStudyGroupIds').lean())?.savedStudyGroupIds || [] : []
    const groups = await StudyGroup.find().sort({ createdAt: -1 })
    const memberIds = [...new Set(groups.filter((group) => group.ownerClerkId === userId || group.members.includes(userId)).flatMap((group) => group.members))]
    const profiles = memberIds.length ? await User.find({ clerkId: { $in: memberIds } }).select('clerkId name avatar headline').lean() : []
    res.json({ success: true, groups: groups.map((group) => shape(group, userId, savedIds, profiles)) })
  } catch (error) { next(error) }
}

export const createGroup = async (req, res, next) => {
  let uploaded
  try {
    const { userId } = getAuth(req)
    const body = req.body
    const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
    if (!subject || subject.length > 120) return res.status(400).json({ success: false, message: 'Add a study group subject up to 120 characters.' })
    if (typeof body.name !== 'string' || !body.name.trim() || typeof body.description !== 'string' || !body.description.trim() || typeof body.schedule !== 'string' || !body.schedule.trim() || typeof body.time !== 'string' || !body.time.trim() || typeof body.location !== 'string' || !body.location.trim()) return res.status(400).json({ success: false, message: 'Complete the required group details.' })
    if (body.name.length > 120 || body.description.length > 3000 || body.schedule.length > 160 || body.time.length > 80 || body.location.length > 240) return res.status(400).json({ success: false, message: 'One or more group fields exceed their allowed length.' })
    if (body.coverImage) {
      if (!validCover(body.coverImage) || Buffer.from(body.coverImage.dataUrl.split(',')[1], 'base64').length > 2 * 1024 * 1024) return res.status(400).json({ success: false, message: 'Use a JPEG, PNG, or WebP cover image up to 2 MB.' })
      uploaded = await uploadCampusAttachment({ ...body.coverImage, name: body.coverImage.name.trim() })
    }
    const profile = await User.findOne({ clerkId: userId }).select('name').lean()
    const group = await StudyGroup.create({ name: body.name.trim(), subject, description: body.description.trim(), schedule: body.schedule.trim(), time: body.time.trim(), location: body.location.trim(), capacity: Math.max(2, Math.min(500, Number(body.capacity) || 15)), level: typeof body.level === 'string' ? body.level.trim().slice(0, 80) : 'All Levels', category: typeof body.category === 'string' ? body.category.trim().slice(0, 80) || 'Other' : 'Other', course: typeof body.course === 'string' ? body.course.trim().slice(0, 120) : '', department: typeof body.department === 'string' ? body.department.trim().slice(0, 120) : '', semester: typeof body.semester === 'string' ? body.semester.trim().slice(0, 40) : '', academicYear: typeof body.academicYear === 'string' ? body.academicYear.trim().slice(0, 40) : '', topics: Array.isArray(body.topics) ? body.topics.slice(0, 30).filter((topic) => typeof topic === 'string').map((topic) => topic.trim().slice(0, 80)).filter(Boolean) : [], visibility: body.visibility === 'Private' ? 'Private' : 'Public', requirements: typeof body.requirements === 'string' ? body.requirements.trim().slice(0, 1000) : '', rules: typeof body.rules === 'string' ? body.rules.trim().slice(0, 1500) : '', meetingType: body.meetingType === 'Online' ? 'Online' : 'Offline', coverImage: uploaded, ownerClerkId: userId, ownerName: profile?.name || 'Student', members: [userId] })
    res.status(201).json({ success: true, group: shape(group, userId) })
  } catch (error) {
    if (uploaded) await deleteCampusAttachment(uploaded).catch(() => {})
    next(error)
  }
}

export const toggleGroupMembership = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid group ID.' })
    const group = await StudyGroup.findById(req.params.id)
    if (!group) return res.status(404).json({ success: false, message: 'Study group not found.' })
    if (group.members.includes(userId)) {
      if (group.ownerClerkId === userId) return res.status(400).json({ success: false, message: 'Group owners cannot leave their group.' })
      group.members.pull(userId)
    } else if (group.visibility === 'Private') {
      const request = group.joinRequests.find((item) => item.userId === userId)
      if (request) group.joinRequests.pull(request._id)
      else {
        if (group.members.length >= group.capacity) return res.status(409).json({ success: false, message: 'This group is full.' })
        const profile = await User.findOne({ clerkId: userId }).select('name').lean()
        group.joinRequests.push({ userId, name: profile?.name || 'Student' })
        group.$locals.requestNotification = profile?.name || 'A student'
      }
    } else {
      if (group.members.length >= group.capacity) return res.status(409).json({ success: false, message: 'This group is full.' })
      group.members.addToSet(userId)
    }
    await group.save()
    if (group.$locals.requestNotification) await createNotification({ userId: group.ownerClerkId, title: 'Study group request', message: `${group.$locals.requestNotification} requested to join ${group.name}.`, type: 'campus', link: '/study-groups' })
    const savedIds = (await User.findOne({ clerkId: userId }).select('savedStudyGroupIds').lean())?.savedStudyGroupIds || []
    res.json({ success: true, group: shape(group, userId, savedIds) })
  } catch (error) { next(error) }
}

export const toggleSavedGroup = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid group ID.' })
    const group = await StudyGroup.findById(req.params.id)
    if (!group) return res.status(404).json({ success: false, message: 'Study group not found.' })
    const user = await User.findOne({ clerkId: userId })
    if (!user) return res.status(404).json({ success: false, message: 'Student profile not found.' })
    const id = group._id.toString(); const saved = user.savedStudyGroupIds.includes(id)
    if (saved) user.savedStudyGroupIds.pull(id); else user.savedStudyGroupIds.addToSet(id)
    await user.save()
    res.json({ success: true, saved: !saved })
  } catch (error) { next(error) }
}

export const reviewGroupJoinRequest = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid group ID.' })
    const { requesterId, decision } = req.body
    if (!['Accepted', 'Rejected'].includes(decision) || typeof requesterId !== 'string') return res.status(400).json({ success: false, message: 'Invalid request decision.' })
    const group = await StudyGroup.findById(req.params.id)
    if (!group) return res.status(404).json({ success: false, message: 'Study group not found.' })
    if (group.ownerClerkId !== userId) return res.status(403).json({ success: false, message: 'Only the group owner can review requests.' })
    const requestIndex = group.joinRequests.findIndex((request) => request.userId === requesterId)
    if (requestIndex < 0) return res.status(404).json({ success: false, message: 'Join request not found.' })
    if (decision === 'Accepted') {
      if (group.members.length >= group.capacity) return res.status(409).json({ success: false, message: 'This group is full.' })
      group.members.addToSet(requesterId)
    }
    group.joinRequests.splice(requestIndex, 1)
    await group.save()
    await createNotification({ userId: requesterId, title: `Study group request ${decision.toLowerCase()}`, message: `Your request to join ${group.name} was ${decision.toLowerCase()}.`, type: 'campus', link: '/study-groups' })
    res.json({ success: true, group: shape(group, userId), requesterId, decision })
  } catch (error) { next(error) }
}

export const removeGroupMember = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!validId(req.params.id) || typeof req.params.memberId !== 'string') return res.status(400).json({ success: false, message: 'Invalid group or member ID.' })
    const group = await StudyGroup.findById(req.params.id)
    if (!group) return res.status(404).json({ success: false, message: 'Study group not found.' })
    if (group.ownerClerkId !== userId) return res.status(403).json({ success: false, message: 'Only the group owner can manage members.' })
    if (req.params.memberId === group.ownerClerkId) return res.status(400).json({ success: false, message: 'The group owner cannot be removed.' })
    if (!group.members.includes(req.params.memberId)) return res.status(404).json({ success: false, message: 'Group member not found.' })
    group.members.pull(req.params.memberId)
    await group.save()
    await createNotification({ userId: req.params.memberId, title: 'Study group membership updated', message: `You were removed from ${group.name} by its owner.`, type: 'campus', link: '/study-groups' })
    res.json({ success: true, group: shape(group, userId) })
  } catch (error) { next(error) }
}

export const listGroupActivities = async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid group ID.' })
    const { userId } = getAuth(req)
    const group = await StudyGroup.findById(req.params.id)
    if (!group || !group.members.includes(userId)) return res.status(403).json({ success: false, message: 'Join this group to view its activities.' })
    const type = ['discussion', 'resource', 'session', 'task', 'announcement'].includes(req.query.type) ? req.query.type : undefined
    const activities = await GroupActivity.find({ groupId: group._id, ...(type ? { type } : {}) }).sort({ pinned: -1, createdAt: -1 }).lean()
    res.json({ success: true, activities })
  } catch (error) { next(error) }
}

export const createGroupActivity = async (req, res, next) => {
  let uploaded
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid group ID.' })
    const { userId } = getAuth(req)
    const group = await StudyGroup.findById(req.params.id)
    if (!group || !group.members.includes(userId)) return res.status(403).json({ success: false, message: 'Join this group to share an activity.' })
    const { type, title, description = '' } = req.body
    if (!['discussion', 'resource', 'session', 'task', 'announcement'].includes(type) || typeof title !== 'string' || !title.trim() || title.length > 160 || typeof description !== 'string' || description.length > 4000) return res.status(400).json({ success: false, message: 'Check the activity title, type, and description.' })
    const ownerOnly = ['announcement', 'task', 'session'].includes(type)
    if (ownerOnly && group.ownerClerkId !== userId) return res.status(403).json({ success: false, message: 'Only the group owner can create this activity.' })
    if (type === 'session' && (!req.body.sessionDate || !Number.isFinite(new Date(req.body.sessionDate).getTime()) || new Date(req.body.sessionDate) <= new Date() || typeof req.body.startTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(req.body.startTime) || typeof req.body.endTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(req.body.endTime) || req.body.endTime <= req.body.startTime)) return res.status(400).json({ success: false, message: 'Set a future session date, valid start time, and end time after it.' })
    if (type === 'task' && req.body.deadline && !Number.isFinite(new Date(req.body.deadline).getTime())) return res.status(400).json({ success: false, message: 'Enter a valid task deadline.' })
    if (req.body.attachment) {
      const file = req.body.attachment
      const allowedTypes = new Set(['application/pdf', 'text/plain', 'text/csv', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'image/jpeg', 'image/png', 'image/webp'])
      const valid = file && typeof file.name === 'string' && file.name.trim().length > 0 && file.name.length <= 255 && allowedTypes.has(file.mimeType) && typeof file.dataUrl === 'string' && file.dataUrl.startsWith(`data:${file.mimeType};base64,`) && /^data:[\w.+/-]+;base64,[A-Za-z\d+/]+=*$/.test(file.dataUrl) && Buffer.from(file.dataUrl.split(',')[1], 'base64').length <= 7 * 1024 * 1024
      if (!valid) return res.status(400).json({ success: false, message: 'Choose a valid file up to 8 MB.' })
      uploaded = await uploadCampusAttachment(file)
    }
    const profile = await User.findOne({ clerkId: userId }).select('name').lean()
    const activity = await GroupActivity.create({ groupId: group._id, type, title: title.trim(), description: description.trim(), creatorId: userId, creatorName: profile?.name || 'Student', attachment: uploaded, sessionDate: type === 'session' ? new Date(req.body.sessionDate) : null, startTime: type === 'session' ? req.body.startTime.slice(0, 20) : '', endTime: type === 'session' ? req.body.endTime.slice(0, 20) : '', meetingType: req.body.meetingType === 'Online' ? 'Online' : 'Offline', meetingLocation: typeof req.body.meetingLocation === 'string' ? req.body.meetingLocation.trim().slice(0, 300) : '', participantLimit: Math.max(0, Math.min(500, Number(req.body.participantLimit) || 0)), deadline: type === 'task' && req.body.deadline ? new Date(req.body.deadline) : null, assigneeIds: Array.isArray(req.body.assigneeIds) ? req.body.assigneeIds.filter((id) => group.members.includes(id)) : [] })
    if (['announcement', 'session', 'task'].includes(type)) for (const memberId of group.members.filter((id) => id !== userId)) await createNotification({ userId: memberId, title: `New group ${type}`, message: `${group.name}: ${activity.title}`, type: 'campus', link: '/study-groups' })
    res.status(201).json({ success: true, activity })
  } catch (error) { if (uploaded) await deleteCampusAttachment(uploaded).catch(() => {}); next(error) }
}

export const updateGroupActivity = async (req, res, next) => {
  try {
    if (!validId(req.params.id) || !validId(req.params.activityId)) return res.status(400).json({ success: false, message: 'Invalid group or activity ID.' })
    const { userId } = getAuth(req)
    const group = await StudyGroup.findById(req.params.id)
    if (!group || !group.members.includes(userId)) return res.status(403).json({ success: false, message: 'Join this group to update activities.' })
    const activity = await GroupActivity.findOne({ _id: req.params.activityId, groupId: group._id })
    if (!activity) return res.status(404).json({ success: false, message: 'Group activity not found.' })
    const action = req.body.action
    if (action === 'comment') {
      const text = typeof req.body.text === 'string' ? req.body.text.trim() : ''
      if (!text || text.length > 1000) return res.status(400).json({ success: false, message: 'Write a comment up to 1000 characters.' })
      const profile = await User.findOne({ clerkId: userId }).select('name').lean()
      activity.comments.push({ userId, name: profile?.name || 'Student', text })
    } else if (action === 'like' && activity.type === 'discussion') {
      if (activity.likes.includes(userId)) activity.likes.pull(userId); else activity.likes.addToSet(userId)
    } else if (action === 'join-session' && activity.type === 'session') {
      if (activity.sessionDate <= new Date()) return res.status(409).json({ success: false, message: 'This session has already started.' })
      if (activity.participantLimit && activity.participants.length >= activity.participantLimit && !activity.participants.includes(userId)) return res.status(409).json({ success: false, message: 'This session is full.' })
      if (activity.participants.includes(userId)) activity.participants.pull(userId); else activity.participants.addToSet(userId)
    } else if (action === 'task-status' && activity.type === 'task') {
      if (!['To Do', 'In Progress', 'Under Review', 'Completed'].includes(req.body.taskStatus)) return res.status(400).json({ success: false, message: 'Invalid task status.' })
      if (group.ownerClerkId !== userId && !activity.assigneeIds.includes(userId)) return res.status(403).json({ success: false, message: 'Only the task owner or an assignee can update it.' })
      activity.taskStatus = req.body.taskStatus
    } else if (action === 'pin' && activity.type === 'discussion') {
      if (group.ownerClerkId !== userId) return res.status(403).json({ success: false, message: 'Only the group owner can pin discussions.' })
      activity.pinned = !activity.pinned
    } else return res.status(400).json({ success: false, message: 'Unsupported activity action.' })
    await activity.save()
    res.json({ success: true, activity })
  } catch (error) { next(error) }
}
