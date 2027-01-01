import { getAuth } from '../utils/getAuth.js'
import mongoose from 'mongoose'

import Post from '../models/Post.js'
import User from '../models/User.js'
import createNotification from '../utils/createNotification.js'
import { deleteCampusAttachment, uploadCampusAttachment } from '../utils/cloudinary.js'

// GET all posts
export const getPosts = async (req, res, next) => {
  try {
    const filter = {}
    const requestedCategory = req.query.category
    if (['Academic', 'Announcement', 'General'].includes(requestedCategory)) filter.category = requestedCategory
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : ''
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const expression = new RegExp(safeSearch, 'i')
      filter.$or = [{ title: expression }, { content: expression }, { author: expression }, { department: expression }, { category: expression }]
    }
    if (req.query.feed === 'following' && req.auth?.userId) {
      const viewer = await User.findOne({ clerkId: req.auth.userId }).select('following').lean()
      filter.authorClerkId = { $in: [...(viewer?.following || []), req.auth.userId] }
    } else if (req.query.feed === 'following') {
      filter._id = null
    }

    const paginated = req.query.page !== undefined || req.query.limit !== undefined
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 15))
    const sortType = ['likes', 'comments'].includes(req.query.sort) ? req.query.sort : 'recent'
    let posts
    let total = null
    if (paginated) {
      total = await Post.countDocuments(filter)
      if (sortType === 'recent') {
        posts = await Post.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean()
      } else {
        const countField = sortType === 'likes' ? 'likes' : 'comments'
        posts = await Post.aggregate([
          { $match: filter },
          { $addFields: { feedCount: { $size: { $ifNull: [`$${countField}`, []] } } } },
          { $sort: { feedCount: -1, createdAt: -1, _id: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
        ])
      }
    } else {
      posts = await Post.find(filter).sort({ createdAt: -1, _id: -1 }).lean()
    }

    const formattedPosts = posts.map((post) => ({
      ...post,
      likes: post.likes.length,
      reactions: (post.reactions || []).reduce((counts, reaction) => {
        counts[reaction.type] = (counts[reaction.type] || 0) + 1
        return counts
      }, {}),
      bookmarks: undefined,
      liked: req.auth?.userId
        ? post.likes.includes(req.auth.userId)
        : false,
      comments: post.comments.length,
      // Keep `comments` as the existing count field while exposing comment
      // records separately for clients that render inline discussions.
      commentItems: post.comments.map((comment) => ({
        _id: comment._id,
        authorClerkId: comment.authorClerkId,
        authorName: comment.authorName,
        content: comment.content,
        createdAt: comment.createdAt,
        likes: comment.likes?.length || 0,
        liked: Boolean(req.auth?.userId && comment.likes?.includes(req.auth.userId)),
        isOwner: Boolean(req.auth?.userId && comment.authorClerkId === req.auth.userId),
        replies: (comment.replies || []).map((reply) => ({
          _id: reply._id,
          authorClerkId: reply.authorClerkId,
          authorName: reply.authorName,
          content: reply.content,
          createdAt: reply.createdAt,
        })),
      })),
      reactionCounts: (post.reactions || []).reduce((counts, reaction) => {
        counts[reaction.type] = (counts[reaction.type] || 0) + 1
        return counts
      }, {}),
      userReaction: req.auth?.userId
        ? post.reactions?.find((reaction) => reaction.userId === req.auth.userId)?.type || null
        : null,
      bookmarked: Boolean(req.auth?.userId && post.bookmarks?.includes(req.auth.userId)),
      isOwner: Boolean(req.auth?.userId && post.authorClerkId === req.auth.userId),
      poll: post.poll?.question ? {
        question: post.poll.question,
        options: post.poll.options.map((option) => ({ text: option.text, votes: option.votes.length })),
        totalVotes: post.poll.options.reduce((total, option) => total + option.votes.length, 0),
        expiresAt: post.poll.expiresAt,
        voted: Boolean(req.auth?.userId && post.poll.options.some((option) => option.votes.includes(req.auth.userId))),
        selectedOption: req.auth?.userId
          ? post.poll.options.findIndex((option) => option.votes.includes(req.auth.userId))
          : -1,
      } : null,
    }))

    res.status(200).json({
      success: true,
      posts: formattedPosts,
      ...(paginated ? { pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } } : {}),
    })
  } catch (error) {
    next(error)
  }
}

