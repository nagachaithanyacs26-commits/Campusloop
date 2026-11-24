
import { useCallback, useEffect, useState } from 'react'
import {
  Package,
  Layers,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  BookOpen,
  Monitor,
  FileText,
  GraduationCap,
} from 'lucide-react'

import {
  getAdminResources,
  getAdminResourceStats,
  updateAdminResourceStatus,
  deleteAdminResource,
} from '../../services/adminApi'
import useAdminPolling from '../../hooks/useAdminPolling'

const categories = [
  'Electronics',
  'Books',
  'Stationery',
  'Study Materials',
]

const initialStats = {
  totalResources: 0,
  availableResources: 0,
  unavailableResources: 0,
  categories: 0,
}

const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Something went wrong.'

const formatDate = (date) => {
  if (!date) return '—'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const categoryIcon = (category) => {
  switch (category) {
    case 'Electronics':
      return Monitor
    case 'Books':
      return BookOpen
    case 'Stationery':
      return FileText
    case 'Study Materials':
      return GraduationCap
    default:
      return Package
  }
}

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
          <Icon size={21} />
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const available = status === 'Available'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        available
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-slate-100 text-slate-600'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          available ? 'bg-emerald-500' : 'bg-slate-400'
        }`}
      />
      {status || 'Unavailable'}
    </span>
  )
}

function ResourceDetailsModal({ resource, onClose, onStatusChange }) {
  if (!resource) return null

  const Icon = categoryIcon(resource.category)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-blue-700">
              Resource details
            </p>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              {resource.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
              <Icon size={25} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">
                {resource.category}
              </p>
              <p className="text-sm text-slate-500">
                {resource.type} resource
              </p>
            </div>

            <StatusBadge status={resource.status} />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Description
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {resource.description || 'No description provided.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-400">Owner</p>
              <p className="mt-1 font-medium text-slate-800">
                {resource.owner || 'Unknown'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Department</p>
              <p className="mt-1 font-medium text-slate-800">
                {resource.department || '—'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Condition</p>
              <p className="mt-1 font-medium text-slate-800">
                {resource.condition || '—'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Availability information</p>
              <p className="mt-1 font-medium text-slate-800">
                {resource.dueInfo || '—'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Date added</p>
              <p className="mt-1 font-medium text-slate-800">
                {formatDate(resource.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Resource ID</p>
              <p className="mt-1 break-all font-mono text-xs text-slate-600">
                {resource._id}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              onClick={() =>
                onStatusChange(
                  resource,
                  resource.status === 'Available'
                    ? 'Unavailable'
                    : 'Available'
                )
              }
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Mark {resource.status === 'Available' ? 'unavailable' : 'available'}
            </button>

            <button
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ResourceManagement() {
  const [resources, setResources] = useState([])
  const [stats, setStats] = useState(initialStats)
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalResources: 0,
    pageSize: 10,
  })

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')

  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [selectedResource, setSelectedResource] = useState(null)

  const loadStats = useCallback(async () => {
    setStatsLoading(true)

    try {
      const result = await getAdminResourceStats()
      setStats(result.stats || initialStats)
    } catch (err) {
      setActionError(`Could not load resource statistics: ${getErrorMessage(err)}`)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  const loadResources = useCallback(async (page = 1) => {
    setLoading(true)
    setError('')

    try {
      const result = await getAdminResources({
        search,
        category,
        type,
        status,
        page,
        limit: 10,
      })

      setResources(result.resources || [])
      setPagination(
        result.pagination || {
          currentPage: 1,
          totalPages: 1,
          totalResources: 0,
          pageSize: 10,
        }
      )
    } catch (err) {
      setResources([])
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [search, category, type, status])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    loadResources(1)
  }, [loadResources])

  const refreshAll = useCallback(async () => {
    await Promise.all([loadStats(), loadResources(pagination.currentPage)])
  }, [loadStats, loadResources, pagination.currentPage])

  useAdminPolling(refreshAll, 30000)

  const handleStatusChange = async (resource, nextStatus) => {
    const confirmed = window.confirm(
      `Are you sure you want to mark "${resource.title}" as ${nextStatus.toLowerCase()}?`
    )

    if (!confirmed) return

    setBusyId(resource._id)
    setActionError('')

    try {
      await updateAdminResourceStatus(resource._id, nextStatus)

      if (selectedResource?._id === resource._id) {
        setSelectedResource({ ...resource, status: nextStatus })
      }

      await Promise.all([
        loadResources(pagination.currentPage),
        loadStats(),
      ])
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setBusyId('')
    }
  }

  const handleDelete = async (resource) => {
    const confirmed = window.confirm(
      `Delete "${resource.title}" permanently? This action cannot be undone.`
    )

    if (!confirmed) return

    setBusyId(resource._id)
    setActionError('')

    try {
      await deleteAdminResource(resource._id)

      if (selectedResource?._id === resource._id) {
        setSelectedResource(null)
      }

      const nextPage =
        resources.length === 1 && pagination.currentPage > 1
          ? pagination.currentPage - 1
          : pagination.currentPage

      await Promise.all([
        loadResources(nextPage),
        loadStats(),
      ])
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setBusyId('')
    }
  }

  const clearFilters = () => {
    setSearch('')
    setCategory('')
    setType('')
    setStatus('')
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <span>Administration</span>
            <span className="text-slate-300">/</span>
            <span>Resources</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Resource Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor and manage resources shared across CampusLoop.
          </p>
        </div>

        <button
          onClick={refreshAll}
          disabled={loading || statsLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh records
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total resources"
          value={statsLoading ? '—' : stats.totalResources}
          description="Resources registered on CampusLoop"
          icon={Package}
        />

        <StatCard
          title="Available"
          value={statsLoading ? '—' : stats.availableResources}
          description="Currently available resources"
          icon={CheckCircle2}
        />

        <StatCard
          title="Unavailable"
          value={statsLoading ? '—' : stats.unavailableResources}
          description="Resources not currently available"
          icon={XCircle}
        />

        <StatCard
          title="Categories"
          value={statsLoading ? '—' : stats.categories}
          description="Resource categories represented"
          icon={Layers}
        />
      </div>

      {/* Action error */}
      {actionError && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="flex-1">{actionError}</p>
          <button onClick={() => setActionError('')} aria-label="Dismiss">
            <X size={17} />
          </button>
        </div>
      )}

      {/* Resource directory */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="mb-4">
            <h2 className="font-bold text-slate-900">Resource directory</h2>
            <p className="mt-1 text-sm text-slate-500">
              Search, inspect and manage student-submitted resources.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title or owner..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="">All types</option>
              <option value="Borrow">Borrow</option>
              <option value="Share">Share</option>
            </select>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="">All statuses</option>
              <option value="Available">Available</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {pagination.totalResources} resource record(s) found
            </p>

            {(search || category || type || status) && (
              <button
                onClick={clearFilters}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Error state */}
        {error && (
          <div className="m-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold">Could not load resource records</p>
              <p className="mt-1">{error}</p>
              <button
                onClick={() => loadResources(pagination.currentPage)}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-y border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Resource</th>
                <th className="px-5 py-4">Owner</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Type</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Date added</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-5 py-16 text-center">
                    <RefreshCw className="mx-auto animate-spin text-blue-600" size={24} />
                    <p className="mt-3 text-sm text-slate-500">
                      Loading resource records...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center text-sm text-slate-400">
                    Resource records could not be displayed.
                  </td>
                </tr>
              ) : resources.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-16 text-center">
                    <Package size={30} className="mx-auto text-slate-300" />
                    <p className="mt-3 font-semibold text-slate-700">
                      No resources found
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                resources.map((resource) => {
                  const Icon = categoryIcon(resource.category)

                  return (
                    <tr key={resource._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-700">
                            <Icon size={19} />
                          </div>
                          <div className="max-w-[220px]">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {resource.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {resource.condition || 'Condition not specified'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-800">
                          {resource.owner || 'Unknown'}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {resource.department || '—'}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {resource.category}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {resource.type}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={resource.status} />
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {formatDate(resource.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedResource(resource)}
                            title="View details"
                            className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            onClick={() =>
                              handleStatusChange(
                                resource,
                                resource.status === 'Available'
                                  ? 'Unavailable'
                                  : 'Available'
                              )
                            }
                            disabled={busyId === resource._id}
                            title={resource.status === 'Available' ? 'Mark unavailable' : 'Mark available'}
                            className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                          >
                            {resource.status === 'Available'
                              ? <XCircle size={17} />
                              : <CheckCircle2 size={17} />}
                          </button>

                          <button
                            onClick={() => handleDelete(resource)}
                            disabled={busyId === resource._id}
                            title="Delete resource"
                            className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            Page {pagination.currentPage} of {pagination.totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadResources(pagination.currentPage - 1)}
              disabled={loading || pagination.currentPage <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} />
              Previous
            </button>

            <button
              onClick={() => loadResources(pagination.currentPage + 1)}
              disabled={loading || pagination.currentPage >= pagination.totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>

      <ResourceDetailsModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
        onStatusChange={handleStatusChange}
      />
    </div>
  )
}
