import mongoose from 'mongoose'
import { getAuth } from '../utils/getAuth.js'
import Post from '../models/Post.js'
import User from '../models/User.js'
import Report from '../models/Report.js'
import createNotification from '../utils/createNotification.js'
import { deleteCampusAttachment } from '../utils/cloudinary.js'

const reactionTypes = ['Like', 'Love', 'Helpful', 'Celebrate']

async function findPost(id, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ success: false, message: 'Invalid post ID.' })
    return null
  }
  const post = await Post.findById(id)
  if (!post) res.status(404).json({ success: false, message: 'Post not found.' })
  return post
}

async function actorName(userId) {
  const user = await User.findOne({ clerkId: userId }).select('name').lean()
  return user?.name || 'A campus member'
}

export const updatePost = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const post = await findPost(req.params.id, res)
    if (!post) return
    if (!userId || post.authorClerkId !== userId) return res.status(403).json({ success: false, message: 'You can only edit your own posts.' })
    const { title, content, category } = req.body
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 150) return res.status(400).json({ success: false, message: 'Post title must be between 1 and 150 characters.' })
    if (typeof content !== 'string' || !content.trim() || content.trim().length > 5000) return res.status(400).json({ success: false, message: 'Post content must be between 1 and 5000 characters.' })
    if (typeof category !== 'string' || !category.trim() || category.trim().length > 80) return res.status(400).json({ success: false, message: 'Post category must be 1 to 80 characters.' })
    post.title = title.trim()
    post.content = content.trim()
    post.category = category.trim()
    await post.save()
    return res.json({ success: true, post: { id: post.id, title: post.title, content: post.content, category: post.category, updatedAt: post.updatedAt } })
  } catch (error) { return next(error) }
}

export const deletePost = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const post = await findPost(req.params.id, res)
    if (!post) return
    if (!userId || post.authorClerkId !== userId) return res.status(403).json({ success: false, message: 'You can only delete your own posts.' })
    await post.deleteOne()
    await Promise.allSettled(post.attachments.map(deleteCampusAttachment))
    return res.json({ success: true, message: 'Post deleted.' })
  } catch (error) { return next(error) }
}

export const toggleReaction = async (req, res, next) => {
  try {
    const { type } = req.body
    if (!reactionTypes.includes(type)) return res.status(400).json({ success: false, message: 'Choose a supported reaction.' })
    const userId = req.auth.userId
    const postExists = await findPost(req.params.id, res)
    if (!postExists) return
    const current = postExists.reactions.find((reaction) => reaction.userId === userId)
    const removed = current?.type === type
    await Post.updateOne({ _id: postExists._id }, { $pull: { reactions: { userId }, likes: userId } })
    if (!removed) {
      await Post.updateOne({ _id: postExists._id }, { $push: { reactions: { userId, type } }, ...(type === 'Like' ? { $addToSet: { likes: userId } } : {}) })
    }
    const post = await Post.findById(postExists._id)
    if (!removed && post.authorClerkId !== userId) {
      const name = await actorName(userId)
      await createNotification({ userId: post.authorClerkId, title: 'New post reaction', message: `${name} reacted to your post: ${post.title}`, type: 'like', link: `/feed#post-${post.id}` })
    }
    const reactionCounts = post.reactions.reduce((counts, reaction) => { counts[reaction.type] = (counts[reaction.type] || 0) + 1; return counts }, {})
    return res.json({ success: true, userReaction: removed ? null : type, reactionCounts, likes: post.likes.length })
  } catch (error) { return next(error) }
}

export const toggleBookmark = async (req, res, next) => {
  try {
    const userId = req.auth.userId
    const post = await findPost(req.params.id, res)
    if (!post) return
    const bookmarked = post.bookmarks.includes(userId)
    if (bookmarked) await Post.updateOne({ _id: post._id }, { $pull: { bookmarks: userId } })
    else await Post.updateOne({ _id: post._id }, { $addToSet: { bookmarks: userId } })
    return res.json({ success: true, bookmarked: !bookmarked })
  } catch (error) { return next(error) }
}

