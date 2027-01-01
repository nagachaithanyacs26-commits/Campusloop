import { getAuth } from '../utils/getAuth.js'
import mongoose from 'mongoose'
import AcademicResource from '../models/AcademicResource.js'
import User from '../models/User.js'
import Report from '../models/Report.js'
import { deleteCampusAttachment, uploadCampusAttachment } from '../utils/cloudinary.js'

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const supportedDocuments = new Set(['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'application/x-zip-compressed'])
const supportedImages = new Set(['image/jpeg', 'image/png', 'image/webp'])
const attachmentFrom = async (input, allowedTypes, maxBytes, message) => {
  if (!input) return null
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 255 || !allowedTypes.has(input.mimeType)) throw Object.assign(new Error(message), { status: 400 })
  const match = typeof input.dataUrl === 'string' ? input.dataUrl.match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z\d+/]+={0,2})$/) : null
  if (!match || match[1] !== input.mimeType) throw Object.assign(new Error(message), { status: 400 })
  const bytes = Buffer.from(match[2], 'base64').length
  if (bytes > maxBytes) throw Object.assign(new Error('This file is too large.'), { status: 413 })
  return uploadCampusAttachment({ dataUrl: input.dataUrl, name: input.name.trim(), mimeType: input.mimeType })
}
const cleanTags = (tags) => Array.isArray(tags) ? [...new Set(tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim().slice(0, 40)).filter(Boolean))].slice(0, 20) : typeof tags === 'string' ? [...new Set(tags.split(',').map((tag) => tag.trim().slice(0, 40)).filter(Boolean))].slice(0, 20) : []

export const getAcademicResources = async (req, res, next) => {
  try {
    const { category, subject, department, semester, academicYear, search, uploaderId, fileType, tag } = req.query
    const filter = {}
    if (category) filter.category = category
    if (subject) filter.subject = { $regex: escapeRegex(subject), $options: 'i' }
    if (department) filter.department = { $regex: escapeRegex(department), $options: 'i' }
    if (semester) filter.semester = semester
    if (academicYear) filter.academicYear = academicYear
    if (uploaderId) filter.uploaderClerkId = uploaderId
    if (tag) filter.tags = { $in: [tag] }
    if (fileType) filter.$or = [{ fileName: { $regex: `\\.${escapeRegex(fileType)}$`, $options: 'i' } }, { 'fileAttachment.format': { $regex: `^${escapeRegex(fileType)}$`, $options: 'i' } }]
    if (search) {
      const expression = new RegExp(escapeRegex(String(search).slice(0, 120)), 'i')
      const searchFields = [{ title: expression }, { description: expression }, { subject: expression }, { tags: expression }, { uploaderName: expression }]
      if (filter.$or) filter.$and = [{ $or: filter.$or }, { $or: searchFields }], delete filter.$or
      else filter.$or = searchFields
    }
    const resources = await AcademicResource.find(filter).sort({ createdAt: -1 }).lean()
    res.status(200).json({ success: true, count: resources.length, resources })
  } catch (error) { next(error) }
}

export const createAcademicResource = async (req, res, next) => {
  const uploaded = []
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in to add an academic resource.' })
    const { title, description = '', category, subject, department = '', semester = '', academicYear = '', resourceUrl = '', fileName = '', tags = [], fileUpload, coverImage } = req.body
    if (typeof title !== 'string' || !title.trim() || typeof category !== 'string' || !category.trim() || typeof subject !== 'string' || !subject.trim()) return res.status(400).json({ success: false, message: 'Title, category, and subject are required.' })
    if ([description, department, semester, academicYear, resourceUrl, fileName].some((value) => typeof value !== 'string') || title.length > 150 || category.trim().length > 80 || description.length > 1000 || subject.length > 150 || department.length > 120 || semester.length > 40 || academicYear.length > 40) return res.status(400).json({ success: false, message: 'One or more resource fields are invalid or exceed their character limits.' })
    if (!fileUpload && !resourceUrl.trim()) return res.status(400).json({ success: false, message: 'Add a resource URL or upload a document.' })
    let document = null
    let cover = null
    if (fileUpload) { document = await attachmentFrom(fileUpload, supportedDocuments, 5 * 1024 * 1024, 'Use a supported PDF, DOC, DOCX, PPT, PPTX, or ZIP file.'); uploaded.push(document) }
    if (coverImage) { cover = await attachmentFrom(coverImage, supportedImages, 1.5 * 1024 * 1024, 'Use a JPEG, PNG, or WebP cover image.'); uploaded.push(cover) }
    const finalUrl = document?.url || (typeof resourceUrl === 'string' ? resourceUrl.trim() : '')
    if (!finalUrl) { await Promise.allSettled(uploaded.map(deleteCampusAttachment)); return res.status(400).json({ success: false, message: 'Add a resource URL or upload a document.' }) }
    let parsedUrl
    try { parsedUrl = new URL(finalUrl) } catch { return res.status(400).json({ success: false, message: 'Please provide a valid resource URL.' }) }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) { await Promise.allSettled(uploaded.map(deleteCampusAttachment)); return res.status(400).json({ success: false, message: 'Resource URL must use HTTP or HTTPS.' }) }
    const user = await User.findOne({ clerkId: userId })
    const resource = await AcademicResource.create({ title: title.trim(), description: description.trim(), category: category.trim(), subject: subject.trim(), department: department.trim(), semester: semester.trim(), academicYear: academicYear.trim(), tags: cleanTags(tags), resourceUrl: finalUrl, fileName: document?.name || fileName.trim(), fileAttachment: document ? { ...document } : undefined, coverImageUrl: cover?.url || '', coverImageAttachment: cover ? { ...cover } : undefined, uploaderClerkId: userId, uploaderName: user?.name || 'Student', uploaderAvatar: user?.avatar || '' })
    res.status(201).json({ success: true, message: 'Academic resource added successfully.', resource })
  } catch (error) { await Promise.allSettled(uploaded.map(deleteCampusAttachment)); next(error) }
}

