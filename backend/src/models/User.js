
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    clerkId: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
    },

    passwordHash: { type: String, select: false },
    tokenVersion: { type: Number, default: 0, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    // Missing means a legacy account created before email OTP existed. New
    // registration explicitly stores false and requires verification.
    emailVerified: { type: Boolean },
    emailVerificationOTPHash: { type: String, select: false },
    emailVerificationExpiresAt: { type: Date, select: false },
    emailVerificationAttempts: { type: Number, default: 0, select: false },
    emailVerificationLastSentAt: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },

    name: {
      type: String,
      default: 'Student User',
      trim: true,
    },

    headline: {
      type: String,
      default: 'Student at CampusLoop',
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      unique: true,
      sparse: true,
    },

    phone: {
      type: String,
      default: '',
    },

    location: {
      type: String,
      default: '',
    },

    course: {
      type: String,
      default: '',
    },

    department: {
      type: String,
      default: '',
    },

    year: {
      type: String,
      default: '',
    },

    college: {
      type: String,
      default: '',
    },

    bio: {
      type: String,
      default: '',
    },

    skills: {
      type: [String],
      default: [],
    },

    interests: {
      type: [String],
      default: [],
    },

    github: {
      type: String,
      default: '',
    },

    linkedin: {
      type: String,
      default: '',
    },

    website: {
      type: String,
      default: '',
    },

    avatar: {
      type: String,
      default: '',
    },

    followers: { type: [String], default: [] },
    following: { type: [String], default: [] },
    savedAcademicResourceIds: { type: [String], default: [] },
    savedLostFoundIds: { type: [String], default: [] },
    savedStudyGroupIds: { type: [String], default: [] },

    settings: {
      emailNotifications: { type: Boolean, default: true },
      eventReminders: { type: Boolean, default: true },
      resourceUpdates: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
      profileVisibility: { type: String, enum: ['campus', 'private'], default: 'campus' },
    },
  },
  {
    timestamps: true,
  }
)

const User = mongoose.model('User', userSchema)

export default User
