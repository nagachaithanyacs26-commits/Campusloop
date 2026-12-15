import mongoose from 'mongoose'
import AcademicResource from '../models/AcademicResource.js'
import User from '../models/User.js'
import { deleteCampusAttachment, uploadCampusAttachment } from '../utils/cloudinary.js'

const documentTypes = new Set(['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'application/x-zip-compressed'])
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const tagsFrom = (tags) => Array.isArray(tags) ? [...new Set(tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim().slice(0, 40)).filter(Boolean))].slice(0, 20) : typeof tags === 'string' ? [...new Set(tags.split(',').map((tag) => tag.trim().slice(0, 40)).filter(Boolean))].slice(0, 20) : []

async function uploadInput(input, allowedTypes, maxBytes, message) {
  if (!input) return null
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 255 || !allowedTypes.has(input.mimeType)) throw Object.assign(new Error(message), { status: 400 })
  const match = typeof input.dataUrl === 'string' ? input.dataUrl.match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z\d+/]+={0,2})$/) : null
  if (!match || match[1] !== input.mimeType) throw Object.assign(new Error(message), { status: 400 })
  if (Buffer.from(match[2], 'base64').length > maxBytes) throw Object.assign(new Error('The uploaded file is too large.'), { status: 413 })
  return uploadCampusAttachment({ dataUrl: input.dataUrl, name: input.name.trim(), mimeType: input.mimeType })
}

function validateResourceUrl(value) {
  try {
    const parsed = new URL(value)
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : null
  } catch {
    return null
  }
}

export const getAdminAcademicResources = async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 120) : ''
    const filter = {}
    if (req.query.category) filter.category = req.query.category
    if (search) {
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const expression = new RegExp(safe, 'i')
      filter.$or = [{ title: expression }, { subject: expression }, { description: expression }, { uploaderName: expression }, { department: expression }, { tags: expression }]
    }
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20))
    const [total, resources, categories] = await Promise.all([
      AcademicResource.countDocuments(filter),
      AcademicResource.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AcademicResource.distinct('category'),
    ])
    return res.json({ success: true, resources, categories: categories.filter(Boolean).sort(), pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } })
  } catch (error) { return next(error) }
}

export const createAdminAcademicResource = async (req, res, next) => {
  const uploaded = []
  try {
    const { title, description = '', category, subject, department = '', semester = '', academicYear = '', resourceUrl = '', tags = '', fileUpload, coverImage } = req.body
    if (typeof title !== 'string' || !title.trim() || typeof category !== 'string' || !category.trim() || typeof subject !== 'string' || !subject.trim()) return res.status(400).json({ success: false, message: 'Title, category, and subject are required.' })
    if ([description, department, semester, academicYear, resourceUrl].some((value) => typeof value !== 'string') || title.length > 150 || description.length > 1000 || category.length > 80 || subject.length > 150 || department.length > 120 || semester.length > 40 || academicYear.length > 40) return res.status(400).json({ success: false, message: 'One or more fields are invalid or too long.' })
    const document = await uploadInput(fileUpload, documentTypes, 5 * 1024 * 1024, 'Use a PDF, DOC, DOCX, PPT, PPTX, or ZIP file.')
    if (document) uploaded.push(document)
    const cover = await uploadInput(coverImage, imageTypes, 1.5 * 1024 * 1024, 'Use a JPEG, PNG, or WebP cover image.')
    if (cover) uploaded.push(cover)
    const finalUrl = document?.url || validateResourceUrl(resourceUrl.trim())
    if (!finalUrl) {
      await Promise.allSettled(uploaded.map(deleteCampusAttachment))
      return res.status(400).json({ success: false, message: 'Upload a document or enter a valid HTTP/HTTPS URL.' })
    }
    const resource = await AcademicResource.create({ title: title.trim(), description: description.trim(), category: category.trim(), subject: subject.trim(), department: department.trim(), semester: semester.trim(), academicYear: academicYear.trim(), tags: tagsFrom(tags), resourceUrl: finalUrl, fileName: document?.name || '', fileAttachment: document || undefined, coverImageUrl: cover?.url || '', coverImageAttachment: cover || undefined, uploaderClerkId: req.adminUser.id, uploaderName: req.adminUser.name })
    return res.status(201).json({ success: true, resource })
  } catch (error) {
    await Promise.allSettled(uploaded.map(deleteCampusAttachment))
    return next(error)
  }
}

