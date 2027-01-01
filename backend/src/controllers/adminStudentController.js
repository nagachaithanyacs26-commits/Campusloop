
import User from '../models/User.js'
import Post from '../models/Post.js'
import Event from '../models/Event.js'
import StudyGroup from '../models/StudyGroup.js'
import Resource from '../models/Resource.js'
import ResourceRequest from '../models/ResourceRequest.js'

// GET /api/admin/students
export const getAdminStudents = async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      course = '',
      year = '',
      sort = 'recent',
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
        { course: searchRegex },
        { department: searchRegex },
        { clerkId: searchRegex },
      ]
    }

    if (department.trim()) {
      filter.department = department.trim()
    }

    if (year.trim()) {
      filter.year = year.trim()
    }
    if (course.trim()) filter.course = course.trim()

    const sortOptions = {
      recent: { createdAt: -1, _id: -1 },
      oldest: { createdAt: 1, _id: 1 },
      nameAsc: { name: 1, _id: 1 },
      nameDesc: { name: -1, _id: -1 },
      department: { department: 1, name: 1, _id: 1 },
    }

    const totalStudents = await User.countDocuments(filter)

    const students = await User.find(filter)
      .select('clerkId name headline email phone location course department year college bio avatar skills interests createdAt')
      .sort(sortOptions[sort] || sortOptions.recent)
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
    const monthStart = new Date()
    monthStart.setDate(1)
    monthStart.setHours(0, 0, 0, 0)
    const [totalStudents, departments, courses, newThisMonth, byYear, byDepartment] = await Promise.all([
      User.countDocuments(),
      User.distinct('department', {
        department: { $exists: true, $nin: ['', null] },
      }),
      User.distinct('course', {
        course: { $exists: true, $nin: ['', null] },
      }),
      User.countDocuments({ createdAt: { $gte: monthStart } }),
      User.aggregate([{ $match: { year: { $nin: ['', null] } } }, { $group: { _id: '$year', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      User.aggregate([{ $match: { department: { $nin: ['', null] } } }, { $group: { _id: '$department', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    ])

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        departments: departments.length,
        courses: courses.length,
        newThisMonth,
        byYear,
        byDepartment,
        departmentList: departments.sort((a, b) => a.localeCompare(b)),
        courseList: courses.sort((a, b) => a.localeCompare(b)),
        yearList: byYear.map((item) => item._id),
      },
    })
  } catch (error) {
    next(error)
  }
}

// GET /api/admin/students/:clerkId
export const getAdminStudentDetails = async (req, res, next) => {
  try {
    const student = await User.findOne({ clerkId: req.params.clerkId })
      .select('clerkId name headline email phone location course department year college bio avatar skills interests createdAt')
      .lean()
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' })
    const clerkId = student.clerkId
    const [posts, eventRegistrations, groups, resources, resourceRequests] = await Promise.all([
      Post.countDocuments({ authorClerkId: clerkId }),
      Event.countDocuments({ attendees: clerkId }),
      StudyGroup.countDocuments({ members: clerkId }),
      Resource.countDocuments({ ownerClerkId: clerkId }),
      ResourceRequest.countDocuments({ requesterClerkId: clerkId }),
    ])
    return res.json({ success: true, student, activity: { posts, eventRegistrations, groups, resources, resourceRequests } })
  } catch (error) { return next(error) }
}

// PUT /api/admin/students/:clerkId
export const updateAdminStudent = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'phone', 'location', 'course', 'department', 'year', 'college', 'bio', 'headline']
    const updates = {}
    for (const key of allowedFields) {
      if (req.body[key] === undefined) continue
      if (typeof req.body[key] !== 'string') return res.status(400).json({ success: false, message: `${key} must be text.` })
      updates[key] = req.body[key].trim()
    }
    if (Object.hasOwn(updates, 'name') && !updates.name) return res.status(400).json({ success: false, message: 'Student name is required.' })
    if (!Object.keys(updates).length) return res.status(400).json({ success: false, message: 'Provide at least one profile field to update.' })
    const student = await User.findOneAndUpdate({ clerkId: req.params.clerkId }, { $set: updates }, { returnDocument: 'after', runValidators: true })
      .select('clerkId name headline email phone location course department year college bio avatar skills interests createdAt')
      .lean()
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' })
    return res.json({ success: true, student })
  } catch (error) { return next(error) }
}
