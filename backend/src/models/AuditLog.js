import mongoose from 'mongoose'

const auditLogSchema = new mongoose.Schema({
  actor: { type: String, default: 'CampusLoop Admin' },
  actorEmail: { type: String, default: '' },
  action: { type: String, required: true, trim: true },
  targetType: { type: String, required: true, trim: true },
  targetId: { type: String, default: '' },
  targetLabel: { type: String, default: '', trim: true },
  details: { type: String, default: '', trim: true, maxlength: 1000 },
}, { timestamps: true })

export default mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema)
