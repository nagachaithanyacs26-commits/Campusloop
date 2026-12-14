import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, Building2, CalendarDays, ChevronLeft, ChevronRight, Download, Eye, GraduationCap, Mail, MapPin, Pencil, Phone, RefreshCw, Search, Users, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { getAdminStudentDetails, getAdminStudents, getAdminStudentStats, updateAdminStudent } from '../../services/adminApi'

const PAGE_SIZE = 10
const initialStats = { totalStudents: 0, departments: 0, courses: 0, newThisMonth: 0, byDepartment: [], byYear: [], departmentList: [], courseList: [], yearList: [] }
const fieldClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50'
const editableFields = [['name', 'Full name'], ['phone', 'Contact number'], ['college', 'College'], ['department', 'Department'], ['course', 'Course'], ['year', 'Academic year'], ['location', 'Location'], ['headline', 'Headline']]

function StatCard({ title, value, description, icon: Icon, tone }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{title}</p><p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{Number(value || 0).toLocaleString()}</p><p className="mt-1 text-xs text-slate-400">{description}</p></div><span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}><Icon size={20} /></span></div></article>
}

function Avatar({ student, size = 'h-10 w-10' }) {
  return student.avatar ? <img src={student.avatar} alt="" className={`${size} shrink-0 rounded-full object-cover`} /> : <span className={`${size} grid shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700`}>{(student.name || 'S').trim().split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase()}</span>
}

