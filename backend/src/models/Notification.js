import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  type: { type: String, default: 'announcement' },
  link: { type: String, default: '' },
  readAt: { type: Date, default: null },
}, { timestamps: true })

export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema)
