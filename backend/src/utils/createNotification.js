import Notification from '../models/Notification.js'

export default async function createNotification({ userId, title, message, type = 'campus', link = '' }) {
  if (!userId || !title || !message) return null
  try {
    return await Notification.create({ userId, title, message, type, link })
  } catch (error) {
    // Notification delivery must not roll back the action that triggered it.
    console.error('Notification could not be created:', error.message)
    return null
  }
}
