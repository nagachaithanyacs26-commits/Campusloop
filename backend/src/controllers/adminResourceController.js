
import mongoose from 'mongoose'
import Resource from '../models/Resource.js'
import AuditLog from '../models/AuditLog.js'

const logAdminChange = (req, action, resource) => AuditLog.create({
  actor: req.adminUser?.name || 'CampusLoop Admin',
  actorEmail: req.adminUser?.email || process.env.ADMIN_EMAIL || '',
  action,
  targetType: 'resource',
  targetId: String(resource._id),
  targetLabel: resource.title,
})

// GET /api/admin/resources
export const getAdminResources = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      type = '',
      status = '',
      page = 1,
      limit = 10,
    } = req.query

    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1)
    const pageLimit = Math.min(
      100,
      Math.max(1, Number.parseInt(limit, 10) || 10)
    )

    const filter = {}

    if (search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const searchRegex = new RegExp(safeSearch, 'i')

      filter.$or = [
        { title: searchRegex },
        { owner: searchRegex },
        { department: searchRegex },
        { description: searchRegex },
      ]
    }

    if (category.trim()) filter.category = category.trim()
    if (type.trim()) filter.type = type.trim()
    if (status.trim()) filter.status = status.trim()

    const totalResources = await Resource.countDocuments(filter)

    const resources = await Resource.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean()

    return res.status(200).json({
      success: true,
      resources,
      pagination: {
        currentPage,
        pageSize: pageLimit,
        totalResources,
        totalPages: Math.max(1, Math.ceil(totalResources / pageLimit)),
      },
    })
  } catch (error) {
    next(error)
  }
}

// GET /api/admin/resources/stats
export const getAdminResourceStats = async (req, res, next) => {
  try {
    const [
      totalResources,
      availableResources,
      unavailableResources,
      categories,
    ] = await Promise.all([
      Resource.countDocuments(),
      Resource.countDocuments({ status: 'Available' }),
      Resource.countDocuments({ status: 'Unavailable' }),
      Resource.distinct('category'),
    ])

    return res.status(200).json({
      success: true,
      stats: {
        totalResources,
        availableResources,
        unavailableResources,
        categories: categories.length,
      },
    })
  } catch (error) {
    next(error)
  }
}

// PATCH /api/admin/resources/:id/status
export const updateAdminResourceStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const { status } = req.body

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid resource ID.',
      })
    }

    if (!['Available', 'Unavailable'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Available or Unavailable.',
      })
    }

    const resource = await Resource.findByIdAndUpdate(
      id,
      { status },
      { returnDocument: 'after', runValidators: true }
    )

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      })
    }

    await logAdminChange(req, `Marked a resource ${status.toLowerCase()}`, resource)

    return res.status(200).json({
      success: true,
      message: `Resource marked as ${status.toLowerCase()}.`,
      resource,
    })
  } catch (error) {
    next(error)
  }
}

// DELETE /api/admin/resources/:id
export const deleteAdminResource = async (req, res, next) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid resource ID.',
      })
    }

    const resource = await Resource.findByIdAndDelete(id)

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      })
    }

    await logAdminChange(req, 'Deleted a shared resource', resource)

    return res.status(200).json({
      success: true,
      message: 'Resource deleted successfully.',
    })
  } catch (error) {
    next(error)
  }
}
