import mongoose from 'mongoose'

const reportSchema = new mongoose.Schema({
  reporterClerkId: { type: String, required: true, index: true },
  reporterName: { type: String, default: 'Campus member', trim: true },
  category: { type: String, default: 'General', trim: true },
  subject: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  status: { type: String, enum: ['Open', 'In review', 'Resolved', 'Dismissed'], default: 'Open', index: true },
  resolution: { type: String, default: '', trim: true, maxlength: 1000 },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true })

export default mongoose.models.Report || mongoose.model('Report', reportSchema)
