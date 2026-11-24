import mongoose from 'mongoose'

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  audience: { type: String, enum: ['Everyone', 'Students'], default: 'Everyone' },
  category: { type: String, default: 'Campus update', trim: true },
  createdBy: { type: String, default: 'CampusLoop Admin' },
  pinned: { type: Boolean, default: false },
}, { timestamps: true })

export default mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema)