export const updateAdminAcademicResource = async (req, res, next) => {
  const uploaded = []
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid academic resource ID.' })
    const resource = await AcademicResource.findById(req.params.id)
    if (!resource) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    const { title, description, category, subject, department, semester, academicYear, resourceUrl, tags, fileUpload, coverImage } = req.body
    const limits = [['title', title, 150], ['description', description, 1000], ['category', category, 80], ['subject', subject, 150], ['department', department, 120], ['semester', semester, 40], ['academicYear', academicYear, 40]]
    for (const [field, value, max] of limits) if (value !== undefined && (typeof value !== 'string' || value.length > max)) return res.status(400).json({ success: false, message: `${field} is invalid or too long.` })
    if (['title', 'category', 'subject'].some((field) => req.body[field] !== undefined && !req.body[field].trim())) return res.status(400).json({ success: false, message: 'Title, category, and subject are required.' })
    const document = await uploadInput(fileUpload, documentTypes, 5 * 1024 * 1024, 'Use a PDF, DOC, DOCX, PPT, PPTX, or ZIP file.')
    if (document) uploaded.push(document)
    const cover = await uploadInput(coverImage, imageTypes, 1.5 * 1024 * 1024, 'Use a JPEG, PNG, or WebP cover image.')
    if (cover) uploaded.push(cover)
    const oldAttachments = []
    if (document) {
      if (resource.fileAttachment?.publicId) oldAttachments.push(resource.fileAttachment)
      resource.fileAttachment = document
      resource.resourceUrl = document.url
      resource.fileName = document.name
    } else if (resourceUrl !== undefined && resourceUrl.trim() && resourceUrl.trim() !== resource.resourceUrl) {
      const validUrl = validateResourceUrl(resourceUrl.trim())
      if (!validUrl) return res.status(400).json({ success: false, message: 'Enter a valid HTTP/HTTPS resource URL.' })
      resource.resourceUrl = validUrl
      if (resource.fileAttachment?.publicId) oldAttachments.push(resource.fileAttachment)
      resource.fileAttachment = undefined
      resource.fileName = ''
    }
    if (cover) {
      if (resource.coverImageAttachment?.publicId) oldAttachments.push(resource.coverImageAttachment)
      resource.coverImageAttachment = cover
      resource.coverImageUrl = cover.url
    }
    for (const [field] of limits) if (req.body[field] !== undefined) resource[field] = req.body[field].trim()
    if (tags !== undefined) resource.tags = tagsFrom(tags)
    await resource.save()
    await Promise.allSettled(oldAttachments.map(deleteCampusAttachment))
    return res.json({ success: true, resource })
  } catch (error) {
    await Promise.allSettled(uploaded.map(deleteCampusAttachment))
    return next(error)
  }
}

export const deleteAdminAcademicResource = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid academic resource ID.' })
    const resource = await AcademicResource.findById(req.params.id)
    if (!resource) return res.status(404).json({ success: false, message: 'Academic resource not found.' })
    await resource.deleteOne()
    await Promise.allSettled([resource.fileAttachment, resource.coverImageAttachment].filter(Boolean).map(deleteCampusAttachment))
    await User.updateMany({ savedAcademicResourceIds: resource._id.toString() }, { $pull: { savedAcademicResourceIds: resource._id.toString() } })
    return res.json({ success: true, message: 'Academic resource deleted.' })
  } catch (error) { return next(error) }
}
