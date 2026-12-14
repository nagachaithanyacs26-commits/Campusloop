import mongoose from 'mongoose'

const lostFoundClaimSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'LostFoundItem', required: true, index: true },
  claimantId: { type: String, required: true, index: true },
  claimantName: { type: String, default: 'Student' },
  verificationDetails: { type: String, required: true, trim: true, maxlength: 1000, select: false },
  status: { type: String, enum: ['Pending', 'Accepted', 'Rejected', 'Withdrawn'], default: 'Pending', index: true },
  history: [{ action: String, description: String, actorId: String, actorName: String, createdAt: { type: Date, default: Date.now } }],
}, { timestamps: true })

lostFoundClaimSchema.index({ itemId: 1, claimantId: 1 }, { unique: true, partialFilterExpression: { status: 'Pending' } })
export default mongoose.models.LostFoundClaim || mongoose.model('LostFoundClaim', lostFoundClaimSchema)