// CREATE a post
export const createPost = async (req, res, next) => {
  const uploadedAttachments = []
  try {
    const { userId } = getAuth(req)

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Please sign in to create a post.',
      })
    }

    const { title, content, category, poll: pollInput } = req.body
    const attachmentInputs = req.body.attachments ?? []

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Title and content are required.',
      })
    }

    if (category && (typeof category !== 'string' || !category.trim() || category.trim().length > 80)) {
      return res.status(400).json({
        success: false,
        message: 'Post category must be 1 to 80 characters.',
      })
    }

    if (!Array.isArray(attachmentInputs) || attachmentInputs.length > 4) {
      return res.status(400).json({ success: false, message: 'A post can include up to 4 attachments.' })
    }
    const allowedMimeTypes = new Set([
      'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
      'application/pdf', 'text/plain', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ])
    let totalAttachmentBytes = 0
    for (const attachment of attachmentInputs) {
      const match = typeof attachment.dataUrl === 'string'
        ? attachment.dataUrl.match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z\d+/]+={0,2})$/)
        : null
      if (!match || !allowedMimeTypes.has(match[1]) || attachment.mimeType !== match[1]) {
        return res.status(400).json({ success: false, message: 'Use a supported image or document format.' })
      }
      const bytes = Buffer.from(match[2], 'base64').length
      if (bytes > 2 * 1024 * 1024) return res.status(413).json({ success: false, message: 'Each attachment must be 2 MB or smaller.' })
      totalAttachmentBytes += bytes
      if (totalAttachmentBytes > 6 * 1024 * 1024) return res.status(413).json({ success: false, message: 'Attachments must total 6 MB or less.' })
      if (typeof attachment.name !== 'string' || !attachment.name.trim() || attachment.name.length > 255) {
        return res.status(400).json({ success: false, message: 'Every attachment needs a valid file name.' })
      }
    }

    let poll
    if (pollInput !== undefined) {
      const question = typeof pollInput.question === 'string' ? pollInput.question.trim() : ''
      const options = Array.isArray(pollInput.options)
        ? pollInput.options.map((option) => typeof option === 'string' ? option.trim() : '').filter(Boolean)
        : []
      if (!question || question.length > 300 || options.length < 2 || options.length > 8 || options.some((option) => option.length > 120)) {
        return res.status(400).json({ success: false, message: 'Polls need a question and 2 to 8 answer options.' })
      }
      const expiresAt = pollInput.expiresAt ? new Date(pollInput.expiresAt) : null
      if (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date())) {
        return res.status(400).json({ success: false, message: 'Poll expiration must be a future date.' })
      }
      poll = { question, options: options.map((text) => ({ text, votes: [] })), expiresAt }
    }

    const user = await User.findOne({ clerkId: userId })

    for (const attachment of attachmentInputs) {
      uploadedAttachments.push(await uploadCampusAttachment({
        dataUrl: attachment.dataUrl,
        name: attachment.name.trim(),
        mimeType: attachment.mimeType,
      }))
    }

    const authorName = user?.name || 'Student'

    const initials = authorName
      .split(' ')
      .filter(Boolean)
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()

    const post = await Post.create({
      authorClerkId: userId,
      author: authorName,
      initials: initials || 'ST',
      department: user?.department || 'Campus Member',
      avatar: user?.avatar || '',
      title: title.trim(),
      content: content.trim(),
      category: category?.trim() || 'General',
      attachments: uploadedAttachments,
      ...(poll ? { poll } : {}),
    })

    res.status(201).json({
      success: true,
      message: 'Post published successfully.',
      post: {
        ...post.toObject(),
        likes: 0,
        liked: false,
        comments: 0,
        commentItems: [],
        reactionCounts: {},
        userReaction: null,
        bookmarked: false,
        isOwner: true,
        poll: post.poll?.question ? {
          question: post.poll.question,
          options: post.poll.options.map((option) => ({ text: option.text, votes: 0 })),
          totalVotes: 0,
          expiresAt: post.poll.expiresAt,
          voted: false,
          selectedOption: -1,
        } : null,
      },
    })
  } catch (error) {
    await Promise.allSettled(uploadedAttachments.map(deleteCampusAttachment))
    next(error)
  }
}

// LIKE OR UNLIKE a post
export const toggleLike = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { id } = req.params

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Please sign in to like a post.',
      })
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      })
    }

    const post = await Post.findById(id)

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      })
    }

    const alreadyLiked = post.likes.includes(userId)

    if (alreadyLiked) {
      post.likes.pull(userId)
    } else {
      post.likes.addToSet(userId)
    }

    await post.save()

    if (!alreadyLiked && post.authorClerkId !== userId) {
      const actor = await User.findOne({ clerkId: userId }).select('name').lean()
      await createNotification({
        userId: post.authorClerkId,
        title: 'New post reaction',
        message: `${actor?.name || 'A student'} liked your post: ${post.title}`,
        type: 'like',
        link: `/feed#post-${post._id}`,
      })
    }

    res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likes: post.likes.length,
      message: alreadyLiked
        ? 'Like removed.'
        : 'Post liked successfully.',
    })
  } catch (error) {
    next(error)
  }
}

// ADD a comment
export const addComment = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { id } = req.params
    const { content } = req.body

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Please sign in to comment.',
      })
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      })
    }

    if (!content?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot be empty.',
      })
    }

    const user = await User.findOne({ clerkId: userId })

    const post = await Post.findById(id)

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      })
    }

    post.comments.push({
      authorClerkId: userId,
      authorName: user?.name || 'Student',
      content: content.trim(),
    })

    await post.save()

    if (post.authorClerkId !== userId) {
      await createNotification({
        userId: post.authorClerkId,
        title: 'New comment',
        message: `${user?.name || 'A student'} commented on your post: ${post.title}`,
        type: 'comment',
        link: `/feed#post-${post._id}`,
      })
    }

    res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      comments: post.comments.length,
      comment: post.comments[post.comments.length - 1],
    })
  } catch (error) {
    next(error)
  }
}
