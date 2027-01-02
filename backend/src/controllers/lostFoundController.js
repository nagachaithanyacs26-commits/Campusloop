import { getAuth } from '../utils/getAuth.js'
import mongoose from 'mongoose'
import LostFoundItem from '../models/LostFoundItem.js'
import LostFoundClaim from '../models/LostFoundClaim.js'
import User from '../models/User.js'
import Report from '../models/Report.js'
import createNotification from '../utils/createNotification.js'
import { deleteCampusAttachment, uploadCampusAttachment } from '../utils/cloudinary.js'

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const cleanHistory = (action, description, actorId, actorName) => ({ action, description, actorId, actorName, createdAt: new Date() })
async function uploadImages(images = []) {
  if (!Array.isArray(images) || images.length > 3) { const error = new Error('Add up to 3 item photos.'); error.status = 400; throw error }
  let totalBytes = 0
  const uploads = []
  try {
    for (const image of images) {
      const match = typeof image?.dataUrl === 'string' ? image.dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z\d+/]+={0,2})$/) : null
      if (!match || image.mimeType !== match[1] || typeof image.name !== 'string' || !image.name.trim() || image.name.length > 255 || !allowedImageTypes.has(image.mimeType)) { const error = new Error('Use JPEG, PNG, or WebP photos with a valid file name.'); error.status = 400; throw error }
      const bytes = Buffer.from(match[2], 'base64').length
      if (bytes > 2 * 1024 * 1024) { const error = new Error('Each photo must be 2 MB or smaller.'); error.status = 413; throw error }
      totalBytes += bytes
      if (totalBytes > 6 * 1024 * 1024) { const error = new Error('Photos must total 6 MB or less.'); error.status = 413; throw error }
      uploads.push(await uploadCampusAttachment({ dataUrl: image.dataUrl, name: image.name.trim(), mimeType: image.mimeType }))
    }
    return uploads
  } catch (error) { await Promise.allSettled(uploads.map(deleteCampusAttachment)); throw error }
}

export const listLostFound = async (req, res, next) => {
  try {
    const items = await LostFoundItem.find().sort({ createdAt: -1 })
    const requesterId = getAuth(req)?.userId
    let savedIds = []
    if (requesterId) savedIds = (await User.findOne({ clerkId: requesterId }).select('savedLostFoundIds').lean())?.savedLostFoundIds || []
    const currentIds = req.user ? [req.user._id.toString(), req.user.clerkId].filter(Boolean) : []
    res.json({ success: true, items: items.map((item) => ({ ...item.toObject(), savedByMe: savedIds.includes(item._id.toString()), isOwner: currentIds.includes(item.userId) })) })
  } catch (error) { next(error) }
}

export const createLostFound = async (req, res, next) => {
  let uploads = []
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in to post a listing.' })
    const { title, description, location, kind, category = 'Other', itemDate = '', itemTime = '', contactPreference = 'CampusLoop Messages', identifyingDetails = '', images = [] } = req.body
    if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim() || typeof location !== 'string' || !location.trim()) return res.status(400).json({ success: false, message: 'Title, description, and location are required.' })
    if (title.length > 120 || description.length > 2000 || location.length > 160 || typeof category !== 'string' || !category.trim() || category.length > 80 || typeof identifyingDetails !== 'string' || identifyingDetails.length > 1000 || typeof itemDate !== 'string' || itemDate.length > 40 || typeof itemTime !== 'string' || itemTime.length > 40 || !['Lost', 'Found'].includes(kind) || !['CampusLoop Messages', 'Any safe method'].includes(contactPreference)) return res.status(400).json({ success: false, message: 'Check the listing fields and try again.' })
    uploads = await uploadImages(images)
    const user = await User.findOne({ clerkId: userId }).select('name avatar').lean()
    const reporter = user?.name || 'Student'
    const item = await LostFoundItem.create({ userId, reporter, reporterAvatar: user?.avatar || '', title: title.trim(), description: description.trim(), location: location.trim(), kind, category: category.trim(), itemDate: itemDate.trim(), itemTime: itemTime.trim(), contactPreference, identifyingDetails: identifyingDetails.trim(), images: uploads.map(({ name, url, publicId, resourceType, format, bytes }) => ({ name, url, publicId, resourceType, format, bytes })), recoveryStatus: 'Active', recoveryHistory: [cleanHistory('Reported', `${kind} item listing created.`, userId, reporter)] })
    const safeItem = item.toObject(); delete safeItem.identifyingDetails
    res.status(201).json({ success: true, item: safeItem })
  } catch (error) { await Promise.allSettled(uploads.map(deleteCampusAttachment)); next(error) }
}

