import mongoose from 'mongoose'

const groupActivitySchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudyGroup', required: true, index: true },
  type: { type: String, enum: ['discussion', 'resource', 'session', 'task', 'announcement'], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, default: '', maxlength: 4000 },
  creatorId: { type: String, required: true },
  creatorName: { type: String, default: 'Student' },
  attachment: { name: String, mimeType: String, url: String, publicId: String, resourceType: String, format: String, bytes: Number },
  sessionDate: { type: Date, default: null },
  startTime: { type: String, default: '' },
  endTime: { type: String, default: '' },
  meetingType: { type: String, enum: ['Online', 'Offline'], default: 'Offline' },
  meetingLocation: { type: String, default: '' },
  participantLimit: { type: Number, default: 0 },
  participants: { type: [String], default: [] },
  deadline: { type: Date, default: null },
  assigneeIds: { type: [String], default: [] },
  taskStatus: { type: String, enum: ['To Do', 'In Progress', 'Under Review', 'Completed'], default: 'To Do' },
  comments: [{ userId: String, name: String, text: { type: String, maxlength: 1000 }, createdAt: { type: Date, default: Date.now } }],
  likes: { type: [String], default: [] },
  pinned: { type: Boolean, default: false },
}, { timestamps: true })

groupActivitySchema.index({ groupId: 1, type: 1, createdAt: -1 })
export default mongoose.models.GroupActivity || mongoose.model('GroupActivity', groupActivitySchema)
