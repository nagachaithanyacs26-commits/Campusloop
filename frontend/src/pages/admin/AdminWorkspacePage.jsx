import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertCircle, ArrowRight, BookOpen, CalendarDays, Check, CheckCheck, ChevronLeft, ChevronRight, ClipboardCheck, Clock, Download, Eye, FileText, LoaderCircle, MapPin, MessageCircle, Plus, RefreshCw, Search, Send, ShieldCheck, Trash2, Users, X } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  createAdminAnnouncement,
  createAdminEvent,
  deleteAdminAnnouncement,
  deleteAdminEvent,
  deleteAdminLostFound,
  deleteAdminPost,
  deleteAdminStudyGroup,
  getAdminAnnouncements,
  getAdminAnalytics,
  getAdminApprovals,
  getAdminAuditLogs,
  getAdminConversation,
  getAdminEvents,
  getAdminLostFound,
  getAdminMessages,
  getAdminPosts,
  getAdminReports,
  getAdminSession,
  getAdminStudents,
  getAdminStudyGroups,
  reviewAdminBooking,
  reviewAdminEvent,
  reviewAdminPermission,
  reviewAdminResourceRequest,
  sendAdminMessage,
  updateAdminLostFound,
  updateAdminReport,
} from '../../services/adminApi'
import AdminLiveBadge from '../../components/admin/AdminLiveBadge'
import useAdminPolling from '../../hooks/useAdminPolling'
import CustomOptionSelect from '../../components/CustomOptionSelect'
import { resolveCustomOption } from '../../utils/customOptions'

const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50'
const primaryButton = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#214d86] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#173b6b] disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50'
const EMPTY_EVENTS = []
const EMPTY_APPROVALS = { events: [], bookings: [], resourceRequests: [], permissions: [] }
const TODAY = new Date()
const TODAY_KEY = `${TODAY.getFullYear()}-${String(TODAY.getMonth() + 1).padStart(2, '0')}-${String(TODAY.getDate()).padStart(2, '0')}`

function useAdminQuery(loader, interval = 25000) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState(null)
  const refresh = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const result = await loader()
      setData(result)
      setError('')
      setUpdatedAt(new Date())
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Campus data could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [loader])
  useEffect(() => { refresh() }, [refresh])
  useAdminPolling(() => refresh(true), interval)
  return { data, loading, error, updatedAt, refresh }
}

function PageHeader({ eyebrow = 'CAMPUS OPERATIONS', title, description, updatedAt, onRefresh, refreshing }) {
  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#315d92]">{eyebrow}</p><h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1><p className="mt-2 text-sm text-slate-500">{description}</p></div>
      <div className="flex items-center gap-2"><AdminLiveBadge updatedAt={updatedAt} /><button type="button" onClick={() => onRefresh?.()} className={secondaryButton}><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />Refresh</button></div>
    </header>
  )
}

