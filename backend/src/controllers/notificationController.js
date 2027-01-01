import mongoose from 'mongoose'
import Notification from '../models/Notification.js'

export const getMyNotifications = async (req, res, next) => {
  try {
    const userId = req.auth.userId
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20))
    const [notifications, unreadCount, total] = await Promise.all([
      Notification.find({ userId }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Notification.countDocuments({ userId, readAt: null }),
      Notification.countDocuments({ userId }),
    ])
    return res.json({ success: true, notifications, unreadCount, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } })
  } catch (error) { return next(error) }
}

export const markNotificationRead = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid notification ID.' })
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.auth.userId },
      { $set: { readAt: new Date() } },
      { returnDocument: 'after' },
    ).lean()
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found.' })
    return res.json({ success: true, notification })
  } catch (error) { return next(error) }
}

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany({ userId: req.auth.userId, readAt: null }, { $set: { readAt: new Date() } })
    return res.json({ success: true, updated: result.modifiedCount })
  } catch (error) { return next(error) }
}
