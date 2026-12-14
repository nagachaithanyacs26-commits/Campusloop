
import mongoose from 'mongoose'

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    type: {
      type: String,
      required: true,
      enum: ['Borrow', 'Share', 'Free', 'For Sale', 'For Borrowing', 'For Exchange'],
    },

    status: {
      type: String,
      enum: ['Available', 'Unavailable'],
      default: 'Available',
    },

    owner: {
      type: String,
      required: true,
      trim: true,
    },

    ownerClerkId: {
      type: String,
      required: true,
      index: true,
    },

    department: {
      type: String,
      default: 'Student',
      trim: true,
    },

    condition: { type: String, enum: ['New', 'Like New', 'Good', 'Used'], default: 'Good' },

    icon: {
      type: String,
      default: 'Package',
    },

    color: {
      type: String,
      default: 'bg-indigo-100 text-indigo-600',
    },

    initials: {
      type: String,
      default: 'ST',
    },

    dueInfo: {
      type: String,
      default: 'Available now',
    },
    subcategory: { type: String, default: '', trim: true, maxlength: 80 },
    price: { type: Number, default: null, min: 0 },
    location: { type: String, default: '', trim: true, maxlength: 120 },
    academicYear: { type: String, default: '', trim: true, maxlength: 40 },
    tags: { type: [String], default: [] },
    instructions: { type: String, default: '', trim: true, maxlength: 1000 },
    exchangeFor: { type: String, default: '', trim: true, maxlength: 500 },
    images: { type: [{ name: { type: String, trim: true }, url: { type: String, required: true }, publicId: { type: String, required: true }, resourceType: { type: String, required: true, enum: ['image'] } }], default: [] },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
)

const Resource = mongoose.model('Resource', resourceSchema)

export default Resource
