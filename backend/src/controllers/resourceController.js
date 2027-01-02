import { getAuth } from '../utils/getAuth.js'
import mongoose from 'mongoose'
import Resource from '../models/Resource.js'
import User from '../models/User.js'
import { deleteCampusAttachment, uploadCampusAttachment } from '../utils/cloudinary.js'

// Get all resources
export const getResources = async (req, res, next) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      resources: resources.map((resource) => ({
        ...resource.toObject(),
        isOwner: Boolean(req.user && [req.user._id.toString(), req.user.clerkId].filter(Boolean).includes(resource.ownerClerkId)),
      })),
    })
  } catch (error) {
    next(error)
  }
}

// Add a new resource
export const createResource = async (req, res, next) => {
  const uploadedImages = []
  try {
    const { userId } = getAuth(req)

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Please sign in to add a resource.',
      })
    }

    const {
      title,
      description,
      category,
      categoryCustom = '',
      type,
      condition,
      dueInfo,
      subcategory = '',
      price,
      location = '',
      academicYear = '',
      tags = [],
      instructions = '',
      exchangeFor = '',
      images = [],
    } = req.body

    const resourceCategory = category || categoryCustom

    if (!title?.trim() || !description?.trim() || typeof resourceCategory !== 'string' || !resourceCategory.trim() || resourceCategory.trim().length > 80 || !type) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required resource details.',
      })
    }

    if (!Array.isArray(images) || images.length > 4) return res.status(400).json({ success: false, message: 'A resource can include up to 4 images.' })
    if (typeof subcategory !== 'string' || subcategory.length > 80 || typeof location !== 'string' || location.length > 120 || typeof academicYear !== 'string' || academicYear.length > 40 || typeof instructions !== 'string' || instructions.length > 1000 || typeof exchangeFor !== 'string' || exchangeFor.length > 500) return res.status(400).json({ success: false, message: 'One or more optional resource fields are too long.' })
    const normalizedTags = Array.isArray(tags) ? tags.map((tag) => typeof tag === 'string' ? tag.trim().slice(0, 40) : '').filter(Boolean).slice(0, 20) : []
    const numericPrice = price === '' || price === null || price === undefined ? null : Number(price)
    if (numericPrice !== null && (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 100000000)) return res.status(400).json({ success: false, message: 'Enter a valid resource price.' })
    if (type === 'For Sale' && numericPrice === null) return res.status(400).json({ success: false, message: 'Add a price for resources listed for sale.' })
    let totalImageBytes = 0
    for (const image of images) {
      const match = typeof image.dataUrl === 'string' ? image.dataUrl.match(/^data:(image\/(?:jpeg|png|webp|gif|avif));base64,([A-Za-z\d+/]+={0,2})$/) : null
      if (!match || image.mimeType !== match[1] || typeof image.name !== 'string' || !image.name.trim() || image.name.length > 255) return res.status(400).json({ success: false, message: 'Use a supported JPEG, PNG, WebP, GIF, or AVIF image.' })
      const bytes = Buffer.from(match[2], 'base64').length
      if (bytes > 2 * 1024 * 1024) return res.status(413).json({ success: false, message: 'Each image must be 2 MB or smaller.' })
      totalImageBytes += bytes
      if (totalImageBytes > 6 * 1024 * 1024) return res.status(413).json({ success: false, message: 'Resource images must total 6 MB or less.' })
    }

    const user = await User.findOne({ clerkId: userId })

    const ownerName = user?.name || 'Student'
    const department = user?.department || 'Student'

    for (const image of images) uploadedImages.push(await uploadCampusAttachment({ dataUrl: image.dataUrl, name: image.name.trim(), mimeType: image.mimeType }))

    const initials = ownerName
      .split(' ')
      .filter(Boolean)
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()

    const resource = await Resource.create({
      title: title.trim(),
      description: description.trim(),
      category: resourceCategory.trim(),
      type,
      condition: condition || 'Good',
      dueInfo: dueInfo || 'Available now',
      subcategory: subcategory.trim(),
      price: numericPrice,
      location: location.trim(),
      academicYear: academicYear.trim(),
      tags: normalizedTags,
      instructions: instructions.trim(),
      exchangeFor: exchangeFor.trim(),
      images: uploadedImages.map(({ name, url, publicId, resourceType }) => ({ name, url, publicId, resourceType })),
      owner: ownerName,
      ownerClerkId: userId,
      department,
      initials: initials || 'ST',
    })

    res.status(201).json({
      success: true,
      message: 'Resource added successfully',
      resource,
    })
  } catch (error) {
    await Promise.allSettled(uploadedImages.map(deleteCampusAttachment))
    next(error)
  }
}

// Update a resource
export const updateResource = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { id } = req.params

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Please sign in.',
      })
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid resource ID.',
      })
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'type',
      'status',
      'condition',
      'dueInfo',
      'subcategory', 'condition', 'price', 'location', 'academicYear', 'tags', 'instructions', 'exchangeFor',
    ]

    const updates = {}

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    })

    const resource = await Resource.findOneAndUpdate(
      {
        _id: id,
        ownerClerkId: userId,
      },
      updates,
      {
        returnDocument: 'after',
        runValidators: true,
      },
    )

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found or you cannot update it.',
      })
    }

    res.status(200).json({
      success: true,
      message: 'Resource updated successfully',
      resource,
    })
  } catch (error) {
    next(error)
  }
}

// Delete a resource
export const deleteResource = async (req, res, next) => {
  try {
    const { userId } = getAuth(req)
    const { id } = req.params

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Please sign in.',
      })
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid resource ID.',
      })
    }

    const resource = await Resource.findOneAndDelete({
      _id: id,
      ownerClerkId: userId,
    })

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found or you cannot delete it.',
      })
    }

    await Promise.allSettled((resource.images || []).map(deleteCampusAttachment))

    res.status(200).json({
      success: true,
      message: 'Resource deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}