export const updateAcademicResource = async (req, res, next) => {
  const uploaded = []
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' })
    const resource = await AcademicResource.findById(req.params.id)
    if (!resource) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    if (resource.uploaderClerkId !== userId) return res.status(403).json({ success: false, message: 'You can only update resources uploaded by you.' })
    const { title, description, category, subject, department, semester, academicYear, tags, resourceUrl, fileName, fileUpload, coverImage } = req.body
    for (const [field, value, max] of [['title', title, 150], ['description', description, 1000], ['category', category, 80], ['subject', subject, 150], ['department', department, 120], ['semester', semester, 40], ['academicYear', academicYear, 40], ['fileName', fileName, 255]]) {
      if (value !== undefined && (typeof value !== 'string' || value.length > max)) return res.status(400).json({ success: false, message: `${field} is invalid or too long.` })
    }
    if (title !== undefined && !title.trim() || category !== undefined && !category.trim() || subject !== undefined && !subject.trim()) return res.status(400).json({ success: false, message: 'Title, category, and subject cannot be empty.' })
    let document = null
    let cover = null
    if (fileUpload) { document = await attachmentFrom(fileUpload, supportedDocuments, 5 * 1024 * 1024, 'Use a supported PDF, DOC, DOCX, PPT, PPTX, or ZIP file.'); uploaded.push(document) }
    if (coverImage) { cover = await attachmentFrom(coverImage, supportedImages, 1.5 * 1024 * 1024, 'Use a JPEG, PNG, or WebP cover image.'); uploaded.push(cover) }
    const oldAttachments = []
    if (document) { if (resource.fileAttachment?.publicId) oldAttachments.push(resource.fileAttachment); resource.fileAttachment = document; resource.resourceUrl = document.url; resource.fileName = document.name }
    else if (resourceUrl !== undefined) { const parsed = new URL(resourceUrl); if (!['http:', 'https:'].includes(parsed.protocol)) { await Promise.allSettled(uploaded.map(deleteCampusAttachment)); return res.status(400).json({ success: false, message: 'Resource URL must use HTTP or HTTPS.' }) } resource.resourceUrl = parsed.href; if (fileName !== undefined) resource.fileName = fileName.trim(); if (resource.fileAttachment?.publicId) oldAttachments.push(resource.fileAttachment); resource.fileAttachment = undefined }
    if (cover) { if (resource.coverImageAttachment?.publicId) oldAttachments.push(resource.coverImageAttachment); resource.coverImageAttachment = cover; resource.coverImageUrl = cover.url }
    if (title !== undefined) resource.title = title.trim()
    if (description !== undefined) resource.description = description.trim()
    if (category !== undefined) resource.category = category.trim()
    if (subject !== undefined) resource.subject = subject.trim()
    if (department !== undefined) resource.department = department.trim()
    if (semester !== undefined) resource.semester = semester.trim()
    if (academicYear !== undefined) resource.academicYear = academicYear.trim()
    if (tags !== undefined) resource.tags = cleanTags(tags)
    await resource.save()
    await Promise.allSettled(oldAttachments.map(deleteCampusAttachment))
    res.json({ success: true, message: 'Academic resource updated successfully.', resource })
  } catch (error) { await Promise.allSettled(uploaded.map(deleteCampusAttachment)); next(error) }
}

