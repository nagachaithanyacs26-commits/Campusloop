import mongoose from 'mongoose'
import User from '../models/User.js'
import Message from '../models/Message.js'
import Resource from '../models/Resource.js'

const ADMIN_USER_ID = 'campusloop-admin'
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const userIds = (user) => [...new Set([
  user?._id?.toString(),
  user?.clerkId,
].filter((value) => typeof value === 'string' && value))]

async function findUserByIdentity(identity) {
  if (typeof identity !== 'string' || !identity.trim()) return null
  const value = identity.trim()
  const clauses = [{ clerkId: value }]
  if (mongoose.isValidObjectId(value)) clauses.unshift({ _id: value })
  return User.findOne({ $or: clauses }).select('_id clerkId name avatar department email')
}

async function findThreadMessages(currentUser, recipient) {
  const currentIds = userIds(currentUser)
  const recipientIds = recipient === ADMIN_USER_ID ? [ADMIN_USER_ID] : userIds(recipient)
  return Message.find({
    $or: [
      { senderId: { $in: currentIds }, recipientId: { $in: recipientIds } },
      { senderId: { $in: recipientIds }, recipientId: { $in: currentIds } },
    ],
  }).sort({ createdAt: 1 }).limit(500).lean()
}

const formatMessages = (messages, currentUser) => {
  const currentIds = userIds(currentUser)
  return messages.map((message) => ({
    id: message._id,
    text: message.text,
    time: message.createdAt,
    sender: currentIds.includes(String(message.senderId)) ? 'me' : 'them',
  }))
}

const formatConversation = (user) => {
  const name = user.name || 'Campus Member'
  return {
    id: user._id.toString(),
    name,
    avatar: user.avatar || '',
    initials: name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
    course: user.department || 'Campus Member',
  }
}

export const listConversations = async (req, res, next) => {
  try {
    const currentIds = userIds(req.user)
    const messages = await Message.find({
      $or: [
        { senderId: { $in: currentIds } },
        { recipientId: { $in: currentIds } },
      ],
    }).sort({ createdAt: -1 }).limit(500).lean()

    const latestByRecipient = new Map()
    for (const message of messages) {
      const otherId = currentIds.includes(String(message.senderId)) ? String(message.recipientId) : String(message.senderId)
      if (!latestByRecipient.has(otherId)) latestByRecipient.set(otherId, message)
    }

    const otherIds = [...latestByRecipient.keys()]
    const mongoIds = otherIds.filter((id) => mongoose.isValidObjectId(id))
    const users = await User.find({
      $or: [
        { _id: { $in: mongoIds } },
        { clerkId: { $in: otherIds } },
      ],
    }).select('_id clerkId name avatar department').lean()

    const userByIdentity = new Map()
    for (const user of users) {
      userByIdentity.set(user._id.toString(), user)
      if (user.clerkId) userByIdentity.set(user.clerkId, user)
    }

    const conversations = [...latestByRecipient.entries()].map(([otherId, message]) => {
      const user = userByIdentity.get(otherId)
      const name = otherId === ADMIN_USER_ID ? 'CampusLoop Administration' : (user?.name || 'Campus Member')
      return {
        id: user?._id?.toString() || otherId,
        name,
        avatar: user?.avatar || '',
        initials: otherId === ADMIN_USER_ID ? 'CL' : name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
        course: otherId === ADMIN_USER_ID ? 'Official campus account' : (user?.department || 'Campus Member'),
        lastMessage: message.text,
        time: message.createdAt,
        unread: 0,
      }
    })

    res.json({ success: true, conversations })
  } catch (error) { next(error) }
}

export const startConversation = async (req, res, next) => {
  try {
    const { email, resourceId, userId } = req.body || {}
    const candidates = [
      typeof email === 'string' && email.trim() ? 'email' : null,
      typeof resourceId === 'string' && resourceId.trim() ? 'resourceId' : null,
      typeof userId === 'string' && userId.trim() ? 'userId' : null,
    ].filter(Boolean)
    if (candidates.length !== 1) return res.status(400).json({ success: false, message: 'Provide one registered email, resource ID, or user ID.' })

    let recipient
    if (candidates[0] === 'email') {
      const normalizedEmail = email.trim().toLowerCase()
      if (!emailPattern.test(normalizedEmail)) return res.status(400).json({ success: false, message: 'Enter a valid student email address.' })
      recipient = await User.findOne({ email: normalizedEmail }).select('_id clerkId name avatar department email')
      if (!recipient) return res.status(404).json({ success: false, message: 'No CampusLoop account is registered with that email.' })
    } else if (candidates[0] === 'resourceId') {
      if (!mongoose.isValidObjectId(resourceId.trim())) return res.status(400).json({ success: false, message: 'That resource listing is invalid.' })
      const resource = await Resource.findById(resourceId.trim()).select('ownerClerkId')
      if (!resource?.ownerClerkId) return res.status(404).json({ success: false, message: 'The resource owner could not be found.' })
      recipient = await findUserByIdentity(resource.ownerClerkId)
      if (!recipient) return res.status(404).json({ success: false, message: 'The resource owner no longer has a CampusLoop account.' })
    } else {
      recipient = await findUserByIdentity(userId)
      if (!recipient) return res.status(404).json({ success: false, message: 'That CampusLoop student could not be found.' })
    }

    if (userIds(req.user).some((id) => userIds(recipient).includes(id))) {
      return res.status(400).json({ success: false, message: 'You cannot start a conversation with yourself.' })
    }

    const messages = await findThreadMessages(req.user, recipient)
    return res.json({
      success: true,
      conversation: formatConversation(recipient),
      messages: formatMessages(messages, req.user),
    })
  } catch (error) { next(error) }
}

export const getConversation = async (req, res, next) => {
  try {
    const requestedId = req.params.userId
    const recipient = requestedId === ADMIN_USER_ID ? ADMIN_USER_ID : await findUserByIdentity(requestedId)
    if (!recipient) return res.status(404).json({ success: false, message: 'Conversation participant not found.' })
    if (recipient !== ADMIN_USER_ID && userIds(req.user).some((id) => userIds(recipient).includes(id))) {
      return res.status(400).json({ success: false, message: 'You cannot open a conversation with yourself.' })
    }
    const messages = await findThreadMessages(req.user, recipient)
    res.json({ success: true, messages: formatMessages(messages, req.user) })
  } catch (error) { next(error) }
}

export const sendMessage = async (req, res, next) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
    if (!text) return res.status(400).json({ success: false, message: 'Message text is required.' })
    if (text.length > 5000) return res.status(400).json({ success: false, message: 'Messages can contain up to 5000 characters.' })

    const requestedId = req.params.userId
    const recipient = requestedId === ADMIN_USER_ID ? ADMIN_USER_ID : await findUserByIdentity(requestedId)
    if (!recipient) return res.status(404).json({ success: false, message: 'Message recipient not found.' })
    if (recipient !== ADMIN_USER_ID && userIds(req.user).some((id) => userIds(recipient).includes(id))) {
      return res.status(400).json({ success: false, message: 'You cannot message yourself.' })
    }

    const senderId = req.user._id.toString()
    const recipientId = recipient === ADMIN_USER_ID ? ADMIN_USER_ID : recipient._id.toString()
    const message = await Message.create({ senderId, recipientId, text })
    res.status(201).json({ success: true, message: { id: message._id, text: message.text, time: message.createdAt, sender: 'me' } })
  } catch (error) { next(error) }
}