export const getMyBookmarks = async (req, res, next) => {
  try {
    const viewerId = req.auth.userId
    const posts = await Post.find({ bookmarks: viewerId }).sort({ updatedAt: -1 }).limit(100).lean()
    const result = posts.map((post) => ({
      ...post,
      likes: post.likes.length,
      liked: post.likes.includes(viewerId),
      comments: post.comments.length,
      commentItems: post.comments.map((comment) => ({
        _id: comment._id, authorClerkId: comment.authorClerkId, authorName: comment.authorName, content: comment.content, createdAt: comment.createdAt,
        likes: comment.likes?.length || 0, liked: Boolean(comment.likes?.includes(viewerId)),
        isOwner: comment.authorClerkId === viewerId,
        replies: (comment.replies || []).map((reply) => ({ _id: reply._id, authorClerkId: reply.authorClerkId, authorName: reply.authorName, content: reply.content, createdAt: reply.createdAt })),
      })),
      bookmarked: true,
      bookmarks: undefined,
      reactions: post.reactions.reduce((counts, reaction) => { counts[reaction.type] = (counts[reaction.type] || 0) + 1; return counts }, {}),
      reactionCounts: post.reactions.reduce((counts, reaction) => { counts[reaction.type] = (counts[reaction.type] || 0) + 1; return counts }, {}),
      userReaction: post.reactions.find((reaction) => reaction.userId === viewerId)?.type || null,
      isOwner: post.authorClerkId === viewerId,
      poll: post.poll?.question ? {
        question: post.poll.question,
        options: post.poll.options.map((option) => ({ text: option.text, votes: option.votes.length })),
        totalVotes: post.poll.options.reduce((sum, option) => sum + option.votes.length, 0),
        expiresAt: post.poll.expiresAt,
        voted: post.poll.options.some((option) => option.votes.includes(viewerId)),
        selectedOption: post.poll.options.findIndex((option) => option.votes.includes(viewerId)),
      } : null,
    }))
    return res.json({ success: true, posts: result })
  } catch (error) { return next(error) }
}
export const votePoll = async (req, res, next) => {
  try {
    const post = await findPost(req.params.id, res)
    if (!post) return
    const { optionIndex } = req.body
    if (!post.poll?.question || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= post.poll.options.length) return res.status(400).json({ success: false, message: 'Choose a valid poll option.' })
    const userId = req.auth.userId
    const expirationFilter = { $or: [{ 'poll.expiresAt': null }, { 'poll.expiresAt': { $exists: false } }, { 'poll.expiresAt': { $gt: new Date() } }] }
    const unvotedFilter = { 'poll.options': { $not: { $elemMatch: { votes: userId } } } }
    const update = await Post.updateOne({ _id: post._id, ...expirationFilter, ...unvotedFilter }, { $addToSet: { [`poll.options.${optionIndex}.votes`]: userId } })
    if (!update.modifiedCount) {
      const latest = await Post.findById(post._id).select('poll').lean()
      if (latest?.poll?.expiresAt && latest.poll.expiresAt <= new Date()) return res.status(409).json({ success: false, message: 'This poll has closed.' })
      return res.status(409).json({ success: false, message: 'You have already voted in this poll.' })
    }
    const votedPost = await Post.findById(post._id).select('poll').lean()
    const options = votedPost.poll.options.map((option) => ({ text: option.text, votes: option.votes.length }))
    return res.json({ success: true, poll: { question: votedPost.poll.question, options, totalVotes: options.reduce((sum, item) => sum + item.votes, 0), voted: true, selectedOption: optionIndex, expiresAt: votedPost.poll.expiresAt } })
  } catch (error) { return next(error) }
}

export const addCommentReply = async (req, res, next) => {
  try {
    const post = await findPost(req.params.id, res)
    if (!post) return
    const comment = post.comments.id(req.params.commentId)
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' })
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : ''
    if (!content || content.length > 1000) return res.status(400).json({ success: false, message: 'Reply must be between 1 and 1000 characters.' })
    const userId = req.auth.userId
    const name = await actorName(userId)
    comment.replies.push({ authorClerkId: userId, authorName: name, content })
    await post.save()
    if (comment.authorClerkId !== userId) await createNotification({ userId: comment.authorClerkId, title: 'New reply', message: `${name} replied to your comment.`, type: 'reply', link: `/feed#post-${post.id}` })
    const reply = comment.replies[comment.replies.length - 1]
    return res.status(201).json({ success: true, reply: { _id: reply.id, authorClerkId: userId, authorName: reply.authorName, content: reply.content, createdAt: reply.createdAt } })
  } catch (error) { return next(error) }
}

export const editComment = async (req, res, next) => {
  try {
    const post = await findPost(req.params.id, res)
    if (!post) return
    const comment = post.comments.id(req.params.commentId)
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' })
    if (comment.authorClerkId !== req.auth.userId) return res.status(403).json({ success: false, message: 'You can only edit your own comments.' })
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : ''
    if (!content || content.length > 1000) return res.status(400).json({ success: false, message: 'Comment must be between 1 and 1000 characters.' })
    comment.content = content
    await post.save()
    return res.json({ success: true, comment: { _id: comment.id, content: comment.content, updatedAt: comment.updatedAt } })
  } catch (error) { return next(error) }
}

export const deleteComment = async (req, res, next) => {
  try {
    const post = await findPost(req.params.id, res)
    if (!post) return
    const comment = post.comments.id(req.params.commentId)
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' })
    if (comment.authorClerkId !== req.auth.userId && post.authorClerkId !== req.auth.userId) return res.status(403).json({ success: false, message: 'You cannot remove this comment.' })
    comment.deleteOne()
    await post.save()
    return res.json({ success: true, comments: post.comments.length })
  } catch (error) { return next(error) }
}

export const toggleCommentLike = async (req, res, next) => {
  try {
    const post = await findPost(req.params.id, res)
    if (!post) return
    const comment = post.comments.id(req.params.commentId)
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found.' })
    const userId = req.auth.userId
    const liked = comment.likes.includes(userId)
    if (liked) comment.likes.pull(userId)
    else comment.likes.addToSet(userId)
    await post.save()
    return res.json({ success: true, liked: !liked, likes: comment.likes.length })
  } catch (error) { return next(error) }
}

export const reportPost = async (req, res, next) => {
  try {
    const post = await findPost(req.params.id, res)
    if (!post) return
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : ''
    if (!reason || reason.length > 1000) return res.status(400).json({ success: false, message: 'Add a report reason (up to 1000 characters).' })
    const reporterClerkId = req.auth.userId
    if (post.authorClerkId === reporterClerkId) return res.status(400).json({ success: false, message: 'You cannot report your own post.' })
    const existing = await Report.findOne({ reporterClerkId, targetType: 'post', targetId: post.id, status: { $in: ['Open', 'In review'] } })
    if (existing) return res.status(409).json({ success: false, message: 'You already reported this post.' })
    const name = await actorName(reporterClerkId)
    const report = await Report.create({ reporterClerkId, reporterName: name, category: 'Campus Feed', targetType: 'post', targetId: post.id, subject: post.title, description: reason })
    return res.status(201).json({ success: true, reportId: report.id, message: 'Report submitted for review.' })
  } catch (error) { return next(error) }
}
