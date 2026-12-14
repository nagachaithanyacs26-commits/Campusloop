import mongoose from 'mongoose'

const replySchema = new mongoose.Schema({
  authorClerkId: { type: String, required: true },
  authorName: { type: String, default: 'Student', trim: true },
  content: { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true })

const commentSchema = new mongoose.Schema(
  {
    authorClerkId: {
      type: String,
      required: true,
    },
    authorName: {
      type: String,
      default: 'Student',
      trim: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    likes: { type: [String], default: [] },
    replies: { type: [replySchema], default: [] },
  },
  {
    timestamps: true,
  }
)

const attachmentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 255 },
  mimeType: { type: String, required: true, trim: true, maxlength: 120 },
  url: { type: String, required: true, trim: true },
  publicId: { type: String, required: true, trim: true },
  resourceType: { type: String, required: true, enum: ['image', 'raw', 'video'] },
  format: { type: String, default: '' },
  bytes: { type: Number, default: 0 },
}, { _id: true })

const postSchema = new mongoose.Schema(
  {
    authorClerkId: {
      type: String,
      required: true,
      index: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    initials: {
      type: String,
      default: 'ST',
    },
    department: {
      type: String,
      default: 'Campus Member',
    },
    avatar: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'General',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    attachments: { type: [attachmentSchema], default: [], validate: (items) => items.length <= 4 },
    likes: {
      type: [String],
      default: [],
    },
    reactions: {
      type: [{ userId: { type: String, required: true }, type: { type: String, enum: ['Like', 'Love', 'Helpful', 'Celebrate'], required: true } }],
      default: [],
    },
    bookmarks: { type: [String], default: [] },
    poll: {
      question: { type: String, trim: true, maxlength: 300 },
      options: [{ text: { type: String, trim: true, maxlength: 120 }, votes: { type: [String], default: [] } }],
      expiresAt: { type: Date, default: null },
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
)

const Post = mongoose.model('Post', postSchema)

export default Post
