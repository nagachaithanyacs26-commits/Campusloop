import mongoose from 'mongoose'

const lostFoundSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  reporter: { type: String, default: 'Student' },
  reporterAvatar: { type: String, default: '' },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  kind: { type: String, enum: ['Lost', 'Found'], default: 'Lost' },
  status: { type: String, enum: ['Open', 'Resolved', 'Closed'], default: 'Open' },
  category: { type: String, trim: true, default: 'Other', maxlength: 80 },
  itemDate: { type: String, default: '' },
  itemTime: { type: String, default: '' },
  contactPreference: { type: String, enum: ['CampusLoop Messages', 'Any safe method'], default: 'CampusLoop Messages' },
  identifyingDetails: { type: String, trim: true, default: '', maxlength: 1000, select: false },
  images: [{ name: String, url: { type: String, required: true }, publicId: { type: String, required: true }, resourceType: { type: String, required: true }, format: String, bytes: Number }],
  recoveryStatus: { type: String, enum: ['Active', 'Claim Pending', 'Claim Approved', 'Claim Rejected', 'Handover Pending', 'Recovered', 'Closed'], default: 'Active', index: true },
  recoveredAt: { type: Date, default: null },
  recoveryHistory: [{ action: String, description: String, actorId: String, actorName: String, createdAt: { type: Date, default: Date.now } }],
}, { timestamps: true })

lostFoundSchema.index({ status: 1, createdAt: -1 })
export default mongoose.models.LostFoundItem || mongoose.model('LostFoundItem', lostFoundSchema)
