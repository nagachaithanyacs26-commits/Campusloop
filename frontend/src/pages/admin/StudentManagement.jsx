
import { useCallback, useEffect, useState } from 'react'
import {
  Search,
  Users,
  GraduationCap,
  Building2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Mail,
  MapPin,
  BookOpen,
  CalendarDays,
  Filter,
  UserRound,
  AlertCircle,
} from 'lucide-react'
import {
  getAdminStudents,
  getAdminStudentStats,
} from '../../services/adminApi'
import useAdminPolling from '../../hooks/useAdminPolling'

const PAGE_SIZE = 10

const initialStats = {
  totalStudents: 0,
  departments: 0,
  courses: 0,
}

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {Number(value || 0).toLocaleString()}
          </h3>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
          <Icon size={21} />
        </div>
      </div>
    </div>
  )
}

function StudentAvatar({ student }) {
  if (student.avatar) {
    return (
      <img
        src={student.avatar}
        alt={student.name || 'Student'}
        className="h-10 w-10 rounded-full object-cover"
      />
    )
  }

  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
      {(student.name || 'S').charAt(0).toUpperCase()}
    </div>
  )
}

function StudentDetailsModal({ student, onClose }) {
  if (!student) return null

  const details = [
    { label: 'Email address', value: student.email, icon: Mail },
    { label: 'Phone number', value: student.phone, icon: UserRound },
    { label: 'College', value: student.college, icon: Building2 },
    { label: 'Department', value: student.department, icon: BookOpen },
    { label: 'Course', value: student.course, icon: GraduationCap },
    { label: 'Academic year', value: student.year, icon: CalendarDays },
    { label: 'Location', value: student.location, icon: MapPin },
  ]

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Student record
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Student details
            </h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close student details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50 px-6 py-6">
          <StudentAvatar student={student} />
          <div className="min-w-0">
            <h3 className="truncate text-xl font-bold text-slate-900">
              {student.name || 'Unnamed student'}
            </h3>
            <p className="mt-1 truncate text-sm text-slate-500">
              {student.headline || 'CampusLoop student'}
            </p>
          </div>
        </div>

        <div className="grid gap-5 p-6 sm:grid-cols-2">
          {details.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex gap-3">
              <div className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-600">
                <Icon size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-400">{label}</p>
                <p className="mt-1 break-words text-sm font-medium text-slate-800">
                  {value || 'Not provided'}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            About student
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {student.bio || 'No student bio has been added.'}
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default function StudentManagement() {
  const [students, setStudents] = useState([])
  const [stats, setStats] = useState(initialStats)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [year, setYear] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalStudents, setTotalStudents] = useState(0)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    try {
      const response = await getAdminStudentStats()
      setStats(response.stats || initialStats)
    } catch (err) {
      console.error('Could not load student statistics:', err)
    }
  }, [])

  const loadStudents = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getAdminStudents({
        search,
        department,
        year,
        page,
        limit: PAGE_SIZE,
      })

      setStudents(response.students || [])
      setTotalStudents(response.pagination?.totalStudents || 0)
      setTotalPages(Math.max(1, response.pagination?.totalPages || 1))
    } catch (err) {
      setStudents([])
      setTotalStudents(0)
      setTotalPages(1)
      setError(
        err.response?.data?.message ||
          'Unable to load student records. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [search, department, year, page])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  useAdminPolling(() => Promise.all([loadStats(), loadStudents()]), 30000)

  const handleSearch = (value) => {
    setSearch(value)
    setPage(1)
  }

  const handleDepartment = (value) => {
    setDepartment(value)
    setPage(1)
  }

  const handleYear = (value) => {
    setYear(value)
    setPage(1)
  }

  const clearFilters = () => {
    setSearch('')
    setDepartment('')
    setYear('')
    setPage(1)
  }

  const hasFilters = Boolean(search || department || year)
  const startRecord = totalStudents === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const endRecord = Math.min(page * PAGE_SIZE, totalStudents)

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <span>Administration</span>
            <span className="text-slate-300">/</span>
            <span>Students</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Student Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View and manage student records registered on CampusLoop.
          </p>
        </div>

        <button
          onClick={() => {
            loadStudents()
            loadStats()
          }}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh records
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Registered students"
          value={stats.totalStudents}
          description="Total student accounts"
          icon={Users}
        />
        <StatCard
          title="Departments"
          value={stats.departments}
          description="Departments represented"
          icon={Building2}
        />
        <StatCard
          title="Courses"
          value={stats.courses}
          description="Courses represented"
          icon={GraduationCap}
        />
      </div>

      {/* Student records */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-bold text-slate-900">Student directory</h2>
              <p className="mt-1 text-sm text-slate-500">
                Search, filter and inspect student records.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 sm:w-64">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Search students..."
                  className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="relative">
                <Filter
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <select
                  value={department}
                  onChange={(event) => handleDepartment(event.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-500 sm:w-48"
                >
                  <option value="">All departments</option>
                  {[
                    ...new Set(
                      students
                        .map((student) => student.department)
                        .filter(Boolean)
                    ),
                  ]
                    .sort()
                    .map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                </select>
              </div>

              <select
                value={year}
                onChange={(event) => handleYear(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 sm:w-40"
              >
                <option value="">All years</option>
                {['1st Year', '2nd Year', '3rd Year', '4th Year'].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="mt-3 text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              Clear all filters
            </button>
          )}
        </div>

        {error && (
          <div className="m-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Could not load student records</p>
              <p className="mt-1">{error}</p>
              <button
                onClick={loadStudents}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4 font-semibold">Student</th>
                <th className="px-5 py-4 font-semibold">Department</th>
                <th className="px-5 py-4 font-semibold">Course</th>
                <th className="px-5 py-4 font-semibold">Year</th>
                <th className="px-5 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-14 text-center">
                    <RefreshCw
                      size={22}
                      className="mx-auto animate-spin text-blue-700"
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      Loading student records...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    Student records could not be displayed.
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-14 text-center">
                    <Users size={28} className="mx-auto text-slate-300" />
                    <p className="mt-3 font-semibold text-slate-700">
                      No students found
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr
                    key={student._id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <StudentAvatar student={student} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {student.name || 'Unnamed student'}
                          </p>
                          <p className="mt-1 max-w-[230px] truncate text-xs text-slate-500">
                            {student.email || 'No email provided'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {student.department || '—'}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {student.course || '—'}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {student.year || '—'}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelectedStudent(student)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{startRecord}</span>
            {' '}to <span className="font-semibold text-slate-700">{endRecord}</span>
            {' '}of <span className="font-semibold text-slate-700">{totalStudents}</span>
            {' '}students
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} />
              Previous
            </button>

            <span className="px-2 text-xs font-medium text-slate-600">
              Page {page} of {totalPages}
            </span>

            <button
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      <StudentDetailsModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
      />
    </div>
  )
}