export const updateLostFound = async (req, res, next) => {
  let uploads = []
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    const item = await LostFoundItem.findOne({ _id: req.params.id, userId }).select('+identifyingDetails')
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found or you cannot edit it.' })
    if (item.status !== 'Open' || ['Recovered', 'Closed'].includes(item.recoveryStatus)) return res.status(409).json({ success: false, message: 'This listing can no longer be edited.' })
    const fields = ['title', 'description', 'location', 'category', 'itemDate', 'itemTime', 'contactPreference', 'identifyingDetails', 'kind']
    const limits = { title: 120, description: 2000, location: 160, category: 80, itemDate: 40, itemTime: 40, identifyingDetails: 1000 }
    for (const field of fields) if (req.body[field] !== undefined) {
      if (typeof req.body[field] !== 'string' || (limits[field] && req.body[field].length > limits[field])) return res.status(400).json({ success: false, message: `Invalid ${field}.` })
      if (['title', 'description', 'location', 'category'].includes(field) && !req.body[field].trim()) return res.status(400).json({ success: false, message: `${field} cannot be empty.` })
      if (field === 'kind' && !['Lost', 'Found'].includes(req.body.kind)) return res.status(400).json({ success: false, message: 'Kind must be Lost or Found.' })
      if (field === 'contactPreference' && !['CampusLoop Messages', 'Any safe method'].includes(req.body.contactPreference)) return res.status(400).json({ success: false, message: 'Invalid contact preference.' })
    }
    let oldImagesToDelete = []
    if (req.body.images !== undefined) {
      uploads = await uploadImages(req.body.images)
      oldImagesToDelete = item.images
      item.images = uploads.map(({ name, url, publicId, resourceType, format, bytes }) => ({ name, url, publicId, resourceType, format, bytes }))
    }
    for (const field of fields) if (req.body[field] !== undefined) item[field] = req.body[field].trim()
    const user = await User.findOne({ clerkId: userId }).select('name').lean()
    item.recoveryHistory.push(cleanHistory('Updated', 'Listing information updated.', userId, user?.name || item.reporter))
    await item.save()
    await Promise.allSettled(oldImagesToDelete.map(deleteCampusAttachment))
    const safeItem = item.toObject(); delete safeItem.identifyingDetails
    res.json({ success: true, item: safeItem })
  } catch (error) { await Promise.allSettled(uploads.map(deleteCampusAttachment)); next(error) }
}

export const deleteLostFound = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    const item = await LostFoundItem.findOne({ _id: req.params.id, userId })
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found or you cannot delete it.' })
    await item.deleteOne()
    await LostFoundClaim.deleteMany({ itemId: item._id })
    await User.updateMany({ savedLostFoundIds: item._id.toString() }, { $pull: { savedLostFoundIds: item._id.toString() } })
    await Promise.allSettled(item.images.map(deleteCampusAttachment))
    res.json({ success: true, message: 'Listing deleted.' })
  } catch (error) { next(error) }
}

export const resolveLostFound = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    const item = await LostFoundItem.findOne({ _id: req.params.id, userId, status: 'Open' })
    if (!item) return res.status(404).json({ success: false, message: 'Open item not found.' })
    const acceptedClaim = await LostFoundClaim.findOne({ itemId: item._id, status: 'Accepted' })
    if (item.kind === 'Found' && acceptedClaim) return res.status(409).json({ success: false, message: 'Use the recovery workflow to confirm the accepted claimant handover.' })
    const actor = await User.findOne({ clerkId: userId }).select('name').lean()
    item.status = 'Resolved'; item.recoveryStatus = 'Recovered'; item.recoveredAt = new Date(); item.recoveryHistory.push(cleanHistory('Recovered', 'Owner marked this item as recovered.', userId, actor?.name || item.reporter)); await item.save()
    const safeItem = item.toObject(); delete safeItem.identifyingDetails
    res.json({ success: true, item: safeItem })
  } catch (error) { next(error) }
}