function ErrorBanner({ children }) { return children ? <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><AlertCircle className="mt-0.5 shrink-0" size={16} /><span>{children}</span></div> : null }
function Status({ value }) {
  const tone = { Approved: 'bg-emerald-50 text-emerald-700', Available: 'bg-emerald-50 text-emerald-700', Resolved: 'bg-emerald-50 text-emerald-700', Pending: 'bg-amber-50 text-amber-700', Rejected: 'bg-rose-50 text-rose-700', Open: 'bg-blue-50 text-blue-700', Cancelled: 'bg-slate-100 text-slate-600', 'In review': 'bg-violet-50 text-violet-700' }[value] || 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${tone}`}>{value || 'â€”'}</span>
}
function EmptyState({ icon: Icon = FileText, title = 'Nothing to review', detail = 'New items will appear here when students submit them.' }) { return <div className={`${panel} grid min-h-48 place-items-center p-8 text-center`}><div><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-50 text-slate-400"><Icon size={22} /></span><h3 className="mt-3 text-sm font-bold text-slate-800">{title}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{detail}</p></div></div> }
function LoadingPanel() { return <div className={`${panel} grid min-h-48 place-items-center text-sm text-slate-500`}><span className="inline-flex items-center gap-2"><LoaderCircle className="animate-spin" size={17} />Loading campus recordsâ€¦</span></div> }
function ActionButton({ children, onClick, tone = 'primary', disabled }) { return <button type="button" disabled={disabled} onClick={onClick} className={tone === 'primary' ? primaryButton : `${secondaryButton} ${tone === 'danger' ? 'hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700' : ''}`}>{children}</button> }
function EventManagement() {
  const loader = useCallback(() => getAdminEvents({ status: 'All' }), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader)
  const [form, setForm] = useState({ title: '', organizer: '', category: 'Campus', date: '', time: '', location: '', description: '', capacity: 100 })
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [dateFilter, setDateFilter] = useState('All dates')
  const [month, setMonth] = useState(() => new Date(TODAY.getFullYear(), TODAY.getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedEvent, setSelectedEvent] = useState(null)
  const events = data?.events || EMPTY_EVENTS
  const todayKey = TODAY_KEY
  const categories = [...new Set(events.map((item) => item.category).filter(Boolean))].sort()
  const filteredEvents = useMemo(() => events.filter((item) => {
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || `${item.title} ${item.organizer} ${item.location} ${item.description}`.toLowerCase().includes(query)
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter
    const matchesDate = dateFilter === 'All dates' || (dateFilter === 'Upcoming' ? item.date >= todayKey : item.date < todayKey)
    return matchesSearch && matchesStatus && matchesCategory && matchesDate
  }).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)), [events, search, statusFilter, categoryFilter, dateFilter, todayKey])
  const upcoming = events.filter((item) => item.date >= todayKey && item.status === 'Approved').length
  const completed = events.filter((item) => item.date < todayKey).length
  const registrations = events.reduce((sum, item) => sum + (item.attendees?.length || 0), 0)
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const calendarCells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  const dayKey = (day) => day ? `${monthKey}-${String(day).padStart(2, '0')}` : ''
  const eventsOnSelectedDate = events.filter((item) => item.date === selectedDate)
  const resetForm = () => setForm({ title: '', organizer: '', category: 'Campus', date: '', time: '', location: '', description: '', capacity: 100 })
  const submit = async (event) => {
    event.preventDefault()
    if (!form.title.trim() || !form.organizer.trim() || !form.location.trim() || !form.description.trim() || Number(form.capacity) < 1) { toast.error('Complete the required event details and enter a valid capacity.'); return }
    setSaving(true)
    try { await createAdminEvent({ ...form, title: form.title.trim(), organizer: form.organizer.trim(), location: form.location.trim(), description: form.description.trim(), capacity: Number(form.capacity) }); resetForm(); toast.success('Official event published to students.'); await refresh(true) }
    catch (requestError) { toast.error(requestError.response?.data?.message || 'Event could not be published.') }
    finally { setSaving(false) }
  }
  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.title}”? This permanently removes the event.`)) return
    try { await deleteAdminEvent(item._id); toast.success('Event removed.'); setSelectedEvent(null); await refresh(true) }
    catch (requestError) { toast.error(requestError.response?.data?.message || 'Event could not be removed.') }
  }
  const statCards = [
    ['Total events', events.length, CalendarDays, 'bg-blue-50 text-blue-700'],
    ['Upcoming events', upcoming, Clock, 'bg-violet-50 text-violet-700'],
    ['Completed events', completed, CheckCheck, 'bg-emerald-50 text-emerald-700'],
    ['Total registrations', registrations, Users, 'bg-amber-50 text-amber-700'],
  ]

  return <div className="space-y-6">
    <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#122443] via-[#244f91] to-[#5546a7] p-6 text-white shadow-lg sm:p-8"><div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" /><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-blue-100"><CalendarDays size={13} />Campus events</p><h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Event Management</h1><p className="mt-2 max-w-xl text-sm leading-6 text-blue-50/90">Publish official campus events, track registrations, and keep the campus calendar up to date.</p></div><div className="flex items-center gap-2"><AdminLiveBadge updatedAt={updatedAt} /><button onClick={() => refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-800 transition hover:bg-blue-50 disabled:opacity-60"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh events</button></div></div></section>
    <ErrorBanner>{error}</ErrorBanner>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{statCards.map(([label, value, Icon, tone]) => <article key={label} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-extrabold text-slate-900">{loading && !data ? '—' : Number(value).toLocaleString()}</p></div><span className={`rounded-xl p-3 transition group-hover:scale-105 ${tone}`}><Icon size={20} /></span></div><p className="mt-2 text-xs text-slate-400">Based on current event records</p></article>)}</section>

    <form onSubmit={submit} className={`${panel} overflow-hidden`}><div className="border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 to-violet-50/60 px-5 py-4 sm:px-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-indigo-700 shadow-sm"><Plus size={19} /></span><div><h2 className="text-base font-bold text-slate-900">Publish an official event</h2><p className="mt-0.5 text-xs text-slate-500">Official events are published immediately to the student events page.</p></div></div></div><div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3 sm:p-6"><label className="text-xs font-semibold text-slate-600">Event title <span className="text-rose-500">*</span><input className={`${field} mt-1.5`} placeholder="e.g. Campus Innovation Showcase" maxLength={150} required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Organizer <span className="text-rose-500">*</span><input className={`${field} mt-1.5`} placeholder="Club or department name" maxLength={120} required value={form.organizer} onChange={(event) => setForm({ ...form, organizer: event.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Category<input className={`${field} mt-1.5`} placeholder="Campus, Academic, Culture…" maxLength={80} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Event date <span className="text-rose-500">*</span><input className={`${field} mt-1.5`} type="date" required value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Event time <span className="text-rose-500">*</span><input className={`${field} mt-1.5`} type="time" required value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} /></label><label className="text-xs font-semibold text-slate-600">Maximum participants <span className="text-rose-500">*</span><input className={`${field} mt-1.5`} type="number" min="1" max="100000" required value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} /></label><label className="text-xs font-semibold text-slate-600 sm:col-span-2 xl:col-span-1">Campus location <span className="text-rose-500">*</span><input className={`${field} mt-1.5`} placeholder="Building, room, or outdoor venue" maxLength={240} required value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></label><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Event description <span className="text-rose-500">*</span><textarea className={`${field} mt-1.5`} placeholder="Share event details with students…" maxLength={3000} required rows="4" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{form.description.length}/3000</span></label><div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 xl:col-span-3"><p className="text-xs text-slate-400">Fields marked * are required. Event images are not supported by the current event API.</p><button disabled={saving} className={primaryButton}>{saving ? <LoaderCircle size={15} className="animate-spin" /> : <Plus size={15} />}{saving ? 'Publishing…' : 'Publish event'}</button></div></div></form>

    <section className={`${panel} overflow-hidden`}><header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="text-base font-bold text-slate-900">Campus calendar</h2><p className="mt-1 text-xs text-slate-500">Select a highlighted date to see its events.</p></div><div className="flex items-center gap-3"><button aria-label="Previous month" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} className={secondaryButton}><ChevronLeft size={15} /></button><h3 className="min-w-36 text-center text-sm font-bold text-slate-800">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3><button aria-label="Next month" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} className={secondaryButton}><ChevronRight size={15} /></button></div></header><div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[1.4fr_1fr]"><div><div className="mb-2 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day} className="py-2">{day}</span>)}</div><div className="grid grid-cols-7 gap-1.5">{calendarCells.map((day, index) => { const key = dayKey(day); const dayEvents = events.filter((item) => item.date === key); const isToday = key === todayKey; const isSelected = key === selectedDate; return <button key={key || `blank-${index}`} type="button" disabled={!day} onClick={() => setSelectedDate(key)} className={`relative min-h-12 rounded-xl p-1 text-sm transition sm:min-h-14 ${!day ? 'cursor-default' : isSelected ? 'bg-indigo-600 font-bold text-white shadow-md' : isToday ? 'bg-indigo-50 font-bold text-indigo-700 ring-1 ring-indigo-200' : 'text-slate-700 hover:bg-indigo-50'}`}><span>{day || ''}</span>{dayEvents.length > 0 && <span className={`mx-auto mt-1 block h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : dayEvents.some((item) => item.date >= todayKey) ? 'bg-violet-500' : 'bg-slate-400'}`} />}</button> })}</div><div className="mt-4 flex flex-wrap gap-4 text-[10px] text-slate-500"><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-violet-500" />Upcoming event</span><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-slate-400" />Past event</span></div></div><aside className="rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">Selected date</p><h3 className="mt-1 text-sm font-bold text-slate-900">{selectedDate ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : 'Choose a date'}</h3><div className="mt-3 space-y-2">{eventsOnSelectedDate.map((item) => <button key={item._id} type="button" onClick={() => setSelectedEvent(item)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-indigo-200 hover:shadow-sm"><span className="block truncate text-xs font-bold text-slate-800">{item.title}</span><span className="mt-1 block text-[10px] text-slate-500">{item.time} · {item.location}</span></button>)}{selectedDate && !eventsOnSelectedDate.length && <p className="py-5 text-center text-xs text-slate-400">No events scheduled for this date.</p>}</div></aside></div></section>

    <section className={`${panel} overflow-hidden`}><header className="border-b border-slate-100 p-5 sm:p-6"><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><h2 className="text-base font-bold text-slate-900">Event directory</h2><p className="mt-1 text-xs text-slate-500">{filteredEvents.length} of {events.length} event records</p></div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><label className="relative sm:col-span-2 lg:col-span-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or organizer" className={`${field} pl-9`} /></label><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={field}><option>All</option><option>Approved</option><option>Pending</option><option>Rejected</option></select><select aria-label="Filter by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className={field}><option>All</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><select aria-label="Filter by date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} className={field}><option>All dates</option><option>Upcoming</option><option>Completed</option></select></div></div></header>{loading && !data ? <div className="grid gap-4 p-5 sm:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-slate-100" />)}</div> : error ? <div className="p-6 text-center"><p className="text-sm text-slate-500">Events could not be loaded.</p><button onClick={() => refresh()} className="mt-2 text-xs font-semibold text-indigo-700 underline">Retry</button></div> : filteredEvents.length ? <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">{filteredEvents.map((item) => { const remaining = Math.max(0, Number(item.capacity || 0) - (item.attendees?.length || 0)); return <article key={item._id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div className="relative grid aspect-[16/7] place-items-center overflow-hidden bg-gradient-to-br from-indigo-100 via-blue-50 to-violet-100 text-indigo-500"><div className="absolute -right-4 -top-8 h-32 w-32 rounded-full bg-white/50 blur-2xl" /><CalendarDays size={34} className="relative" /><span className="absolute right-3 top-3"><Status value={item.status} /></span><span className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1.5 text-[10px] font-bold text-indigo-800 shadow-sm">{item.category || 'Campus event'}</span></div><div className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="line-clamp-2 font-bold text-slate-900">{item.title}</h3><span className="shrink-0 rounded-lg bg-slate-50 p-2 text-slate-500"><Users size={15} /></span></div><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{item.description}</p><div className="mt-3 space-y-1.5 text-xs text-slate-500"><p className="flex items-center gap-2"><CalendarDays size={13} />{item.date} · {item.time}</p><p className="flex items-center gap-2"><MapPin size={13} />{item.location}</p><p className="flex items-center gap-2"><Users size={13} />{item.attendees?.length || 0} registered · {remaining} seats left</p></div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><span className="truncate text-[10px] text-slate-400">{item.organizer || 'Campus organizer'}</span><div className="flex gap-1"><button type="button" title="View event details" onClick={() => setSelectedEvent(item)} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"><Eye size={15} /></button><button type="button" title="Delete event" onClick={() => remove(item)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={15} /></button></div></div></div></article>})}</div> : <div className="p-8"><EmptyState icon={CalendarDays} title={events.length ? 'No events match these filters' : 'No campus events yet'} detail={events.length ? 'Try a different search or clear your filters.' : 'Publish the first official campus event using the form above.'} /></div>}</section>

    {selectedEvent && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedEvent(null) }}><section role="dialog" aria-modal="true" aria-labelledby="event-details-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl"><header className="flex items-start justify-between border-b border-slate-100 p-5"><div><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">Event details</p><h2 id="event-details-title" className="mt-1 text-xl font-bold text-slate-900">{selectedEvent.title}</h2></div><button onClick={() => setSelectedEvent(null)} aria-label="Close event details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></header><div className="space-y-4 p-5"><div className="flex flex-wrap items-center gap-2"><Status value={selectedEvent.status} /><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">{selectedEvent.category || 'Campus event'}</span></div><p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">{selectedEvent.description}</p><div className="grid gap-3 sm:grid-cols-2">{[['Organizer', selectedEvent.organizer], ['Date', selectedEvent.date], ['Time', selectedEvent.time], ['Location', selectedEvent.location], ['Registrations', `${selectedEvent.attendees?.length || 0} / ${selectedEvent.capacity || '—'}`]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value || 'Not provided'}</p></div>)}</div><p className="text-xs text-slate-400">Event images and editing are not supported by the current event API.</p><div className="flex justify-end border-t border-slate-100 pt-4"><ActionButton tone="danger" onClick={() => remove(selectedEvent)}><Trash2 size={14} />Delete event</ActionButton></div></div></section></div>}
  </div>
}

