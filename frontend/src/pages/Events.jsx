import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { useSearchParams } from 'react-router-dom'
import CustomOptionSelect from '../components/CustomOptionSelect'
import { resolveCustomOption } from '../utils/customOptions'
import { getEvents, createEvent, toggleEventRegistration } from '../services/api'
import {
  ArrowDownWideNarrow, CalendarDays, Check, CheckCircle2, ChevronLeft,
  ChevronRight, Clock3, ListFilter, LoaderCircle, MapPin, Plus,
  RefreshCw, Search, Share2, Sparkles, Ticket, Users, X,
} from 'lucide-react'
import toast from 'react-hot-toast'

const categories = ['Technology', 'Workshop', 'Cultural', 'Career', 'Sports', 'Academic', 'Competition', 'Other']
const emptyForm = { title: '', category: 'Technology', date: '', time: '', location: '', description: '', organizer: 'Student Community', capacity: '50', customCategory: '' }
const todayKey = () => new Date().toISOString().slice(0, 10)
const eventDate = (item) => new Date(`${item.date || ''}T${item.time || '00:00'}`)
const eventKey = (item) => item.id || item._id
const formatDate = (value, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-IN', options) : 'Date to be announced'
const errorMessage = (error, fallback) => error.response?.data?.message || error.message || fallback

function EventModal({ event, onClose, onRegister, busy }) {
  if (!event) return null
  const registered = Boolean(event.registered)
  const full = Number(event.attendees || 0) >= Number(event.capacity || Infinity)
  const past = event.date < todayKey()
  const confirmRegistration = () => {
    const message = registered ? `Cancel your registration for “${event.title}”?` : `Register for “${event.title}”?`
    if (window.confirm(message)) onRegister(event)
  }
  return <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="event-detail-title" className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
      <div className="relative flex min-h-40 items-end bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white sm:min-h-52 sm:p-8">
        <div className="absolute -right-8 -top-14 h-48 w-48 rounded-full border-[24px] border-white/10" />
        <button type="button" onClick={onClose} aria-label="Close details" className="absolute right-4 top-4 rounded-full bg-black/15 p-2 hover:bg-black/25"><X size={18} /></button>
        <div className="relative"><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{event.category || 'Campus event'}</span><h2 id="event-detail-title" className="mt-3 text-2xl font-bold sm:text-3xl">{event.title}</h2></div>
      </div>
      <div className="space-y-5 p-5 sm:p-7">
        <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{event.description || 'No description provided.'}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Detail icon={CalendarDays} title="Date" value={formatDate(event.date)} />
          <Detail icon={Clock3} title="Start time" value={event.time || 'Not specified'} />
          <Detail icon={MapPin} title="Location" value={event.location || 'Not specified'} />
          <Detail icon={Users} title="Organizer" value={event.organizer || 'Campus community'} />
        </div>
        {Number.isFinite(Number(event.capacity)) && <div className="rounded-2xl bg-indigo-50 p-4"><div className="flex justify-between text-sm"><span className="font-semibold text-slate-700">Registration</span><span className="text-slate-600">{Number(event.attendees || 0)} / {event.capacity} attendees</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, Number(event.attendees || 0) / Math.max(1, Number(event.capacity)) * 100)}%` }} /></div></div>}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-between">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Close</button>
          {event.status === 'Pending' ? <span className="self-center text-xs font-semibold text-amber-700">Registration opens after approval.</span> : !past && <button type="button" disabled={busy || (full && !registered)} onClick={confirmRegistration} className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${registered ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Ticket size={16} />}{registered ? 'Cancel registration' : full ? 'Event full' : 'Register now'}</button>}
        </div>
      </div>
    </section>
  </div>
}

function Detail({ icon: Icon, title, value }) {
  return <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-100 p-3.5"><span className="rounded-xl bg-indigo-50 p-2 text-indigo-600"><Icon size={17} /></span><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</p><p className="mt-1 break-words text-sm font-medium text-slate-700">{value}</p></div></div>
}

export default function Events() {
  const { getToken } = useAuth()
  const [searchParams] = useSearchParams()
  const [events, setEvents] = useState([])
  const [createdEvents, setCreatedEvents] = useState([])
  const [search, setSearch] = useState('')
  useEffect(() => { setSearch(searchParams.get('search') || '') }, [searchParams])
  const [category, setCategory] = useState('All Events')
  const [period, setPeriod] = useState('All dates')
  const [sort, setSort] = useState('Upcoming first')
  const [view, setView] = useState('Discover')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [selected, setSelected] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))

  const refresh = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true)
    try {
      const token = await getToken()
      setLoadError('')
      const result = await getEvents(token)
      setEvents(Array.isArray(result.events) ? result.events : [])
      setCreatedEvents(Array.isArray(result.myEvents) ? result.myEvents : [])
    } catch (error) {
      setLoadError(errorMessage(error, 'Unable to load events.'))
      if (!quiet) toast.error(errorMessage(error, 'Unable to load events.'))
    } finally { setLoading(false) }
  }, [getToken])

  // Data fetching synchronizes this view with the events API; state changes after the request resolves.
  // oxlint-disable-next-line react(set-state-in-effect)
  useEffect(() => { refresh(true) }, [refresh])

  const categoryOptions = useMemo(() => ['All Events', ...new Set([...categories, ...events.map((event) => event.category).filter(Boolean)])], [events])
  const todayEvents = useMemo(() => events.filter((event) => event.date === todayKey()), [events])
  const myRegistrations = events.filter((event) => event.registered).length
  const upcomingCount = events.filter((event) => event.date >= todayKey()).length

  const visibleEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    const source = view === 'My Events' ? [...events.filter((event) => event.registered), ...createdEvents] : events
    return source.filter((event) => {
      const fields = [event.title, event.description, event.location, event.organizer, event.category].filter(Boolean)
      const matchSearch = !query || fields.some((field) => String(field).toLocaleLowerCase().includes(query))
      const matchCategory = category === 'All Events' || event.category === category
      const matchPeriod = period === 'All dates' || (period === 'Upcoming' && event.date >= todayKey()) || (period === 'Today' && event.date === todayKey()) || (period === 'Past' && event.date < todayKey())
      return matchSearch && matchCategory && matchPeriod
    }).sort((a, b) => sort === 'Latest added' ? new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date) : sort === 'Earliest date' ? eventDate(a) - eventDate(b) : eventDate(a) - eventDate(b))
  }, [events, createdEvents, view, search, category, period, sort])

  const calendarDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1)
    const startOffset = (first.getDay() + 6) % 7
    const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    return Array.from({ length: Math.ceil((startOffset + length) / 7) * 7 }, (_, index) => {
      const day = index - startOffset + 1
      if (day < 1 || day > length) return null
      const date = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      return { day, date, items: events.filter((event) => event.date === date) }
    })
  }, [events, month])

  async function handleRegister(eventItem) {
    const id = eventKey(eventItem)
    if (!id) return
    setBusyId(id)
    try {
      const token = await getToken()
      const result = await toggleEventRegistration(id, token)
      setEvents((current) => current.map((event) => eventKey(event) === id ? result.event : event))
      setSelected(result.event)
      toast.success(result.event.registered ? 'You are registered for this event.' : 'Registration cancelled.')
    } catch (error) { toast.error(errorMessage(error, 'Unable to update registration.')) }
    finally { setBusyId('') }
  }

  async function handleCreate(event) {
    event.preventDefault()
    if (!form.title.trim() || !form.date || !form.time || !form.location.trim() || !form.description.trim()) return toast.error('Complete all required fields.')
    if (form.date < todayKey()) return toast.error('Choose today or a future date.')
    setSaving(true)
    try {
      const token = await getToken()
      const { customCategory, ...payload } = form
      const result = await createEvent({ ...payload, category: resolveCustomOption(form.category, customCategory), title: form.title.trim(), location: form.location.trim(), description: form.description.trim(), organizer: form.organizer.trim() || 'Student Community', capacity: Math.max(1, Number(form.capacity) || 50) }, token)
      if (result.event) setCreatedEvents((current) => [result.event, ...current.filter((item) => eventKey(item) !== eventKey(result.event))])
      setShowCreate(false); setForm(emptyForm); setView('My Events')
      toast.success('Event submitted. It will appear in Discover after admin approval.')
    } catch (error) { toast.error(errorMessage(error, 'Unable to submit the event.')) }
    finally { setSaving(false) }
  }

  async function shareEvent(item) {
    const url = `${window.location.origin}/events#event-${eventKey(item)}`
    try { await navigator.clipboard.writeText(url); toast.success('Event link copied.') }
    catch { window.prompt('Copy this event link:', url) }
  }

  function downloadCalendar(item) {
    const start = `${(item.date || '').replaceAll('-', '')}T${(item.time || '00:00').replace(':', '')}00`
    const endDate = new Date(eventDate(item).getTime() + 60 * 60 * 1000)
    const end = `${endDate.getFullYear()}${String(endDate.getMonth() + 1).padStart(2, '0')}${String(endDate.getDate()).padStart(2, '0')}T${String(endDate.getHours()).padStart(2, '0')}${String(endDate.getMinutes()).padStart(2, '0')}00`
    const escape = (value = '') => String(value).replaceAll('\\', '\\\\').replaceAll(',', '\\,').replaceAll(';', '\\;').replaceAll('\n', '\\n')
    const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CampusLoop//Events//EN', 'BEGIN:VEVENT', `UID:${eventKey(item)}@campusloop`, `DTSTAMP:${new Date().toISOString().replaceAll('-', '').replaceAll(':', '').replace(/\.\d{3}/, '')}`, `DTSTART:${start}`, `DTEND:${end}`, `SUMMARY:${escape(item.title)}`, `DESCRIPTION:${escape(item.description)}`, `LOCATION:${escape(item.location)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${String(item.title || 'campus-event').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`; link.click(); URL.revokeObjectURL(link.href)
    toast.success('Calendar file downloaded.')
  }

  function clearFilters() { setSearch(''); setCategory('All Events'); setPeriod('All dates'); setSort('Upcoming first') }

  return <main className="space-y-6 pb-10">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">CAMPUS CALENDAR</p><h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Campus Events</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Find your next workshop, performance, competition, or campus connection.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => refresh()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} />Refresh</button><button type="button" onClick={() => setShowCreate(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700"><Plus size={18} />Create event</button></div></header>

    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-200/50 sm:p-8"><div className="absolute -right-8 -top-16 h-56 w-56 rounded-full border-[28px] border-white/10" /><div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div className="flex items-start gap-4"><span className="rounded-2xl bg-white/15 p-3"><Sparkles size={25} /></span><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-100">Make campus count</p><h2 className="mt-1 text-xl font-bold sm:text-2xl">Something good is on the calendar.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100">Explore real events shared by your campus community and keep your plans in one place.</p></div></div><button type="button" onClick={() => { setView('Discover'); document.getElementById('event-directory')?.scrollIntoView({ behavior: 'smooth' }) }} className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-50">Discover events <ChevronRight size={17} className="ml-1" /></button></div></section>

    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[{ label: 'Upcoming', count: upcomingCount, icon: CalendarDays, color: 'bg-indigo-50 text-indigo-700' }, { label: 'My registrations', count: myRegistrations, icon: Ticket, color: 'bg-emerald-50 text-emerald-700' }, { label: 'Happening today', count: todayEvents.length, icon: Clock3, color: 'bg-amber-50 text-amber-700' }, { label: 'Available events', count: events.length, icon: Users, color: 'bg-violet-50 text-violet-700' }].map((item) => <article key={item.label} className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{item.label}</span><span className={`rounded-xl p-2.5 transition group-hover:scale-105 ${item.color}`}><item.icon size={18} /></span></div><p className="mt-2 text-2xl font-black text-slate-900">{loading ? '—' : item.count}</p></article>)}</section>

    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm" id="event-directory">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:px-6"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-500">Your campus, in motion</p><h2 className="mt-1 text-xl font-bold text-slate-900">Event directory</h2></div><div className="flex rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => setView('Discover')} className={`rounded-lg px-3 py-2 text-xs font-semibold ${view === 'Discover' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}>Discover</button><button type="button" onClick={() => setView('My Events')} className={`rounded-lg px-3 py-2 text-xs font-semibold ${view === 'My Events' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}>My Events <span className="ml-1 rounded-full bg-indigo-50 px-1.5 py-0.5">{myRegistrations + createdEvents.length}</span></button><button type="button" onClick={() => setView('Calendar')} className={`rounded-lg px-3 py-2 text-xs font-semibold ${view === 'Calendar' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}>Calendar</button></div></div>

      {view !== 'Calendar' && <div className="space-y-4 border-b border-slate-100 p-4 sm:p-6"><div className="flex flex-col gap-3 lg:flex-row"><label className="relative min-w-0 flex-1"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, description, location, organizer..." className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></label><label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3"><ListFilter size={16} className="text-slate-400" /><select value={period} onChange={(e) => setPeriod(e.target.value)} className="min-w-28 bg-transparent py-3 text-sm text-slate-600 outline-none"><option>All dates</option><option>Upcoming</option><option>Today</option><option>Past</option></select></label><label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3"><ArrowDownWideNarrow size={16} className="text-slate-400" /><select value={sort} onChange={(e) => setSort(e.target.value)} className="min-w-32 bg-transparent py-3 text-sm text-slate-600 outline-none"><option>Upcoming first</option><option>Earliest date</option><option>Latest added</option></select></label><button type="button" onClick={clearFilters} className="rounded-xl px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">Clear filters</button></div><div className="flex gap-2 overflow-x-auto pb-1">{categoryOptions.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${category === item ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'}`}>{item}</button>)}</div></div>}

      {view === 'Calendar' ? <div className="p-4 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h3 className="font-bold text-slate-900">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h3><p className="mt-1 text-xs text-slate-500">Select a marked date to see its events.</p></div><div className="flex gap-2"><button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"><ChevronLeft size={18} /></button><button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month" className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"><ChevronRight size={18} /></button></div></div><div className="grid grid-cols-7 gap-1">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <div key={day} className="py-2 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400">{day}</div>)}{calendarDays.map((cell, index) => <div key={cell?.date || `blank-${index}`} className="min-h-16 rounded-xl border border-slate-100 p-1 sm:min-h-24 sm:p-2">{cell && <><span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs ${cell.date === todayKey() ? 'bg-indigo-600 font-bold text-white' : 'text-slate-600'}`}>{cell.day}</span>{cell.items.length > 0 && <div className="mt-1 space-y-1">{cell.items.slice(0, 2).map((item) => <button type="button" key={eventKey(item)} onClick={() => setSelected(item)} title={item.title} className="block w-full truncate rounded-md bg-indigo-50 px-1.5 py-1 text-left text-[9px] font-semibold text-indigo-700 sm:text-[10px]">{item.title}</button>)}{cell.items.length > 2 && <span className="px-1 text-[9px] text-slate-500">+{cell.items.length - 2} more</span>}</div>}</>}</div>)}</div></div> : <div className="p-4 sm:p-6"><div className="mb-4 flex items-center justify-between"><p className="text-sm text-slate-500"><span className="font-bold text-slate-900">{visibleEvents.length}</span> {visibleEvents.length === 1 ? 'event' : 'events'} {view === 'My Events' ? 'in your list' : 'found'}</p>{view === 'My Events' && createdEvents.some((item) => item.status === 'Pending') && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">Pending approval</span>}</div>
        {loadError && <div role="alert" className="mb-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 sm:flex-row sm:items-center"><div><p className="text-sm font-bold text-rose-800">Events could not be loaded</p><p className="mt-1 text-xs text-rose-700">{loadError}</p></div><button type="button" onClick={() => refresh()} className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-rose-700">Try again</button></div>}
        {loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((n) => <div key={n} className="animate-pulse overflow-hidden rounded-2xl border border-slate-100"><div className="h-32 bg-slate-100" /><div className="space-y-3 p-5"><div className="h-4 w-2/3 rounded bg-slate-100" /><div className="h-3 rounded bg-slate-100" /><div className="h-3 w-1/2 rounded bg-slate-100" /><div className="h-10 rounded-xl bg-slate-100" /></div></div>)}</div> : visibleEvents.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleEvents.map((item) => {
          const id = eventKey(item); const registered = Boolean(item.registered); const full = Number(item.attendees || 0) >= Number(item.capacity || Infinity); const past = item.date < todayKey(); const pending = item.status === 'Pending'
          return <article id={`event-${id}`} key={id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-1 hover:shadow-lg"><button type="button" onClick={() => setSelected(item)} className="relative flex h-32 w-full items-end overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-4 text-left text-white"><span className="absolute -right-3 -top-9 h-36 w-36 rounded-full border-[18px] border-white/10 transition group-hover:scale-110" /><span className="relative rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">{item.category || 'Campus event'}</span>{registered && <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-bold"><CheckCircle2 size={12} />Registered</span>}{pending && <span className="absolute right-3 top-3 rounded-full bg-amber-300 px-2.5 py-1 text-[10px] font-bold text-amber-950">Pending approval</span>}</button><div className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="line-clamp-2 min-h-12 font-bold leading-6 text-slate-900">{item.title}</h3><button type="button" title="Share event" onClick={() => shareEvent(item)} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"><Share2 size={15} /></button></div><p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">{item.description}</p><div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600"><p className="flex items-center gap-2"><CalendarDays size={14} className="text-indigo-600" />{formatDate(item.date, { day: 'numeric', month: 'short', year: 'numeric' })} <span className="text-slate-300">·</span>{item.time}</p><p className="flex items-center gap-2"><MapPin size={14} className="shrink-0 text-indigo-600" /><span className="truncate">{item.location}</span></p><p className="flex items-center gap-2"><Users size={14} className="text-indigo-600" />{item.organizer || 'Campus community'}{Number.isFinite(Number(item.capacity)) && <span className="ml-auto text-slate-400">{item.attendees || 0}/{item.capacity}</span>}</p></div><div className="mt-4 flex gap-2"><button type="button" onClick={() => setSelected(item)} className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">Details</button><button type="button" onClick={() => downloadCalendar(item)} title="Add to calendar" className="rounded-xl border border-slate-200 px-3 text-indigo-700 hover:bg-indigo-50"><CalendarDays size={16} /></button>{pending ? <span className="flex flex-1 items-center justify-center rounded-xl bg-amber-50 px-2 text-xs font-semibold text-amber-700">Awaiting review</span> : past ? <span className="flex flex-1 items-center justify-center rounded-xl bg-slate-100 px-2 text-xs font-semibold text-slate-500">Completed</span> : <button type="button" disabled={full && !registered || busyId === id} onClick={() => setSelected(item)} className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50 ${registered ? 'bg-rose-600 hover:bg-rose-700' : full ? 'bg-slate-400' : 'bg-indigo-600 hover:bg-indigo-700'}`}>{registered ? 'Registered' : full ? 'Full' : 'Register'}</button>}</div></div></article>
        })}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-14 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><CalendarDays size={27} /></div><h3 className="mt-4 text-lg font-bold text-slate-900">{view === 'My Events' ? 'Your event list is clear' : search || category !== 'All Events' || period !== 'All dates' ? 'No matching events' : 'No events available yet'}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{view === 'My Events' ? 'Events you register for and submit will be collected here.' : 'Try another category or clear your filters. New campus events will show here once approved.'}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><button type="button" onClick={clearFilters} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Clear filters</button><button type="button" onClick={() => refresh()} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><RefreshCw size={15} />Refresh</button></div></div>}
      </div>}
    </section>

    {selected && <EventModal event={selected} onClose={() => setSelected(null)} onRegister={handleRegister} busy={busyId === eventKey(selected)} />}
    {showCreate && <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && !saving && setShowCreate(false)}><section role="dialog" aria-modal="true" aria-labelledby="create-event-heading" className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"><header className="flex items-start justify-between bg-gradient-to-r from-indigo-700 to-violet-600 p-5 text-white sm:p-7"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-100">Share with campus</p><h2 id="create-event-heading" className="mt-1 text-xl font-bold">Create an event</h2><p className="mt-1 text-xs text-indigo-100">Your submission goes through the existing admin approval process.</p></div><button type="button" disabled={saving} onClick={() => setShowCreate(false)} aria-label="Close form" className="rounded-full bg-white/15 p-2 hover:bg-white/25"><X size={18} /></button></header><form onSubmit={handleCreate} className="space-y-4 p-5 sm:p-7"><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Event title <b className="text-rose-500">*</b></label><input maxLength={150} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Product design workshop" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Category</label><CustomOptionSelect value={form.category} customValue={form.customCategory} onChange={(value) => setForm({ ...form, category: value })} onCustomChange={(customCategory) => setForm({ ...form, customCategory })} options={categories} /></div><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Maximum attendees</label><input type="number" min="1" max="5000" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></div></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Date <b className="text-rose-500">*</b></label><input type="date" min={todayKey()} required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></div><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Start time <b className="text-rose-500">*</b></label><input type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></div></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Location <b className="text-rose-500">*</b></label><input maxLength={150} required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Venue or campus location" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></div><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Organizer</label><input maxLength={120} value={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></div></div><div><label className="mb-1.5 block text-xs font-semibold text-slate-700">Description <b className="text-rose-500">*</b></label><textarea maxLength={3000} rows={4} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What should students know about this event?" className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /><p className="mt-1 text-right text-[10px] text-slate-400">{form.description.length}/3000</p></div><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setShowCreate(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{saving ? 'Submitting…' : 'Submit for approval'}</button></div></form></section></div>}
  </main>
}