export const createLostFoundClaim = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const verificationDetails = typeof req.body.verificationDetails === 'string' ? req.body.verificationDetails.trim() : ''
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in to submit a claim.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    if (!verificationDetails || verificationDetails.length > 1000) return res.status(400).json({ success: false, message: 'Add private details that help verify ownership (up to 1000 characters).' })
    const item = await LostFoundItem.findById(req.params.id)
    if (!item || item.kind !== 'Found' || item.status !== 'Open' || ['Recovered', 'Closed'].includes(item.recoveryStatus)) return res.status(404).json({ success: false, message: 'This found listing is not available to claim.' })
    if (item.userId === userId) return res.status(400).json({ success: false, message: 'You cannot claim your own listing.' })
    const duplicate = await LostFoundClaim.findOne({ itemId: item._id, claimantId: userId, status: 'Pending' })
    if (duplicate) return res.status(409).json({ success: false, message: 'You already have a pending claim for this listing.' })
    const user = await User.findOne({ clerkId: userId }).select('name').lean()
    const name = user?.name || 'Student'
    const claim = await LostFoundClaim.create({ itemId: item._id, claimantId: userId, claimantName: name, verificationDetails, history: [cleanHistory('Submitted', 'Claim submitted privately to the listing owner.', userId, name)] })
    item.recoveryStatus = 'Claim Pending'; item.recoveryHistory.push(cleanHistory('Claim Pending', 'A student submitted a private ownership claim.', userId, name)); await item.save()
    await createNotification({ userId: item.userId, title: 'New item claim', message: `${name} submitted a claim for ${item.title}.`, type: 'lost-found', link: '/lost-found' })
    res.status(201).json({ success: true, claim: claim.toObject() })
  } catch (error) { next(error) }
}

export const getMyLostFoundClaims = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    const claims = await LostFoundClaim.find({ claimantId: userId }).select('+verificationDetails').populate('itemId').sort({ createdAt: -1 })
    res.json({ success: true, claims })
  } catch (error) { next(error) }
}

export const getLostFoundItemClaims = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    const item = await LostFoundItem.findById(req.params.id).select('+identifyingDetails')
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found.' })
    if (item.userId !== userId) return res.status(403).json({ success: false, message: 'Only the listing owner can review claims.' })
    const claims = await LostFoundClaim.find({ itemId: item._id }).select('+verificationDetails').sort({ createdAt: -1 }).lean()
    res.json({ success: true, claims, itemIdentifyingDetails: item.identifyingDetails || '' })
  } catch (error) { next(error) }
}

export const updateLostFoundClaim = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { status } = req.body
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.claimId) || !['Accepted', 'Rejected', 'Withdrawn'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid claim or status.' })
    const claim = await LostFoundClaim.findById(req.params.claimId).populate('itemId')
    if (!claim || !claim.itemId) return res.status(404).json({ success: false, message: 'Claim not found.' })
    const item = claim.itemId
    const owner = item.userId === userId
    const claimant = claim.claimantId === userId
    if (!owner && !(claimant && status === 'Withdrawn')) return res.status(403).json({ success: false, message: 'You cannot update this claim.' })
    if (claim.status !== 'Pending') return res.status(409).json({ success: false, message: 'This claim has already been reviewed.' })
    const actor = await User.findOne({ clerkId: userId }).select('name').lean()
    const actorName = actor?.name || 'Student'
    claim.status = status; claim.history.push(cleanHistory(status, `Claim ${status.toLowerCase()} by ${actorName}.`, userId, actorName)); await claim.save()
    if (status === 'Accepted') {
      item.recoveryStatus = 'Claim Approved'
      const otherPending = await LostFoundClaim.find({ itemId: item._id, _id: { $ne: claim._id }, status: 'Pending' })
      for (const other of otherPending) { other.status = 'Rejected'; other.history.push(cleanHistory('Rejected', 'Another ownership claim was accepted.', userId, actorName)); await other.save(); await createNotification({ userId: other.claimantId, title: 'Claim update', message: `Another claim for ${item.title} was accepted.`, type: 'lost-found', link: '/lost-found' }) }
      await createNotification({ userId: claim.claimantId, title: 'Claim accepted', message: `Your claim for ${item.title} was accepted. Contact the finder to arrange a safe handover.`, type: 'lost-found', link: '/lost-found' })
    } else if (status === 'Rejected') {
      const remaining = await LostFoundClaim.exists({ itemId: item._id, status: 'Pending' })
      item.recoveryStatus = remaining ? 'Claim Pending' : 'Claim Rejected'
      await createNotification({ userId: claim.claimantId, title: 'Claim update', message: `The owner reviewed your claim for ${item.title}.`, type: 'lost-found', link: '/lost-found' })
    } else {
      const remaining = await LostFoundClaim.exists({ itemId: item._id, status: 'Pending' })
      item.recoveryStatus = remaining ? 'Claim Pending' : 'Active'
    }
    item.recoveryHistory.push(cleanHistory(`Claim ${status}`, `A claim was ${status.toLowerCase()}.`, userId, actorName)); await item.save()
    const safeClaim = claim.toObject(); delete safeClaim.verificationDetails
    res.json({ success: true, claim: safeClaim, item })
  } catch (error) { next(error) }
}

