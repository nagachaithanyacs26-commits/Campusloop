import mongoose from 'mongoose'

const resourceRequestSchema = new mongoose.Schema(
  {
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: true,
      index: true,
    },

    requesterClerkId: {
      type: String,
      required: true,
      index: true,
    },

    requesterName: {
      type: String,
      required: true,
    },

    ownerClerkId: {
      type: String,
      required: true,
      index: true,
    },

    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },

    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled', 'Borrowed', 'Return Requested', 'Returned', 'Completed'],
      default: 'Pending',
    },
    requestType: { type: String, default: 'Borrow', trim: true },
    durationDays: { type: Number, min: 1, max: 365, default: null },
    expectedReturnAt: { type: Date, default: null },
    borrowedAt: { type: Date, default: null },
    returnedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    returnReminderSentAt: { type: Date, default: null },
    ownerResponse: { type: String, trim: true, maxlength: 500, default: '' },
    activities: [{
      action: { type: String, required: true, maxlength: 80 },
      description: { type: String, trim: true, maxlength: 500, default: '' },
      actorClerkId: { type: String, default: '' },
      actorName: { type: String, default: '' },
      createdAt: { type: Date, default: Date.now },
    }],
  },
  {
    timestamps: true,
  }
)

// Prevent duplicate requests from the same student
// for the same resource.
resourceRequestSchema.index(
  {
    resourceId: 1,
    requesterClerkId: 1,
  },
  {
    unique: true,
  }
)

const ResourceRequest = mongoose.model(
  'ResourceRequest',
  resourceRequestSchema
)

export default ResourceRequest
