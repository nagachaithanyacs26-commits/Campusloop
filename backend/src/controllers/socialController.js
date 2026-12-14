import User from '../models/User.js'
import Post from '../models/Post.js'
import createNotification from '../utils/createNotification.js'

const publicUserShape = (user, viewerId) => ({
  clerkId: user.clerkId,
  name: user.name,
  headline: user.headline,
  department: user.department,
  year: user.year,
  avatar: user.avatar,
  bio: user.bio,
  skills: user.skills || [],
  interests: user.interests || [],
  followersCount: user.followers?.length || 0,
  followingCount: user.following?.length || 0,
  followedByMe: Boolean(viewerId && user.followers?.includes(viewerId)),
})

export const getCampusStudents = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 80) : ''
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(30, Math.max(1, Number.parseInt(req.query.limit, 10) || 12))
    const filter = { clerkId: { $ne: req.auth.userId }, 'settings.profileVisibility': { $ne: 'private' } }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(escaped, 'i')
      filter.$or = [{ name: regex }, { department: regex }, { headline: regex }, { skills: regex }, { interests: regex }]
    }
    const [students, total] = await Promise.all([
      User.find(filter).select('clerkId name headline department year avatar bio skills interests followers following').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
    ])
    return res.json({ success: true, students: students.map((student) => publicUserShape(student, req.auth.userId)), pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } })
  } catch (error) { return next(error) }
}

export const getCampusStudent = async (req, res, next) => {
  try {
    const userId = req.params.clerkId
    const user = await User.findOne({ clerkId: userId, 'settings.profileVisibility': { $ne: 'private' } })
      .select('clerkId name headline department year avatar bio skills interests followers following')
      .lean()
    if (!user) return res.status(404).json({ success: false, message: 'Student profile not found.' })
    const [postCount, posts] = await Promise.all([
      Post.countDocuments({ authorClerkId: userId }),
      Post.aggregate([
        { $match: { authorClerkId: userId } },
        { $sort: { createdAt: -1 } },
        { $limit: 20 },
        { $addFields: { likes: { $size: { $ifNull: ['$likes', []] } }, comments: { $size: { $ifNull: ['$comments', []] } } } },
        { $project: { title: 1, content: 1, category: 1, createdAt: 1, likes: 1, comments: 1 } },
      ]),
    ])
    return res.json({ success: true, student: { ...publicUserShape(user, req.auth.userId), postCount }, posts })
  } catch (error) { return next(error) }
}

export const toggleFollowStudent = async (req, res, next) => {
  try {
    const viewerId = req.auth.userId
    const targetId = req.params.clerkId
    if (viewerId === targetId) return res.status(400).json({ success: false, message: 'You cannot follow your own profile.' })
    const [viewer, target] = await Promise.all([
      User.findOne({ clerkId: viewerId }),
      User.findOne({ clerkId: targetId, 'settings.profileVisibility': { $ne: 'private' } }),
    ])
    if (!viewer || !target) return res.status(404).json({ success: false, message: 'Student profile not found.' })
    const following = viewer.following.includes(targetId)
    if (following) {
      viewer.following.pull(targetId)
      target.followers.pull(viewerId)
    } else {
      viewer.following.addToSet(targetId)
      target.followers.addToSet(viewerId)
    }
    await Promise.all([viewer.save(), target.save()])
    if (!following) await createNotification({ userId: targetId, title: 'New follower', message: `${viewer.name || 'A student'} started following you.`, type: 'follower', link: `/students/${viewerId}` })
    return res.json({ success: true, following: !following, followersCount: target.followers.length, followingCount: viewer.following.length })
  } catch (error) { return next(error) }
}

export const getMyFollowing = async (req, res, next) => {
  try {
    const user = await User.findOne({ clerkId: req.auth.userId }).select('following').lean()
    return res.json({ success: true, following: user?.following || [] })
  } catch (error) { return next(error) }
}