export const updateLostFoundRecovery = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { recoveryStatus } = req.body
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    if (!['Handover Pending', 'Recovered', 'Closed'].includes(recoveryStatus)) return res.status(400).json({ success: false, message: 'Invalid recovery status.' })
    const item = await LostFoundItem.findOne({ _id: req.params.id, userId, status: 'Open' })
    if (!item) return res.status(404).json({ success: false, message: 'Open listing not found or you are not the owner.' })
    const acceptedClaim = await LostFoundClaim.findOne({ itemId: item._id, status: 'Accepted' })
    if (item.kind === 'Found' && recoveryStatus !== 'Closed' && !acceptedClaim) return res.status(409).json({ success: false, message: 'Review and accept a claim before arranging a handover.' })
    const valid = recoveryStatus === 'Closed' || recoveryStatus === 'Handover Pending' && item.recoveryStatus === 'Claim Approved' || recoveryStatus === 'Recovered' && item.recoveryStatus === 'Handover Pending'
    if (!valid) return res.status(409).json({ success: false, message: 'This recovery status change is not allowed.' })
    const owner = await User.findOne({ clerkId: userId }).select('name').lean()
    item.recoveryStatus = recoveryStatus
    item.recoveryHistory.push(cleanHistory(recoveryStatus, recoveryStatus === 'Recovered' ? 'Owner confirmed the item was returned.' : recoveryStatus === 'Handover Pending' ? 'Owner is arranging a safe item handover.' : 'Listing closed by its owner.', userId, owner?.name || item.reporter))
    if (recoveryStatus === 'Recovered' || recoveryStatus === 'Closed') { item.status = 'Resolved'; if (recoveryStatus === 'Recovered') item.recoveredAt = new Date() }
    await item.save()
    if (acceptedClaim) await createNotification({ userId: acceptedClaim.claimantId, title: recoveryStatus === 'Recovered' ? 'Item marked recovered' : 'Handover update', message: recoveryStatus === 'Recovered' ? `${item.title} was marked as recovered.` : `The owner updated the handover for ${item.title}.`, type: 'lost-found', link: '/lost-found' })
    const safeItem = item.toObject(); delete safeItem.identifyingDetails
    res.json({ success: true, item: safeItem })
  } catch (error) { next(error) }
}

export const getSavedLostFound = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const user = await User.findOne({ clerkId: userId }).select('savedLostFoundIds').lean()
    const items = await LostFoundItem.find({ _id: { $in: user?.savedLostFoundIds || [] } }).sort({ createdAt: -1 })
    res.json({ success: true, items })
  } catch (error) { next(error) }
}

export const toggleSavedLostFound = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    if (!await LostFoundItem.exists({ _id: req.params.id })) return res.status(404).json({ success: false, message: 'Listing not found.' })
    const user = await User.findOne({ clerkId: userId })
    if (!user) return res.status(404).json({ success: false, message: 'Student profile not found.' })
    const id = req.params.id; const saved = user.savedLostFoundIds.includes(id)
    if (saved) user.savedLostFoundIds.pull(id); else user.savedLostFoundIds.addToSet(id)
    await user.save(); res.json({ success: true, saved: !saved, savedCount: user.savedLostFoundIds.length })
  } catch (error) { next(error) }
}

export const reportLostFound = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : ''
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid listing ID.' })
    if (!reason || reason.length > 1000) return res.status(400).json({ success: false, message: 'Add a report reason (up to 1000 characters).' })
    const item = await LostFoundItem.findById(req.params.id)
    if (!item) return res.status(404).json({ success: false, message: 'Listing not found.' })
    if (item.userId === userId) return res.status(400).json({ success: false, message: 'You cannot report your own listing.' })
    const existing = await Report.findOne({ reporterClerkId: userId, targetType: 'lost-found', targetId: item._id.toString(), status: { $in: ['Open', 'In review'] } })
    if (existing) return res.status(409).json({ success: false, message: 'You have already reported this listing.' })
    const user = await User.findOne({ clerkId: userId }).select('name').lean()
    await Report.create({ reporterClerkId: userId, reporterName: user?.name || 'Student', category: 'Lost & Found', targetType: 'lost-found', targetId: item._id.toString(), subject: item.title, description: reason })
    res.status(201).json({ success: true, message: 'Report submitted for review.' })
  } catch (error) { next(error) }
}