function ApprovalCard({ card, onView, onApprove, onReject, busy }) {
  return <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div className="h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600" /><div className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><card.Icon size={18} /></span><div className="min-w-0"><span className="text-[10px] font-extrabold uppercase tracking-[.15em] text-indigo-600">{card.label}</span><h3 className="mt-1 line-clamp-2 text-base font-bold text-slate-900">{card.title}</h3></div></div><Status value={card.item.status || 'Pending'} /></div><p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{card.description || 'No additional details provided.'}</p><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">{card.facts.map(([label, value]) => <span key={label} className="inline-flex items-center gap-1"><b className="font-semibold text-slate-700">{label}:</b> {value || 'Not provided'}</span>)}</div><p className="mt-3 text-[10px] text-slate-400">Submitted {card.submittedAt ? new Date(card.submittedAt).toLocaleString() : 'Date unavailable'}</p><div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={onView} className={secondaryButton}><Eye size={14} />View details</button><div className="flex gap-2"><ActionButton disabled={busy} onClick={onApprove}><Check size={14} />Approve</ActionButton><ActionButton disabled={busy} tone="danger" onClick={onReject}><X size={14} />Reject</ActionButton></div></div></div></article>
}

function EventApprovals() {
  const loader = useCallback(() => getAdminApprovals(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 15000)
  const [busyId, setBusyId] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [decision, setDecision] = useState(null)
  const [reason, setReason] = useState('')
  const queues = data?.approvals || EMPTY_APPROVALS
  const cards = useMemo(() => [
    ...queues.events.map((item) => ({ key: `event-${item._id}`, item, kind: 'events', label: 'Event proposal', title: item.title, description: item.description, Icon: CalendarDays, submittedAt: item.createdAt, canAddNote: true, facts: [['Organizer', item.organizer], ['Schedule', [item.date, item.time].filter(Boolean).join(' · ')], ['Venue', item.location], ['Capacity', item.capacity], ['Participants', item.attendees?.length || 0]], act: (id, status, note) => reviewAdminEvent(id, status, note) })),
    ...queues.bookings.map((item) => ({ key: `booking-${item._id}`, item, kind: 'bookings', label: 'Facility booking', title: item.facility, description: item.purpose, Icon: ClipboardCheck, submittedAt: item.createdAt, canAddNote: true, facts: [['Student', item.requester?.name], ['Department', item.requester?.department], ['Date', item.date], ['Time', item.time]], act: (id, status, note) => reviewAdminBooking(id, status, note) })),
    ...queues.resourceRequests.map((item) => ({ key: `resource-${item._id}`, item, kind: 'resources', label: 'Resource request', title: item.resourceId?.title || 'Shared resource', description: item.message, Icon: BookOpen, submittedAt: item.createdAt, canAddNote: false, facts: [['Student', item.requesterName], ['Category', item.resourceId?.category], ['Request type', item.requestType], ['Duration', item.durationDays ? `${item.durationDays} days` : 'Not specified']], act: (id, status) => reviewAdminResourceRequest(id, status) })),
    ...queues.permissions.map((item) => ({ key: `permission-${item._id}`, item, kind: 'permissions', label: 'Other permission', title: item.permissionType, description: item.reason, Icon: ShieldCheck, submittedAt: item.createdAt, canAddNote: true, facts: [['Student', item.requester?.name || item.requesterName], ['Department', item.requester?.department], ['Requested date', item.requestedDate]], act: (id, status, note) => reviewAdminPermission(id, status, note) })),
  ], [queues])
  const tabItems = [
    { id: 'all', label: 'All requests', count: cards.length, icon: CheckCheck },
    { id: 'events', label: 'Event proposals', count: queues.events.length, icon: CalendarDays },
    { id: 'bookings', label: 'Facility bookings', count: queues.bookings.length, icon: ClipboardCheck },
    { id: 'resources', label: 'Resource requests', count: queues.resourceRequests.length, icon: BookOpen },
    { id: 'permissions', label: 'Other permissions', count: queues.permissions.length, icon: ShieldCheck },
  ]
  const filteredCards = useMemo(() => cards.filter((card) => {
    if (activeTab !== 'all' && card.kind !== activeTab) return false
    const haystack = [card.title, card.label, card.description, ...card.facts.flatMap((fact) => fact)].join(' ').toLowerCase()
    if (search.trim() && !haystack.includes(search.trim().toLowerCase())) return false
    const submitted = card.submittedAt ? new Date(card.submittedAt).toISOString().slice(0, 10) : ''
    if (fromDate && (!submitted || submitted < fromDate)) return false
    if (toDate && (!submitted || submitted > toDate)) return false
    return true
  }).sort((a, b) => new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0)), [cards, activeTab, search, fromDate, toDate])
  const pageCount = Math.max(1, Math.ceil(filteredCards.length / 8))
  const currentPage = Math.min(page, pageCount)
  const visibleCards = filteredCards.slice((currentPage - 1) * 8, currentPage * 8)
  const clearFilters = () => { setSearch(''); setFromDate(''); setToDate(''); setActiveTab('all'); setPage(1) }
  const startDecision = (card, status) => { setSelectedRequest(card); setReason(''); setDecision(status) }
  const decide = async () => {
    if (!decision || !selectedRequest) return
    const { item, act, label, canAddNote } = selectedRequest
    setBusyId(item._id)
    try {
      await act(item._id, decision, canAddNote ? reason.trim() : '')
      toast.success(`${label} ${decision.toLowerCase()}.`)
      setDecision(null); setSelectedRequest(null); setReason('')
      await refresh(true)
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Request could not be updated.') }
    finally { setBusyId('') }
  }

  return <div className="space-y-6">
    <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#122443] via-[#244f91] to-[#5546a7] p-6 text-white shadow-lg sm:p-8"><div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" /><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-blue-100"><ClipboardCheck size={13} />Campus operations</p><h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Event Approvals</h1><p className="mt-2 max-w-xl text-sm leading-6 text-blue-50/90">Review campus proposals and requests, then record a clear decision for each submission.</p></div><div className="flex items-center gap-2"><AdminLiveBadge updatedAt={updatedAt} /><button type="button" onClick={() => refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-800 transition hover:bg-blue-50 disabled:opacity-60"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh queue</button></div></div></section>
    <ErrorBanner>{error}</ErrorBanner>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{tabItems.slice(1).map(({ id, label, count, icon: Icon }, index) => { const tones = ['bg-indigo-50 text-indigo-700', 'bg-blue-50 text-blue-700', 'bg-violet-50 text-violet-700', 'bg-amber-50 text-amber-700']; return <button key={id} type="button" onClick={() => setActiveTab(id)} className={`group rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${activeTab === id ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-indigo-200'}`}><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-extrabold text-slate-900">{loading && !data ? '—' : count}</p><p className="mt-1 text-xs text-slate-400">Pending review</p></div><span className={`rounded-xl p-3 transition group-hover:scale-105 ${tones[index]}`}><Icon size={20} /></span></div></button> })}</section>
    <section className={`${panel} overflow-hidden`}><div className="border-b border-slate-100 p-4 sm:p-5"><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center"><div><h2 className="text-base font-bold text-slate-900">Approval queue</h2><p className="mt-1 text-xs text-slate-500">{filteredCards.length} matching pending request(s)</p></div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_150px_150px]"><label className="relative sm:col-span-2 lg:col-span-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input aria-label="Search approvals" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search student or request" className={`${field} pl-9`} /></label><label className="text-[10px] font-semibold text-slate-400">From<input aria-label="Submitted from" type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1) }} className={`${field} mt-1`} /></label><label className="text-[10px] font-semibold text-slate-400">To<input aria-label="Submitted to" type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1) }} className={`${field} mt-1`} /></label></div></div><div className="mt-4 flex gap-1 overflow-x-auto border-b border-slate-100">{tabItems.map(({ id, label, count, icon: Icon }) => <button key={id} type="button" onClick={() => { setActiveTab(id); setPage(1) }} className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${activeTab === id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}><Icon size={14} />{label}<span className={`rounded-full px-1.5 py-0.5 text-[10px] ${activeTab === id ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{loading && !data ? '—' : count}</span></button>)}</div><div className="mt-3 flex justify-end"><button onClick={clearFilters} disabled={!search && !fromDate && !toDate && activeTab === 'all'} className="text-xs font-semibold text-indigo-700 hover:underline disabled:text-slate-300">Clear filters</button></div></div>
      {loading && !data ? <div className="grid gap-4 p-5 xl:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-slate-100" />)}</div> : filteredCards.length ? <><div className="grid gap-4 p-4 sm:p-5 xl:grid-cols-2">{visibleCards.map((card) => <ApprovalCard key={card.key} card={card} busy={busyId === card.item._id} onView={() => { setSelectedRequest(card); setDecision(null) }} onApprove={() => startDecision(card, 'Approved')} onReject={() => startDecision(card, 'Rejected')} />)}</div>{pageCount > 1 && <footer className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4"><p className="text-xs text-slate-500">Page {currentPage} of {pageCount} · {filteredCards.length} requests</p><div className="flex gap-2"><button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className={secondaryButton}><ChevronLeft size={14} />Previous</button><button disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} className={secondaryButton}>Next<ChevronRight size={14} /></button></div></footer>}</> : <div className="p-5 sm:p-7"><div className="rounded-2xl border border-dashed border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/60 px-5 py-12 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-emerald-600 shadow-sm"><CheckCheck size={27} /></span><h3 className="mt-4 text-lg font-bold text-slate-900">All caught up!</h3><p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">There are currently no pending campus requests requiring your attention.</p><button onClick={() => refresh()} className={`${secondaryButton} mt-4`}><RefreshCw size={14} />Refresh queue</button></div></div>}
    </section>

    {selectedRequest && !decision && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedRequest(null) }}><section role="dialog" aria-modal="true" aria-labelledby="approval-detail-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl"><header className="flex items-start justify-between border-b border-slate-100 p-5"><div><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">{selectedRequest.label}</p><h2 id="approval-detail-title" className="mt-1 text-xl font-bold text-slate-900">{selectedRequest.title}</h2></div><button onClick={() => setSelectedRequest(null)} aria-label="Close request details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></header><div className="space-y-4 p-5"><div className="flex items-center gap-2"><Status value={selectedRequest.item.status || 'Pending'} /><span className="text-xs text-slate-400">Submitted {selectedRequest.submittedAt ? new Date(selectedRequest.submittedAt).toLocaleString() : 'Date unavailable'}</span></div><p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">{selectedRequest.description || 'No additional details provided.'}</p><div className="grid gap-3 sm:grid-cols-2">{selectedRequest.facts.map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-800">{value ?? 'Not provided'}</p></div>)}</div><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><ActionButton tone="danger" onClick={() => startDecision(selectedRequest, 'Rejected')}><X size={14} />Reject</ActionButton><ActionButton onClick={() => startDecision(selectedRequest, 'Approved')}><Check size={14} />Approve</ActionButton></div></div></section></div>}
    {selectedRequest && decision && <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) setDecision(null) }}><section role="alertdialog" aria-modal="true" aria-labelledby="approval-confirm-title" className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6"><div className={`grid h-12 w-12 place-items-center rounded-2xl ${decision === 'Approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{decision === 'Approved' ? <Check size={22} /> : <X size={22} />}</div><h2 id="approval-confirm-title" className="mt-4 text-lg font-bold text-slate-900">{decision} this {selectedRequest.label.toLowerCase()}?</h2><p className="mt-1 text-sm leading-6 text-slate-500"><b className="text-slate-700">{selectedRequest.title}</b> will be {decision.toLowerCase()}. The decision is saved only after the server confirms it.</p>{selectedRequest.canAddNote && <label className="mt-4 block text-xs font-semibold text-slate-600">{decision === 'Rejected' ? 'Rejection reason (optional)' : 'Review note (optional)'}<textarea maxLength={500} rows="3" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Add a note for the requester…" className={`${field} mt-1.5 resize-y`} /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{reason.length}/500</span></label>}{!selectedRequest.canAddNote && decision === 'Rejected' && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">The current resource-request API does not accept a rejection reason.</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" disabled={Boolean(busyId)} onClick={() => setDecision(null)} className={secondaryButton}>Cancel</button><button type="button" disabled={Boolean(busyId)} onClick={decide} className={`${decision === 'Approved' ? primaryButton : secondaryButton + ' border-rose-200 text-rose-700 hover:bg-rose-50'} min-w-28`}>{busyId ? <LoaderCircle size={14} className="animate-spin" /> : null}{busyId ? 'Saving…' : `Confirm ${decision.toLowerCase()}`}</button></div></section></div>}
  </div>
}

function PermissionRequests() {
  const loader = useCallback(() => getAdminApprovals(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 20000)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [submittedFrom, setSubmittedFrom] = useState('')
  const [submittedTo, setSubmittedTo] = useState('')
  const [requestedFrom, setRequestedFrom] = useState('')
  const [requestedTo, setRequestedTo] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [decision, setDecision] = useState('')
  const [reviewNote, setReviewNote] = useState('')
  const [busyId, setBusyId] = useState('')
  const queues = data?.approvals || EMPTY_APPROVALS

  const requests = useMemo(() => [
    ...queues.bookings.map((item) => ({
      key: `booking-${item._id}`, id: item._id, kind: 'Facility booking', category: 'Facility booking', type: 'booking', status: item.status || 'Pending',
      title: item.facility, requester: item.requester?.name || 'Student', email: item.requester?.email || '', clerkId: item.requester?.clerkId || item.userId,
      department: item.requester?.department || '', reason: item.purpose || '', submittedAt: item.createdAt, requestedDate: item.date || '', requestedTime: item.time || '',
      facts: [['Facility', item.facility], ['Date', item.date], ['Time', item.time], ['Purpose', item.purpose]], canAddNote: true,
      act: (status, note) => reviewAdminBooking(item._id, status, note),
    })),
    ...queues.resourceRequests.map((item) => ({
      key: `resource-${item._id}`, id: item._id, kind: 'Resource access', category: item.resourceId?.category || 'Resource request', type: 'resource', status: item.status || 'Pending',
      title: item.resourceId?.title || 'Resource request', requester: item.requesterName || 'Student', email: '', clerkId: item.requesterClerkId,
      department: '', reason: item.message || '', submittedAt: item.createdAt, requestedDate: '', requestedTime: '',
      facts: [['Resource', item.resourceId?.title], ['Category', item.resourceId?.category], ['Request type', item.requestType], ['Duration', item.durationDays ? `${item.durationDays} days` : 'Not specified'], ['Expected return', item.expectedReturnAt ? new Date(item.expectedReturnAt).toLocaleDateString() : 'Not provided']], canAddNote: false,
      act: (status) => reviewAdminResourceRequest(item._id, status),
    })),
    ...queues.permissions.map((item) => ({
      key: `permission-${item._id}`, id: item._id, kind: 'Campus permission', category: item.permissionType || 'Other permission', type: 'permission', status: item.status || 'Pending',
      title: item.permissionType || 'Campus permission', requester: item.requester?.name || item.requesterName || 'Student', email: item.requester?.email || '', clerkId: item.requester?.clerkId || item.requesterClerkId,
      department: item.requester?.department || '', reason: item.reason || '', submittedAt: item.createdAt, requestedDate: item.requestedDate || '', requestedTime: '',
      facts: [['Request type', item.permissionType], ['Student', item.requester?.name || item.requesterName], ['Department', item.requester?.department], ['Requested date', item.requestedDate]], canAddNote: true,
      act: (status, note) => reviewAdminPermission(item._id, status, note),
    })),
  ], [queues])

  const categories = useMemo(() => [...new Set(requests.map((request) => request.category).filter(Boolean))].sort(), [requests])
  const filteredRequests = useMemo(() => requests.filter((request) => {
    const query = search.trim().toLowerCase()
    const haystack = [request.title, request.requester, request.email, request.clerkId, request.id, request.department, request.category, request.reason].join(' ').toLowerCase()
    if (query && !haystack.includes(query)) return false
    if (category !== 'All categories' && request.category !== category) return false
    const submittedDate = request.submittedAt ? new Date(request.submittedAt) : null
    const submitted = submittedDate && !Number.isNaN(submittedDate.getTime()) ? submittedDate.toISOString().slice(0, 10) : ''
    if (submittedFrom && (!submitted || submitted < submittedFrom)) return false
    if (submittedTo && (!submitted || submitted > submittedTo)) return false
    if (requestedFrom && (!request.requestedDate || request.requestedDate < requestedFrom)) return false
    if (requestedTo && (!request.requestedDate || request.requestedDate > requestedTo)) return false
    return true
    }).sort((a, b) => {
      const first = new Date(a.submittedAt || 0).getTime() || 0
      const second = new Date(b.submittedAt || 0).getTime() || 0
      return sort === 'newest' ? second - first : first - second
    }), [requests, search, category, submittedFrom, submittedTo, requestedFrom, requestedTo, sort])
  const pageSize = 8
  const pageCount = Math.max(1, Math.ceil(filteredRequests.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleRequests = filteredRequests.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const allVisibleSelected = visibleRequests.length > 0 && visibleRequests.every((request) => selectedIds.includes(request.key))
  const resetFilters = () => { setSearch(''); setCategory('All categories'); setSubmittedFrom(''); setSubmittedTo(''); setRequestedFrom(''); setRequestedTo(''); setSort('newest'); setPage(1); setSelectedIds([]) }
  const toggleRequest = (key) => setSelectedIds((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])
  const exportCsv = (selectedOnly = false) => {
    const rowsToExport = filteredRequests.filter((request) => !selectedOnly || selectedIds.includes(request.key))
    const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = [['Request ID', 'Category', 'Title', 'Student', 'Student ID', 'Email', 'Department', 'Reason', 'Submitted', 'Requested date', 'Requested time', 'Status'], ...rowsToExport.map((request) => [request.id, request.category, request.title, request.requester, request.clerkId, request.email, request.department, request.reason, request.submittedAt, request.requestedDate, request.requestedTime, request.status])].map((row) => row.map(quote).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = selectedOnly ? 'campusloop-selected-permission-requests.csv' : 'campusloop-filtered-permission-requests.csv'; link.click(); URL.revokeObjectURL(url)
    toast.success(`Exported ${rowsToExport.length} request(s).`)
  }
  const beginDecision = (request, status) => { setSelectedRequest(request); setDecision(status); setReviewNote('') }
  const decide = async () => {
    if (!selectedRequest || !decision) return
    setBusyId(selectedRequest.key)
    try {
      await selectedRequest.act(decision, selectedRequest.canAddNote ? reviewNote.trim() : '')
      toast.success(`Request ${decision.toLowerCase()}.`)
      setSelectedRequest(null); setDecision(''); setReviewNote(''); setSelectedIds((current) => current.filter((key) => key !== selectedRequest.key))
      await refresh(true)
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Request could not be updated.') }
    finally { setBusyId('') }
  }
  const pendingTotal = requests.filter((request) => request.status === 'Pending').length
  const metricCards = [
    ['Pending requests', pendingTotal, ClipboardCheck, 'bg-amber-50 text-amber-700', 'Returned by the current pending approvals API'],
    ['Facility bookings', queues.bookings.length, CalendarDays, 'bg-blue-50 text-blue-700', 'Pending bookings'],
    ['Resource requests', queues.resourceRequests.length, BookOpen, 'bg-violet-50 text-violet-700', 'Pending resource access'],
    ['Other permissions', queues.permissions.length, ShieldCheck, 'bg-indigo-50 text-indigo-700', 'Pending campus permissions'],
  ]

  return <div className="space-y-6">
    <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#122443] via-[#244f91] to-[#5546a7] p-6 text-white shadow-lg sm:p-8"><div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" /><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-blue-100"><ShieldCheck size={13} />Campus operations</p><h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Permission Requests</h1><p className="mt-2 max-w-xl text-sm leading-6 text-blue-50/90">Review facility bookings, resource access, and other student requests from one queue.</p></div><div className="flex items-center gap-2"><AdminLiveBadge updatedAt={updatedAt} /><button type="button" onClick={() => refresh()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-800 transition hover:bg-blue-50 disabled:opacity-60"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh records</button></div></div></section>
    <ErrorBanner>{error}</ErrorBanner>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metricCards.map(([label, value, Icon, tone, note]) => <article key={label} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-extrabold text-slate-900">{loading && !data ? '—' : Number(value).toLocaleString()}</p><p className="mt-1 text-[10px] leading-4 text-slate-400">{note}</p></div><span className={`rounded-xl p-3 transition group-hover:scale-105 ${tone}`}><Icon size={20} /></span></div></article>)}</section>

    <section className={`${panel} overflow-hidden`}><header className="border-b border-slate-100 p-4 sm:p-5"><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><h2 className="text-base font-bold text-slate-900">Request directory</h2><p className="mt-1 text-xs text-slate-500">{filteredRequests.length} matching pending request(s) · select requests to export.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => exportCsv(false)} disabled={!filteredRequests.length || loading} className={secondaryButton}><Download size={14} />Export filtered</button><button type="button" onClick={() => exportCsv(true)} disabled={!selectedIds.length || loading} className={secondaryButton}><Download size={14} />Export selected ({selectedIds.length})</button></div></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><label className="relative sm:col-span-2 lg:col-span-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input aria-label="Search permission requests" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Student, request, ID…" className={`${field} pl-9`} /></label><select aria-label="Filter request category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1) }} className={field}><option>All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Sort permission requests" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }} className={field}><option value="newest">Newest submitted</option><option value="oldest">Oldest submitted</option></select><button type="button" onClick={resetFilters} disabled={!search && category === 'All categories' && !submittedFrom && !submittedTo && !requestedFrom && !requestedTo && sort === 'newest' && selectedIds.length === 0} className={`${secondaryButton} justify-center`}>Clear filters</button></div>
      <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-indigo-700">Date filters</summary><div className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4"><label className="text-[10px] font-semibold text-slate-500">Submitted from<input type="date" value={submittedFrom} onChange={(event) => { setSubmittedFrom(event.target.value); setPage(1) }} className={`${field} mt-1`} /></label><label className="text-[10px] font-semibold text-slate-500">Submitted to<input type="date" value={submittedTo} onChange={(event) => { setSubmittedTo(event.target.value); setPage(1) }} className={`${field} mt-1`} /></label><label className="text-[10px] font-semibold text-slate-500">Requested date from<input type="date" value={requestedFrom} onChange={(event) => { setRequestedFrom(event.target.value); setPage(1) }} className={`${field} mt-1`} /></label><label className="text-[10px] font-semibold text-slate-500">Requested date to<input type="date" value={requestedTo} onChange={(event) => { setRequestedTo(event.target.value); setPage(1) }} className={`${field} mt-1`} /></label><p className="text-[10px] leading-4 text-slate-400 sm:col-span-2 lg:col-span-4">Date filters apply when the request includes a requested date. Resource requests show expected return dates in their details.</p></div></details></header>

      {loading && !data ? <div className="grid gap-4 p-5 xl:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-slate-100" />)}</div> : error ? <div className="p-8 text-center"><p className="text-sm text-slate-600">Permission requests could not be loaded.</p><button onClick={() => refresh()} className={`${secondaryButton} mt-3`}><RefreshCw size={14} />Try again</button></div> : filteredRequests.length ? <><div className="grid gap-4 p-4 sm:p-5 xl:grid-cols-2">{visibleRequests.map((request) => <article key={request.key} className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-indigo-200 hover:shadow-md"><div className="h-1 bg-gradient-to-r from-blue-600 to-violet-600" /><div className="p-4 sm:p-5"><div className="flex items-start gap-3"><input type="checkbox" aria-label={`Select request ${request.id}`} checked={selectedIds.includes(request.key)} onChange={() => toggleRequest(request.key)} className="mt-3 accent-indigo-600" /><div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">{request.requester.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-wide text-indigo-700">{request.kind}</span><Status value={request.status} /></div><h3 className="mt-1 truncate text-base font-bold text-slate-900">{request.title}</h3><p className="mt-1 truncate text-xs text-slate-500">{request.requester}{request.department ? ` · ${request.department}` : ''}</p></div><span className="hidden rounded-lg bg-slate-50 px-2 py-1 font-mono text-[9px] text-slate-400 sm:inline">{request.id.slice(-7)}</span></div><p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">{request.reason || 'No reason was provided.'}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500"><span>Submitted {request.submittedAt ? new Date(request.submittedAt).toLocaleDateString() : 'Date unavailable'}</span>{request.requestedDate && <span>Requested {request.requestedDate}</span>}{request.requestedTime && <span>{request.requestedTime}</span>}</div><div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={() => { setSelectedRequest(request); setDecision('') }} className={secondaryButton}><Eye size={14} />View details</button><div className="flex gap-2"><ActionButton disabled={busyId === request.key} onClick={() => beginDecision(request, 'Approved')}><Check size={14} />Approve</ActionButton><ActionButton disabled={busyId === request.key} tone="danger" onClick={() => beginDecision(request, 'Rejected')}><X size={14} />Reject</ActionButton></div></div></div></article>)}</div>{pageCount > 1 && <footer className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4"><div className="flex items-center gap-3"><input type="checkbox" aria-label="Select requests on this page" checked={allVisibleSelected} onChange={() => setSelectedIds((current) => allVisibleSelected ? current.filter((key) => !visibleRequests.some((request) => request.key === key)) : [...new Set([...current, ...visibleRequests.map((request) => request.key)])])} className="accent-indigo-600" /><p className="text-xs text-slate-500">Page {currentPage} of {pageCount} · {filteredRequests.length} requests</p></div><div className="flex gap-2"><button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className={secondaryButton}><ChevronLeft size={14} />Previous</button><button disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} className={secondaryButton}>Next<ChevronRight size={14} /></button></div></footer>}</> : <div className="p-6"><div className="rounded-2xl border border-dashed border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/60 px-5 py-12 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-indigo-600 shadow-sm"><ClipboardCheck size={26} /></span><h3 className="mt-4 text-lg font-bold text-slate-900">{requests.length ? 'No matching requests' : 'No pending requests'}</h3><p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">{requests.length ? 'No requests match your current search or filters. Clear filters to see the full queue.' : 'Permission requests submitted by students will appear here.'}</p><div className="mt-4 flex justify-center gap-2"><button onClick={() => refresh()} className={secondaryButton}><RefreshCw size={14} />Refresh</button>{requests.length > 0 && <button onClick={resetFilters} className={secondaryButton}>Clear filters</button>}</div></div></div>}
      <p className="border-t border-slate-100 px-5 py-3 text-[10px] leading-5 text-slate-400">This existing approvals endpoint returns pending requests only. Historical totals for approved, rejected, or under-review requests are not available here, so this page reports the live pending queue.</p>
    </section>

    {selectedRequest && !decision && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedRequest(null) }}><section role="dialog" aria-modal="true" aria-labelledby="permission-detail-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl"><header className="flex items-start justify-between border-b border-slate-100 p-5"><div><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">{selectedRequest.kind}</p><h2 id="permission-detail-title" className="mt-1 text-xl font-bold text-slate-900">{selectedRequest.title}</h2></div><button onClick={() => setSelectedRequest(null)} aria-label="Close request details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></header><div className="space-y-4 p-5"><div className="flex flex-wrap items-center gap-2"><Status value={selectedRequest.status} /><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">{selectedRequest.category}</span></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase text-slate-400">Student</p><p className="mt-1 text-sm font-bold text-slate-800">{selectedRequest.requester}</p>{selectedRequest.email && <p className="mt-1 text-xs text-slate-500">{selectedRequest.email}</p>}{selectedRequest.department && <p className="mt-1 text-xs text-slate-500">{selectedRequest.department}</p>}<p className="mt-1 break-all font-mono text-[10px] text-slate-400">Student ID: {selectedRequest.clerkId || 'Not available'}</p></div><div><p className="text-[10px] font-bold uppercase text-slate-400">Reason / description</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selectedRequest.reason || 'No reason was provided.'}</p></div><div className="grid gap-3 sm:grid-cols-2">{[['Request ID', selectedRequest.id], ['Submitted', selectedRequest.submittedAt ? new Date(selectedRequest.submittedAt).toLocaleString() : 'Not available'], ...selectedRequest.facts].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-800">{value || 'Not provided'}</p></div>)}</div><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><ActionButton tone="danger" onClick={() => beginDecision(selectedRequest, 'Rejected')}><X size={14} />Reject request</ActionButton><ActionButton onClick={() => beginDecision(selectedRequest, 'Approved')}><Check size={14} />Approve request</ActionButton></div></div></section></div>}
    {selectedRequest && decision && <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) setDecision('') }}><section role="alertdialog" aria-modal="true" aria-labelledby="permission-decision-title" className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6"><div className={`grid h-12 w-12 place-items-center rounded-2xl ${decision === 'Approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{decision === 'Approved' ? <Check size={22} /> : <X size={22} />}</div><h2 id="permission-decision-title" className="mt-4 text-lg font-bold text-slate-900">{decision} this request?</h2><p className="mt-1 text-sm leading-6 text-slate-500"><b className="text-slate-700">{selectedRequest.title}</b> from {selectedRequest.requester}. The change will appear only after the server confirms it.</p>{selectedRequest.canAddNote && <label className="mt-4 block text-xs font-semibold text-slate-600">{decision === 'Rejected' ? 'Rejection reason (optional)' : 'Review note (optional)'}<textarea maxLength={500} rows="3" value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder="Add a note for the student…" className={`${field} mt-1.5 resize-y`} /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{reviewNote.length}/500</span></label>}{!selectedRequest.canAddNote && decision === 'Rejected' && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">The current resource-request API does not store a rejection reason.</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" disabled={Boolean(busyId)} onClick={() => setDecision('')} className={secondaryButton}>Cancel</button><button type="button" disabled={Boolean(busyId)} onClick={decide} className={`${decision === 'Approved' ? primaryButton : secondaryButton + ' border-rose-200 text-rose-700 hover:bg-rose-50'} min-w-32`}>{busyId ? <LoaderCircle size={14} className="animate-spin" /> : null}{busyId ? 'Saving…' : `Confirm ${decision.toLowerCase()}`}</button></div></section></div>}
  </div>
}

function LostAndFoundManagement() {
  const loader = useCallback(() => getAdminLostFound(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader)
  const items = data?.items || []
  const update = async (item, status) => { try { await updateAdminLostFound(item._id, status); toast.success(`Listing marked ${status.toLowerCase()}.`); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Listing could not be updated.') } }
  const remove = async (item) => { if (!window.confirm(`Remove â€œ${item.title}â€?`)) return; try { await deleteAdminLostFound(item._id); toast.success('Listing removed.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Listing could not be removed.') } }
  return <div className="space-y-6"><PageHeader title="Lost & found" description="Help students reconnect with lost items and keep listings current." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner>{loading && !data ? <LoadingPanel /> : items.length ? <div className="grid gap-4 lg:grid-cols-2">{items.map((item) => <article key={item._id} className={`${panel} p-5`}><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">{item.kind} item</p><h2 className="mt-1 text-lg font-bold text-slate-900">{item.title}</h2></div><Status value={item.status} /></div><p className="mt-3 text-sm leading-6 text-slate-600">{item.description}</p><div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><MapPin size={13} />{item.location}</span><span>Reported by {item.reporter || 'Student'}</span></div><div className="mt-4 flex gap-2">{item.status === 'Open' ? <ActionButton onClick={() => update(item, 'Resolved')}><Check size={14} />Mark resolved</ActionButton> : <ActionButton tone="secondary" onClick={() => update(item, 'Open')}>Reopen</ActionButton>}<ActionButton tone="danger" onClick={() => remove(item)}><Trash2 size={14} />Remove</ActionButton></div></article>)}</div> : <EmptyState icon={MapPin} title="No lost-and-found listings" />}</div>
}

function CampusFeedManagement() {
  const loader = useCallback(() => getAdminPosts(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader)
  const posts = data?.posts || []
  const remove = async (post) => { if (!window.confirm(`Remove this post by ${post.author || 'student'}?`)) return; try { await deleteAdminPost(post._id); toast.success('Post removed from the campus feed.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Post could not be removed.') } }
  return (
    <div className="space-y-6">
      <PageHeader title="Campus feed moderation" description="Keep the student community feed useful, respectful and up to date." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} />
      <ErrorBanner>{error}</ErrorBanner>
      {loading && !data ? <LoadingPanel /> : posts.length ? (
        <div className="space-y-3">
          {posts.map((post) => (
            <article key={post._id} className={`${panel} p-5`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-bold text-blue-800">{post.initials || 'ST'}</span>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">{post.author} Â· {post.department} Â· {post.createdAt ? new Date(post.createdAt).toLocaleString() : ''}</p>
                    <h2 className="mt-1 truncate font-bold text-slate-900">{post.title}</h2>
                  </div>
                </div>
                <ActionButton tone="danger" onClick={() => remove(post)}><Trash2 size={14} />Remove</ActionButton>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{post.content}</p>
              <div className="mt-4 flex gap-4 text-xs text-slate-400"><span>{post.likes?.length || 0} likes</span><span>{post.comments?.length || 0} comments</span><Status value={post.category} /></div>
            </article>
          ))}
        </div>
      ) : <EmptyState icon={MessageCircle} title="The campus feed is clear" />}
    </div>
  )
}

function StudyGroupManagement() {
  const loader = useCallback(() => getAdminStudyGroups(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader)
  const groups = data?.groups || []
  const remove = async (group) => { if (!window.confirm(`Remove study group â€œ${group.name}â€?`)) return; try { await deleteAdminStudyGroup(group._id); toast.success('Study group removed.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Study group could not be removed.') } }
  return <div className="space-y-6"><PageHeader title="Study groups" description="Review student-led learning groups and remove inactive or unsuitable listings." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner>{loading && !data ? <LoadingPanel /> : groups.length ? <div className="grid gap-4 lg:grid-cols-2">{groups.map((group) => <article key={group._id} className={`${panel} p-5`}><div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><Users size={19} /></span><ActionButton tone="danger" onClick={() => remove(group)}><Trash2 size={14} />Remove</ActionButton></div><h2 className="mt-4 text-lg font-bold text-slate-900">{group.name}</h2><p className="mt-1 text-xs font-semibold text-indigo-700">{group.subject} Â· {group.level}</p><p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{group.description}</p><div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500"><span>{group.members?.length || 0}/{group.capacity} members</span><span>{group.schedule} Â· {group.time}</span><span>{group.location}</span></div></article>)}</div> : <EmptyState icon={Users} title="No active study groups" />}</div>
}

function BarList({ title, items = [], labelKey = '_id' }) {
  const max = Math.max(1, ...items.map((item) => item.count || 0))
  return <section className={`${panel} p-5`}><h2 className="text-sm font-bold text-slate-900">{title}</h2><div className="mt-4 space-y-3">{items.length ? items.map((item) => <div key={item[labelKey] || 'Other'}><div className="mb-1 flex justify-between gap-3 text-xs"><span className="truncate text-slate-600">{item[labelKey] || 'Other'}</span><b className="text-slate-800">{item.count}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#315d92] transition-all" style={{ width: `${Math.max(2, (item.count / max) * 100)}%` }} /></div></div>) : <p className="text-xs text-slate-400">No records yet.</p>}</div></section>
}

function ReportsAnalytics() {
  const loader = useCallback(async () => {
    const [analytics, reportData] = await Promise.all([getAdminAnalytics(), getAdminReports()])
    return { ...analytics, reports: reportData.reports || [] }
  }, [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 30000)
  const analytics = data?.analytics || {}
  const reports = data?.reports || []
  const updateReport = async (report, status) => { try { await updateAdminReport(report._id, status); toast.success(`Report marked ${status.toLowerCase()}.`); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Report could not be updated.') } }
  return <div className="space-y-6"><PageHeader title="Reports & analytics" description="Use live campus data to understand participation and follow up on student reports." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner>{loading && !data ? <LoadingPanel /> : <><div className="grid gap-4 lg:grid-cols-2"><BarList title="Students by department" items={analytics.departments} /><BarList title="Events by category" items={analytics.eventCategories} /><BarList title="Resources by category" items={analytics.resourceCategories} /><BarList title="Campus posts by category" items={analytics.postCategories} /><section className={`${panel} p-5 lg:col-span-2`}><h2 className="text-sm font-bold text-slate-900">Student registrations Â· last six months</h2><div className="mt-5 flex h-48 items-end gap-3 border-b border-slate-100 pb-2">{(analytics.monthlyUsers || []).map((item) => { const max = Math.max(1, ...analytics.monthlyUsers.map((entry) => entry.count)); return <div key={item._id} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div title={`${item.count} students`} className="w-full max-w-12 rounded-t-lg bg-blue-600 transition-all" style={{ height: `${Math.max(4, (item.count / max) * 100)}%` }} /><span className="text-[10px] text-slate-500">{item._id}</span></div> })}</div>{!analytics.monthlyUsers?.length && <p className="mt-4 text-xs text-slate-400">Registration trends will appear as student profiles are added.</p>}</section></div><section className={`${panel} overflow-hidden`}><div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-bold text-slate-900">Student reports</h2><p className="mt-1 text-xs text-slate-500">Review submitted concerns and record their status.</p></div>{reports.length ? <div className="divide-y divide-slate-100">{reports.map((report) => <article key={report._id} className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Status value={report.status} /><span className="text-[10px] uppercase tracking-wider text-indigo-600">{report.category}</span></div><h3 className="mt-2 font-bold text-slate-900">{report.subject}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{report.description}</p><p className="mt-2 text-xs text-slate-400">{report.reporterName} Â· {new Date(report.createdAt).toLocaleString()}</p></div><div className="flex flex-wrap gap-2">{report.status === 'Open' && <ActionButton onClick={() => updateReport(report, 'In review')}>Mark in review</ActionButton>}{report.status !== 'Resolved' && report.status !== 'Dismissed' && <ActionButton onClick={() => updateReport(report, 'Resolved')}><Check size={14} />Resolve</ActionButton>}{report.status !== 'Dismissed' && <ActionButton tone="danger" onClick={() => updateReport(report, 'Dismissed')}>Dismiss</ActionButton>}</div></article>)}</div> : <div className="p-5"><EmptyState icon={FileText} title="No student reports" detail="When reports are submitted, they will appear here for follow-up." /></div>}</section></>}</div>
}

function AuditLogs() {
  const loader = useCallback(() => getAdminAuditLogs(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 20000)
  const logs = data?.logs || []
  return <div className="space-y-6"><PageHeader title="Audit history" description="A traceable record of actions taken in the CampusLoop administration portal." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner>{loading && !data ? <LoadingPanel /> : logs.length ? <section className={`${panel} overflow-hidden`}><div className="hidden grid-cols-[1.3fr_1fr_1.2fr_1fr] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:grid"><span>Action</span><span>Area</span><span>Record</span><span>Time</span></div><div className="divide-y divide-slate-100">{logs.map((log) => <div key={log._id} className="grid gap-1 px-5 py-4 text-sm sm:grid-cols-[1.3fr_1fr_1.2fr_1fr] sm:items-center sm:gap-4"><span className="font-semibold text-slate-800">{log.action}</span><span className="text-xs text-slate-500">{log.targetType}</span><span className="truncate text-xs text-slate-600">{log.targetLabel || log.targetId || 'â€”'}</span><time className="text-xs text-slate-400">{new Date(log.createdAt).toLocaleString()}</time></div>)}</div></section> : <EmptyState icon={ShieldCheck} title="No admin actions recorded yet" detail="Approval and moderation actions will appear in this audit history." />}</div>
}

function AdminNotifications() {
  const loader = useCallback(() => getAdminAnnouncements(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 20000)
  const [form, setForm] = useState({ title: '', message: '', category: 'Campus update', audience: 'Everyone' })
  const [saving, setSaving] = useState(false)
  const [customCategory, setCustomCategory] = useState('')
  const announcements = data?.announcements || []
  const submit = async (event) => { event.preventDefault(); setSaving(true); try { const result = await createAdminAnnouncement({ ...form, category: resolveCustomOption(form.category, customCategory) }); toast.success(`Announcement posted to ${result.notifiedStudents || 0} student account(s).`); setForm({ title: '', message: '', category: 'Campus update', audience: 'Everyone' }); setCustomCategory(''); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Announcement could not be sent.') } finally { setSaving(false) } }
  const remove = async (item) => { if (!window.confirm(`Delete â€œ${item.title}â€?`)) return; try { await deleteAdminAnnouncement(item._id); toast.success('Announcement deleted.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Announcement could not be deleted.') } }
  return <div className="space-y-6"><PageHeader title="Announcements" description="Publish official campus notices to the student feed and notification inbox." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><form onSubmit={submit} className={`${panel} grid gap-3 p-5 md:grid-cols-2`}><div className="md:col-span-2"><h2 className="text-sm font-bold text-slate-900">New campus announcement</h2><p className="mt-1 text-xs text-slate-500">Publishing creates a feed post and an in-app notification for students.</p></div><input required className={field} placeholder="Announcement title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /><div><CustomOptionSelect label="Category" value={form.category} customValue={customCategory} onChange={(value) => setForm({ ...form, category: value })} onCustomChange={setCustomCategory} options={["Campus update", "Academic notice", "Urgent information", "Student services"]} /></div><select className={field} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}><option>Everyone</option><option>Students</option></select><textarea required rows="4" className={`${field} md:col-span-2`} placeholder="Write the official noticeâ€¦" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /><div className="md:col-span-2"><ActionButton disabled={saving}>{saving ? <LoaderCircle size={14} className="animate-spin" /> : <Send size={14} />}Publish announcement</ActionButton></div></form><section className={`${panel} overflow-hidden`}><div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-bold text-slate-900">Published notices</h2></div>{loading && !data ? <LoadingPanel /> : announcements.length ? <div className="divide-y divide-slate-100">{announcements.map((item) => <article key={item._id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row"><div><div className="flex flex-wrap items-center gap-2"><Status value={item.category} /><span className="text-[10px] text-slate-400">{item.audience}</span></div><h3 className="mt-2 font-bold text-slate-900">{item.title}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.message}</p><p className="mt-2 text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</p></div><ActionButton tone="danger" onClick={() => remove(item)}><Trash2 size={14} />Delete</ActionButton></article>)}</div> : <div className="p-5"><EmptyState icon={MessageCircle} title="No announcements yet" /></div>}</section></div>
}

function AdminMessages() {
  const loader = useCallback(() => getAdminMessages(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 12000)
  const conversations = data?.conversations || []
  const [students, setStudents] = useState([])
  const [studentSearch, setStudentSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const loadConversation = useCallback(async (student) => {
    setSelected(student)
    try { const result = await getAdminConversation(student.clerkId); setMessages(result.messages || []) }
    catch (requestError) { toast.error(requestError.response?.data?.message || 'Conversation could not be loaded.') }
  }, [])
  const startNew = async () => {
    try { const result = await getAdminStudents({ search: studentSearch, limit: 100 }); setStudents(result.students || []) }
    catch (requestError) { toast.error(requestError.response?.data?.message || 'Student list could not be loaded.') }
  }
  const filteredStudents = useMemo(() => students.filter((student) => `${student.name} ${student.email}`.toLowerCase().includes(studentSearch.toLowerCase())), [students, studentSearch])
  const send = async (event) => { event.preventDefault(); if (!selected || !text.trim()) return; setSending(true); try { const result = await sendAdminMessage(selected.clerkId, text.trim()); setMessages((current) => [...current, result.message]); setText(''); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Message could not be sent.') } finally { setSending(false) } }
  useAdminPolling(async () => { if (selected) { const result = await getAdminConversation(selected.clerkId); setMessages(result.messages || []) } }, 8000)
  return <div className="space-y-6"><PageHeader title="Student messages" description="Reply to student conversations from the CampusLoop administration account." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><section className={`${panel} grid min-h-[520px] overflow-hidden lg:grid-cols-[300px_1fr]`}>
    <aside className="border-b border-slate-100 lg:border-b-0 lg:border-r"><div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h2 className="text-sm font-bold text-slate-900">Inbox</h2><p className="mt-1 text-[11px] text-slate-400">{conversations.length} conversations</p></div><button type="button" className={secondaryButton} onClick={startNew}><Plus size={14} />New</button></div><div className="max-h-[420px] overflow-y-auto">{conversations.map(({ student, lastMessage }) => <button key={student.clerkId} type="button" onClick={() => loadConversation(student)} className={`w-full border-b border-slate-50 p-4 text-left transition hover:bg-blue-50/60 ${selected?.clerkId === student.clerkId ? 'bg-blue-50' : ''}`}><span className="block truncate text-sm font-bold text-slate-800">{student.name}</span><span className="mt-1 block truncate text-xs text-slate-500">{lastMessage?.text}</span><span className="mt-1 block text-[10px] text-slate-400">{student.department || student.email || ''}</span></button>)}{!conversations.length && <p className="p-5 text-xs leading-5 text-slate-400">No student messages yet. Start a conversation from the New button.</p>}</div>{students.length > 0 && <div className="border-t border-slate-100 p-3"><input className={field} placeholder="Find a studentâ€¦" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} /><div className="mt-2 max-h-40 overflow-auto">{filteredStudents.slice(0, 8).map((student) => <button key={student._id} type="button" onClick={() => { loadConversation({ clerkId: student.clerkId, name: student.name, email: student.email, department: student.department }); setStudents([]) }} className="block w-full rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50"><b className="text-slate-700">{student.name}</b><span className="ml-2 text-slate-400">{student.email}</span></button>)}</div></div>}</aside>
    <div className="flex min-h-[460px] flex-col">{selected ? <><div className="border-b border-slate-100 p-4"><p className="font-bold text-slate-900">{selected.name}</p><p className="mt-1 text-xs text-slate-500">{selected.email || selected.department || 'CampusLoop student'}</p></div><div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4">{messages.map((message) => <div key={message.id} className={`flex ${message.sender === 'admin' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${message.sender === 'admin' ? 'bg-[#214d86] text-white' : 'border border-slate-200 bg-white text-slate-700'}`}><p className="whitespace-pre-wrap">{message.text}</p><time className={`mt-1 block text-[10px] ${message.sender === 'admin' ? 'text-blue-100' : 'text-slate-400'}`}>{new Date(message.time).toLocaleString()}</time></div></div>)}{!messages.length && <p className="pt-10 text-center text-xs text-slate-400">Start the conversation with a helpful response.</p>}</div><form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-3"><input className={field} placeholder="Write a messageâ€¦" value={text} onChange={(e) => setText(e.target.value)} /><button className={primaryButton} disabled={sending || !text.trim()} aria-label="Send message">{sending ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}</button></form></> : <div className="grid flex-1 place-items-center p-8 text-center"><div><MessageCircle className="mx-auto text-slate-300" size={32} /><h3 className="mt-3 text-sm font-bold text-slate-700">Choose a conversation</h3><p className="mt-1 text-xs text-slate-400">Select a student or start a new message.</p><button type="button" onClick={startNew} className={`${primaryButton} mt-4`}><Plus size={14} />Find student</button></div></div>}</div>
  </section></div>
}

function AdminSettings() {
  const loader = useCallback(() => getAdminSession(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 60000)
  const admin = data?.admin
  return <div className="space-y-6"><PageHeader title="Administration settings" description="Review your administrator profile and security settings." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><div className="grid gap-5 lg:grid-cols-2"><section className={`${panel} p-6`}><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><ShieldCheck size={20} /></span><div><h2 className="font-bold text-slate-900">Administrator account</h2><p className="text-xs text-slate-500">Campus operations access</p></div></div><dl className="mt-6 divide-y divide-slate-100 text-sm"><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Display name</dt><dd className="font-semibold text-slate-800">{admin?.name || 'CampusLoop Admin'}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Admin email</dt><dd className="font-semibold text-slate-800">{admin?.email || 'â€”'}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Session duration</dt><dd className="font-semibold text-slate-800">8 hours</dd></div></dl></section><section className={`${panel} p-6`}><h2 className="font-bold text-slate-900">Access and data</h2><p className="mt-2 text-sm leading-6 text-slate-500">The admin session is issued by the CampusLoop backend in a secure, HTTP-only cookie. Student accounts continue to use Clerk. Administrative actions are recorded in the audit history.</p><div className="mt-5 space-y-3"><div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"><ShieldCheck size={16} />Admin API protection is active</div><div className="flex items-center gap-3 rounded-xl bg-blue-50 p-3 text-xs font-semibold text-blue-800"><Activity size={16} />Management lists refresh automatically</div><button type="button" onClick={() => window.location.assign('/admin/audit-logs')} className={secondaryButton}>View audit history <ArrowRight size={14} /></button></div></section></div></div>
}

export default function AdminWorkspacePage({ section }) {
  switch (section.route) {
    case 'events': return <EventManagement />
    case 'event-approvals': return <EventApprovals />
    case 'permissions': return <PermissionRequests />
    case 'lost-found': return <LostAndFoundManagement />
    case 'feed': return <CampusFeedManagement />
    case 'study-groups': return <StudyGroupManagement />
    case 'reports': return <ReportsAnalytics />
    case 'audit-logs': return <AuditLogs />
    case 'messages': return <AdminMessages />
    case 'notifications': return <AdminNotifications />
    case 'settings': return <AdminSettings />
    default: return <EmptyState title={section.title} detail="This campus operation is not configured yet." />
  }
}