export const deleteAcademicResource = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' })
    const resource = await AcademicResource.findById(req.params.id)
    if (!resource) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    if (resource.uploaderClerkId !== userId) return res.status(403).json({ success: false, message: 'You can only delete resources uploaded by you.' })
    await resource.deleteOne()
    await Promise.allSettled([resource.fileAttachment, resource.coverImageAttachment].filter(Boolean).map(deleteCampusAttachment))
    await User.updateMany({ savedAcademicResourceIds: resource._id.toString() }, { $pull: { savedAcademicResourceIds: resource._id.toString() } })
    res.status(200).json({ success: true, message: 'Academic resource deleted successfully.' })
  } catch (error) { next(error) }
}

export const downloadAcademicResource = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' })
    const resource = await AcademicResource.findById(req.params.id)
    if (!resource) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    if (resource.fileAttachment?.mimeType === 'application/pdf') {
      const delivery = await fetch(resource.resourceUrl, { method: 'HEAD', signal: AbortSignal.timeout(10000) }).catch(() => null)
      if (!delivery?.ok) return res.status(502).json({ success: false, message: 'Cloudinary is blocking this previously uploaded PDF. Enable PDF and ZIP delivery in Cloudinary Security settings, or re-upload the file to CampusLoop.' })
    }
    resource.downloads += 1
    await resource.save()
    res.status(200).json({ success: true, resourceUrl: resource.resourceUrl, downloads: resource.downloads })
  } catch (error) { next(error) }
}

export const previewAcademicResource = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' })
    const resource = await AcademicResource.findById(req.params.id).select('resourceUrl fileAttachment')
    if (!resource) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    if (resource.fileAttachment?.mimeType !== 'application/pdf' || !resource.fileAttachment?.url) return res.status(415).json({ success: false, message: 'This resource does not have an uploaded PDF to preview.' })
    const source = new URL(resource.fileAttachment.url)
    if (source.protocol !== 'https:' || source.hostname !== 'res.cloudinary.com') return res.status(400).json({ success: false, message: 'The PDF preview source is not supported.' })
    const delivery = await fetch(source, { signal: AbortSignal.timeout(15000) }).catch(() => null)
    if (!delivery?.ok) return res.status(502).json({ success: false, message: 'Cloudinary is blocking this previously uploaded PDF. Enable PDF and ZIP delivery in Cloudinary Security settings, or re-upload the file to CampusLoop.' })
    const file = Buffer.from(await delivery.arrayBuffer())
    if (file.subarray(0, 5).toString() !== '%PDF-') return res.status(502).json({ success: false, message: 'Cloudinary did not return a valid PDF file.' })
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline', 'Cache-Control': 'private, max-age=300', 'Content-Length': String(file.length) })
    return res.send(file)
  } catch (error) { return next(error) }
}

export const getSavedAcademicResources = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    const user = await User.findOne({ clerkId: userId }).select('savedAcademicResourceIds').lean()
    const resources = await AcademicResource.find({ _id: { $in: user?.savedAcademicResourceIds || [] } }).sort({ createdAt: -1 }).lean()
    res.json({ success: true, resources })
  } catch (error) { next(error) }
}

export const toggleSavedAcademicResource = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' })
    const id = req.params.id
    if (!await AcademicResource.exists({ _id: id })) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    const user = await User.findOne({ clerkId: userId })
    if (!user) return res.status(404).json({ success: false, message: 'Student profile not found.' })
    const saved = user.savedAcademicResourceIds.includes(id)
    if (saved) user.savedAcademicResourceIds.pull(id)
    else user.savedAcademicResourceIds.addToSet(id)
    await user.save()
    res.json({ success: true, saved: !saved, savedCount: user.savedAcademicResourceIds.length })
  } catch (error) { next(error) }
}

export const reportAcademicResource = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : ''
    if (!userId) return res.status(401).json({ success: false, message: 'Please sign in.' })
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' })
    if (!reason || reason.length > 1000) return res.status(400).json({ success: false, message: 'Add a reason (up to 1000 characters).' })
    const resource = await AcademicResource.findById(req.params.id)
    if (!resource) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    if (resource.uploaderClerkId === userId) return res.status(400).json({ success: false, message: 'You cannot report your own resource.' })
    const priorReport = await Report.findOne({ reporterClerkId: userId, targetType: 'academic-resource', targetId: resource._id.toString(), status: { $in: ['Open', 'In review'] } })
    if (priorReport) return res.status(409).json({ success: false, message: 'You already reported this resource.' })
    const user = await User.findOne({ clerkId: userId }).select('name').lean()
    await Report.create({ reporterClerkId: userId, reporterName: user?.name || 'Campus member', category: 'Academic Resources', targetType: 'academic-resource', targetId: resource._id.toString(), subject: resource.title, description: reason })
    res.status(201).json({ success: true, message: 'Report submitted for review.' })
  } catch (error) { next(error) }
}
