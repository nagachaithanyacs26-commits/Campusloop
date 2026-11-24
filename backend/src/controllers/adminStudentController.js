
import User from '../models/User.js'

// GET /api/admin/students
export const getAdminStudents = async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      year = '',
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
        { name: searchRegex },
        { email: searchRegex },
        { college: searchRegex },
      ]
    }

    if (department.trim()) {
      filter.department = department.trim()
    }

    if (year.trim()) {
      filter.year = year.trim()
    }

    const totalStudents = await User.countDocuments(filter)

    const students = await User.find(filter)
      .select(
        'name headline email phone location course department year college bio avatar skills interests createdAt'
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .lean()

    return res.status(200).json({
      success: true,
      students,
      pagination: {
        currentPage,
        pageSize: pageLimit,
        totalStudents,
        totalPages: Math.max(1, Math.ceil(totalStudents / pageLimit)),
      },
    })
  } catch (error) {
    next(error)
  }
}

// GET /api/admin/students/stats
export const getAdminStudentStats = async (req, res, next) => {
  try {
    const [totalStudents, departments, courses] = await Promise.all([
      User.countDocuments(),
      User.distinct('department', {
        department: { $exists: true, $nin: ['', null] },
      }),
      User.distinct('course', {
        course: { $exists: true, $nin: ['', null] },
      }),
    ])

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        departments: departments.length,
        courses: courses.length,
      },
    })
  } catch (error) {
    next(error)
  }
}
