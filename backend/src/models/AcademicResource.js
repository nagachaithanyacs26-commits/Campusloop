
import mongoose from 'mongoose'

const academicResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },

    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    department: {
      type: String,
      trim: true,
      default: '',
    },

    semester: {
      type: String,
      trim: true,
      default: '',
    },

    resourceUrl: {
      type: String,
      required: true,
      trim: true,
    },

    fileName: {
      type: String,
      trim: true,
      default: '',
    },

    uploaderClerkId: {
      type: String,
      required: true,
      index: true,
    },

    uploaderName: {
      type: String,
      required: true,
      trim: true,
    },
    uploaderAvatar: { type: String, trim: true, default: '' },

    downloads: {
      type: Number,
      default: 0,
    },
    academicYear: { type: String, trim: true, default: '', maxlength: 40 },
    tags: { type: [String], default: [] },
    coverImageUrl: { type: String, trim: true, default: '' },
    coverImageAttachment: { name: String, url: String, publicId: String, resourceType: String, format: String, bytes: Number },
    fileAttachment: { name: String, mimeType: String, url: String, publicId: String, resourceType: String, format: String, bytes: Number },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
  },
)

academicResourceSchema.index({
  subject: 1,
  semester: 1,
  department: 1,
})

const AcademicResource = mongoose.model(
  'AcademicResource',
  academicResourceSchema,
)

export default AcademicResource