function StudentModal({ student, onClose, onSaved }) {
  const [record, setRecord] = useState(student)
  const [activity, setActivity] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({})
  const [tab, setTab] = useState('Overview')

  useEffect(() => {
    let active = true
    getAdminStudentDetails(student.clerkId).then((result) => { if (active) { setRecord(result.student); setActivity(result.activity || {}) } }).catch((error) => toast.error(error.response?.data?.message || 'Student details could not be loaded.')).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [student.clerkId])

  const beginEdit = () => { setForm(Object.fromEntries(editableFields.map(([key]) => [key, record[key] || '']))); setEditing(true) }
  const save = async (event) => {
    event.preventDefault(); setSaving(true)
    try { const result = await updateAdminStudent(record.clerkId, form); setRecord(result.student); setEditing(false); toast.success('Student profile updated.'); onSaved(result.student) }
    catch (error) { toast.error(error.response?.data?.message || 'Student profile could not be updated.') }
    finally { setSaving(false) }
  }
  const details = [['Email address', record.email, Mail], ['Contact number', record.phone, Phone], ['College', record.college, Building2], ['Department', record.department, GraduationCap], ['Course', record.course, GraduationCap], ['Academic year', record.year, CalendarDays], ['Location', record.location, MapPin]]

  return <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 p-3 sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section role="dialog" aria-modal="true" aria-labelledby="student-dialog-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"><header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-7"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-600">Student record</p><h2 id="student-dialog-title" className="mt-1 text-lg font-bold text-slate-900">Profile & campus activity</h2></div><button onClick={onClose} aria-label="Close student profile" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-5 sm:px-7"><div className="flex min-w-0 items-center gap-3"><Avatar student={record} size="h-14 w-14" /><div className="min-w-0"><h3 className="truncate text-lg font-bold text-slate-900">{record.name || 'Unnamed student'}</h3><p className="truncate text-sm text-slate-500">{record.email || 'No email provided'}</p></div></div><button onClick={editing ? () => setEditing(false) : beginEdit} className="inline-flex items-center gap-2 rounded-xl border border-white bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:text-indigo-700">{editing ? <X size={15} /> : <Pencil size={15} />}{editing ? 'Cancel editing' : 'Edit profile'}</button></div>
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-100 px-5 sm:px-7">{['Overview', 'Academic Details', 'Campus Activity', 'Account Information'].map((name) => <button key={name} onClick={() => setTab(name)} className={`shrink-0 border-b-2 px-3 py-3 text-xs font-semibold ${tab === name ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{name}</button>)}</nav>
      <div className="p-5 sm:p-7">{loading ? <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div> : editing ? <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">{editableFields.map(([key, label]) => <label key={key} className="text-xs font-semibold text-slate-500">{label}<input required={key === 'name'} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className={`${fieldClass} mt-1`} /></label>)}<label className="text-xs font-semibold text-slate-500 sm:col-span-2">About<textarea rows="4" value={form.bio ?? record.bio ?? ''} onChange={(event) => setForm({ ...form, bio: event.target.value })} className={`${fieldClass} mt-1`} /></label><div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button disabled={saving} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Save changes'}</button></div></form> : <>
        {(tab === 'Overview' || tab === 'Academic Details') && <div className="grid gap-4 sm:grid-cols-2">{details.filter(([label]) => tab === 'Overview' ? ['Email address', 'Contact number', 'College'].includes(label) : ['Department', 'Course', 'Academic year', 'Location'].includes(label)).map(([label, value, Icon]) => <div key={label} className="flex gap-3 rounded-xl bg-slate-50 p-3.5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-indigo-600"><Icon size={17} /></span><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-800">{value || 'Not provided'}</p></div></div>)}</div>}
        {tab === 'Overview' && <div className="mt-5 rounded-xl border border-slate-100 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">About</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{record.bio || 'No student bio has been added.'}</p></div>}
        {tab === 'Campus Activity' && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[['Feed posts', activity?.posts], ['Event registrations', activity?.eventRegistrations], ['Study groups joined', activity?.groups], ['Resources shared', activity?.resources], ['Resource requests', activity?.resourceRequests]].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{Number(value || 0).toLocaleString()}</p></div>)}</div>}
        {tab === 'Account Information' && <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Registration date</p><p className="mt-1 text-sm font-semibold text-slate-800">{record.createdAt ? new Date(record.createdAt).toLocaleString() : 'Not available'}</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Account identifier</p><p className="mt-1 break-all text-sm font-semibold text-slate-800">{record.clerkId}</p></div><p className="text-xs leading-5 text-slate-400 sm:col-span-2">Authentication and account status are managed by the student identity provider and are not editable here.</p></div>}
      </>}</div>
    </section></div>
}

export default function StudentManagement() {
  const [students, setStudents] = useState([])
  const [stats, setStats] = useState(initialStats)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [course, setCourse] = useState('')
  const [year, setYear] = useState('')
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalStudents, setTotalStudents] = useState(0)
  const [selected, setSelected] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => { try { const result = await getAdminStudentStats(); setStats({ ...initialStats, ...result.stats }) } catch (requestError) { setError(requestError.response?.data?.message || 'Student statistics could not be loaded.') } }, [])
  const loadStudents = useCallback(async () => {
    setLoading(true); setError('')
    try { const result = await getAdminStudents({ search, department, course, year, sort, page, limit: PAGE_SIZE }); setStudents(result.students || []); setTotalStudents(result.pagination?.totalStudents || 0); setTotalPages(Math.max(1, result.pagination?.totalPages || 1)); setSelectedIds([]) }
    catch (requestError) { setStudents([]); setTotalStudents(0); setTotalPages(1); setError(requestError.response?.data?.message || 'Unable to load student records. Please try again.') }
    finally { setLoading(false) }
  }, [search, department, course, year, sort, page])
  const refresh = useCallback(() => Promise.all([loadStats(), loadStudents()]), [loadStats, loadStudents])
  useEffect(() => { loadStats() }, [loadStats])
  useEffect(() => { loadStudents() }, [loadStudents])
  useEffect(() => { const timer = window.setInterval(refresh, 30000); return () => window.clearInterval(timer) }, [refresh])

  const filtersActive = Boolean(search || department || course || year)
  const startRecord = totalStudents ? (page - 1) * PAGE_SIZE + 1 : 0
  const endRecord = Math.min(page * PAGE_SIZE, totalStudents)
  const allOnPageSelected = students.length > 0 && students.every((student) => selectedIds.includes(student.clerkId))
  const togglePage = () => setSelectedIds(allOnPageSelected ? [] : students.map((student) => student.clerkId))
  const toggleOne = (id) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const clearFilters = () => { setSearch(''); setDepartment(''); setCourse(''); setYear(''); setSort('recent'); setPage(1) }

  const csvRows = useMemo(() => [['Name', 'Email', 'Department', 'Course', 'Academic year', 'College', 'Registration date'], ...students.filter((student) => selectedIds.length === 0 || selectedIds.includes(student.clerkId)).map((student) => [student.name, student.email, student.department, student.course, student.year, student.college, student.createdAt])], [students, selectedIds])
  const exportCsv = async (allFiltered = false) => {
    try {
      let rows = csvRows
      if (allFiltered && selectedIds.length === 0 && totalPages > 1) {
        const batches = await Promise.all(Array.from({ length: totalPages }, (_, index) => getAdminStudents({ search, department, course, year, sort, page: index + 1, limit: 100 })))
        const all = batches.flatMap((result) => result.students || [])
        rows = [['Name', 'Email', 'Department', 'Course', 'Academic year', 'College', 'Registration date'], ...all.map((student) => [student.name, student.email, student.department, student.course, student.year, student.college, student.createdAt])]
      }
      const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
      const blob = new Blob([rows.map((row) => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'campusloop-students.csv'; link.click(); URL.revokeObjectURL(url)
      toast.success(`Exported ${rows.length - 1} student record(s).`)
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Student export could not be created.') }
  }

  const openProfile = (student) => setSelected(student)
  const handleSaved = (updatedStudent) => { setStudents((current) => current.map((item) => item.clerkId === updatedStudent.clerkId ? { ...item, ...updatedStudent } : item)); setSelected(updatedStudent) }

  return <div className="space-y-6">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700">Administration <span className="text-slate-300">/</span> Students</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Student Management</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Manage student accounts, academic information, and campus participation from one place.</p></div><div className="flex flex-wrap gap-2"><button onClick={refresh} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Refresh records</button><button onClick={() => exportCsv(selectedIds.length === 0)} disabled={loading || !students.length} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"><Download size={15} />{selectedIds.length ? `Export selected (${selectedIds.length})` : 'Export students'}</button></div></header>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><StatCard title="Registered students" value={stats.totalStudents} description="Total student profiles" icon={Users} tone="bg-blue-50 text-blue-700" /><StatCard title="Departments" value={stats.departments} description="Departments represented" icon={Building2} tone="bg-violet-50 text-violet-700" /><StatCard title="Courses" value={stats.courses} description="Courses represented" icon={GraduationCap} tone="bg-emerald-50 text-emerald-700" /><StatCard title="New this month" value={stats.newThisMonth} description="Registrations since month start" icon={CalendarDays} tone="bg-amber-50 text-amber-700" /></section>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-5 sm:p-6"><div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end"><div><h2 className="text-lg font-bold text-slate-900">Student directory</h2><p className="mt-1 text-sm text-slate-500">Search and segment student records. Select rows to export a subset.</p></div><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_170px_160px_145px_180px]"><label className="relative sm:col-span-2 xl:col-span-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Name, email, ID, department…" className={`${fieldClass} pl-9`} /></label><select aria-label="Department filter" value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1) }} className={fieldClass}><option value="">All departments</option>{(stats.departmentList || []).map((value) => <option key={value}>{value}</option>)}</select><select aria-label="Course filter" value={course} onChange={(event) => { setCourse(event.target.value); setPage(1) }} className={fieldClass}><option value="">All courses</option>{(stats.courseList || []).map((value) => <option key={value}>{value}</option>)}</select><select aria-label="Academic year filter" value={year} onChange={(event) => { setYear(event.target.value); setPage(1) }} className={fieldClass}><option value="">All years</option>{(stats.yearList || []).map((value) => <option key={value}>{value}</option>)}</select><select aria-label="Sort students" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }} className={fieldClass}><option value="recent">Recently registered</option><option value="oldest">Oldest registered</option><option value="nameAsc">Name A–Z</option><option value="nameDesc">Name Z–A</option><option value="department">Department</option></select></div></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-3 text-xs text-slate-500"><span>{totalStudents.toLocaleString()} matching student{totalStudents === 1 ? '' : 's'}</span>{filtersActive && <button onClick={clearFilters} className="font-semibold text-indigo-700 hover:underline">Clear filters</button>}</div>{stats.byYear?.length > 0 && <div className="flex flex-wrap gap-2">{stats.byYear.slice(0, 4).map((item) => <button key={item._id} onClick={() => { setYear(year === item._id ? '' : item._id); setPage(1) }} className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${year === item._id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'}`}>{item._id} · {item.count}</button>)}</div>}</div></div>

      {error && <div role="alert" className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={18} className="mt-0.5 shrink-0" /><div className="flex-1"><p className="font-semibold">Could not load student records</p><p className="mt-1">{error}</p></div><button onClick={refresh} className="font-semibold underline">Retry</button></div>}

      <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[900px] text-left"><thead className="sticky top-0 bg-slate-50"><tr className="border-y border-slate-100 text-[10px] uppercase tracking-wider text-slate-500"><th className="w-12 px-5 py-3"><input type="checkbox" aria-label="Select students on this page" checked={allOnPageSelected} onChange={togglePage} /></th><th className="px-4 py-3 font-semibold">Student</th><th className="px-4 py-3 font-semibold">Department</th><th className="px-4 py-3 font-semibold">Course</th><th className="px-4 py-3 font-semibold">Academic year</th><th className="px-4 py-3 font-semibold">Registered</th><th className="px-5 py-3 text-right font-semibold">Profile</th></tr></thead><tbody className="divide-y divide-slate-100">{loading ? Array.from({ length: 6 }, (_, index) => <tr key={index}><td colSpan="7" className="px-5 py-4"><div className="h-10 animate-pulse rounded-lg bg-slate-100" /></td></tr>) : students.map((student) => <tr key={student._id} className="transition hover:bg-indigo-50/30"><td className="px-5 py-4"><input type="checkbox" aria-label={`Select ${student.name}`} checked={selectedIds.includes(student.clerkId)} onChange={() => toggleOne(student.clerkId)} /></td><td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar student={student} /><div className="min-w-0"><p className="max-w-56 truncate text-sm font-semibold text-slate-900">{student.name || 'Unnamed student'}</p><p className="max-w-56 truncate text-xs text-slate-500">{student.email || 'No email provided'}</p></div></div></td><td className="px-4 py-3 text-sm text-slate-600">{student.department || '—'}</td><td className="px-4 py-3 text-sm text-slate-600">{student.course || '—'}</td><td className="px-4 py-3 text-sm text-slate-600">{student.year || '—'}</td><td className="px-4 py-3 text-xs text-slate-500">{student.createdAt ? new Date(student.createdAt).toLocaleDateString() : '—'}</td><td className="px-5 py-3 text-right"><button onClick={() => openProfile(student)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700"><Eye size={14} />View</button></td></tr>)}{!loading && !error && students.length === 0 && <tr><td colSpan="7" className="px-5 py-16 text-center"><Users size={30} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">No students found</p><p className="mt-1 text-sm text-slate-500">Try another search or clear the filters.</p></td></tr>}</tbody></table></div>

      <div className="space-y-3 p-4 md:hidden">{loading ? Array.from({ length: 4 }, (_, index) => <div key={index} className="h-36 animate-pulse rounded-2xl bg-slate-100" />) : students.map((student) => <article key={student._id} className="rounded-2xl border border-slate-100 p-4"><div className="flex items-start gap-3"><input type="checkbox" aria-label={`Select ${student.name}`} checked={selectedIds.includes(student.clerkId)} onChange={() => toggleOne(student.clerkId)} className="mt-3" /><Avatar student={student} size="h-11 w-11" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-900">{student.name || 'Unnamed student'}</p><p className="truncate text-xs text-slate-500">{student.email || 'No email provided'}</p><p className="mt-2 text-xs text-slate-600">{[student.department, student.course, student.year].filter(Boolean).join(' · ') || 'Academic details not provided'}</p></div></div><div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-[10px] text-slate-400">Joined {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : '—'}</span><button onClick={() => openProfile(student)} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700"><Eye size={14} />View profile</button></div></article>)}{!loading && !students.length && <div className="py-12 text-center text-sm text-slate-500">No students match these filters.</div>}</div>

      <footer className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Showing <b className="text-slate-700">{startRecord}–{endRecord}</b> of <b className="text-slate-700">{totalStudents}</b> students</p><div className="flex items-center gap-2"><button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40"><ChevronLeft size={14} />Previous</button><span className="px-2 text-xs text-slate-500">Page {page} of {totalPages}</span><button onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Next<ChevronRight size={14} /></button></div></footer>
    </section>
    <p className="text-[11px] leading-5 text-slate-400">Student accounts are created through the existing sign-up and identity flow. This admin page can edit profile details, but does not change authentication, account status, or credentials.</p>
    {selected && <StudentModal key={selected.clerkId} student={selected} onClose={() => setSelected(null)} onSaved={handleSaved} />}
  </div>
}
