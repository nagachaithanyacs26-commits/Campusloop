import mongoose from 'mongoose'

const groupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  schedule: { type: String, required: true, trim: true, maxlength: 160 },
  time: { type: String, required: true, trim: true, maxlength: 80 },
  location: { type: String, required: true, trim: true, maxlength: 240 },
  capacity: { type: Number, default: 15, min: 1, max: 500 },
  level: { type: String, default: 'All Levels', trim: true, maxlength: 80 },
  category: { type: String, trim: true, default: 'Other', maxlength: 80 },
  course: { type: String, trim: true, default: '', maxlength: 120 },
  department: { type: String, trim: true, default: '', maxlength: 120 },
  semester: { type: String, trim: true, default: '', maxlength: 40 },
  academicYear: { type: String, trim: true, default: '', maxlength: 40 },
  topics: { type: [String], default: [] },
  visibility: { type: String, enum: ['Public', 'Private'], default: 'Public' },
  requirements: { type: String, trim: true, default: '', maxlength: 1000 },
  rules: { type: String, trim: true, default: '', maxlength: 1500 },
  meetingType: { type: String, enum: ['Offline', 'Online'], default: 'Offline' },
  coverImage: { name: String, url: String, publicId: String, resourceType: String, format: String, bytes: Number },
  joinRequests: [{ userId: String, name: String, requestedAt: { type: Date, default: Date.now } }],
  members: { type: [String], default: [] },
  ownerClerkId: { type: String, required: true, index: true },
  ownerName: { type: String, trim: true, default: 'Student' },
}, { timestamps: true })

groupSchema.index({ visibility: 1, createdAt: -1 })
export default mongoose.models.StudyGroup || mongoose.model('StudyGroup', groupSchema)
