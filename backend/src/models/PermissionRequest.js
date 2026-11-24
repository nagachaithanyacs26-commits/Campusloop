import mongoose from 'mongoose'

const permissionRequestSchema = new mongoose.Schema({
  requesterClerkId: { type: String, required: true, index: true },
  requesterName: { type: String, required: true, trim: true },
  permissionType: { type: String, required: true, trim: true, maxlength: 120 },
  reason: { type: String, required: true, trim: true, maxlength: 2000 },
  requestedDate: { type: String, default: '' },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending', index: true },
  reviewNote: { type: String, default: '', trim: true, maxlength: 500 },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true })

export default mongoose.models.PermissionRequest || mongoose.model('PermissionRequest', permissionRequestSchema)
