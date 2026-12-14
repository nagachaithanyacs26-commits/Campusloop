import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Clock, FileText,
  Heart, MapPin, Package, Search, Sparkles, Users, GraduationCap,
  TrendingUp, Compass, CircleCheck, Zap, RefreshCw, X, SlidersHorizontal,
} from 'lucide-react'
import { useProfile } from '../context/ProfileContext'
import { getResources, getAcademicResources, getEvents, getStudyGroups } from '../services/api'

const quickActions = [
  { title: 'Share a resource', description: 'Pass something useful along', icon: Package, path: '/resources', color: 'bg-blue-50 text-blue-600' },
  { title: 'Upload study notes', description: 'Help someone ace their next class', icon: FileText, path: '/academics', color: 'bg-green-50 text-green-600' },
  { title: 'Find your people', description: 'Join a campus study group', icon: Users, path: '/study-groups', color: 'bg-yellow-50 text-yellow-600' },
]

const accents = ['#4285f4', '#34a853', '#fbbc04', '#ea4335']

function SectionHeading({ title, description, action, to }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action && <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">{action}<ArrowRight size={16} /></Link>}
    </div>
  )
}

function StatCard({ stat, index }) {
  const Icon = stat.icon
  return (
    <article className="dashboard-rainbow-card group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg" style={{ '--card-accent': accents[index % accents.length] }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{stat.title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{stat.value}</p>
        </div>
        <div className="rounded-xl p-3" style={{ color: accents[index % accents.length], backgroundColor: `${accents[index % accents.length]}12` }}><Icon size={22} /></div>
      </div>
      <p className="mt-4 text-xs font-medium text-slate-500">{stat.description}</p>
    </article>
  )
}

function ResourceCard({ resource, index, saved, onToggleSaved }) {
  const initials = resource.initials || resource.owner?.split(' ').filter(Boolean).map((word) => word[0]).join('').slice(0, 2).toUpperCase() || 'ST'
  const accent = accents[index % accents.length]
  return (
    <article className="dashboard-rainbow-card relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg" style={{ '--card-accent': accent }}>
      <div className="flex items-start justify-between gap-3">
        <div className="rounded-xl p-3" style={{ color: accent, backgroundColor: `${accent}12` }}><Package size={23} /></div>
        <div className="flex items-center gap-2"><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><CircleCheck size={12} />{resource.status || 'Available'}</span><button type="button" aria-label={saved ? `Remove ${resource.title} from saved` : `Save ${resource.title}`} aria-pressed={saved} onClick={() => onToggleSaved(resource._id || resource.id)} className={`rounded-lg p-2 transition ${saved ? 'bg-rose-50 text-rose-500' : 'text-slate-400 hover:bg-rose-50 hover:text-rose-500'}`}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button></div>
      </div>
      <div className="mt-4">
        <span className="mb-2 inline-block rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">{resource.category || 'Campus resource'}</span>
        <h3 className="line-clamp-1 text-base font-bold text-slate-900">{resource.title}</h3>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{resource.description || 'Shared with the campus community.'}</p>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ color: accent, backgroundColor: `${accent}18` }}>{initials}</div>
          <div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-700">{resource.owner || 'Campus student'}</p><p className="truncate text-[11px] text-slate-400">{resource.department || 'CampusLoop community'}</p></div>
        </div>
        <Link to="/resources" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">View resource</Link>
      </div>
    </article>
  )
}

function EventCard({ event }) {
  const date = new Date(`${event.date}T12:00:00`)
  return (
    <article className="flex gap-4 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-100 hover:bg-indigo-50/30">
      <div className="flex h-[66px] w-[66px] shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><span className="text-[11px] font-bold uppercase">{date.toLocaleDateString('en-IN', { month: 'short' })}</span><span className="text-xl font-bold">{date.toLocaleDateString('en-IN', { day: '2-digit' })}</span></div>
      <div className="min-w-0 flex-1">
        <span className="inline-block rounded-md bg-violet-50 px-2 py-1 text-[10px] font-bold text-violet-700">{event.category || 'Campus event'}</span>
        <h3 className="mt-2 line-clamp-1 font-semibold text-slate-800">{event.title}</h3>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500"><span className="flex items-center gap-1"><Clock size={13} />{event.time || 'Time TBA'}</span><span className="flex items-center gap-1"><MapPin size={13} />{event.location || 'Campus'}</span></div>
        {typeof event.attendees === 'number' && <p className="mt-2 text-[11px] font-medium text-slate-400">{event.attendees} students interested</p>}
      </div>
    </article>
  )
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard() {
  const { profile } = useProfile()
  const [resources, setResources] = useState([])
  const [academicResources, setAcademicResources] = useState([])
  const [events, setEvents] = useState([])
  const [studyGroups, setStudyGroups] = useState([])
  const [query, setQuery] = useState('')
  const [resourceFilter, setResourceFilter] = useState('All')
  const [savedResources, setSavedResources] = useState(() => {
    try { return JSON.parse(localStorage.getItem('campusloop-saved-resources') || '[]') } catch { return [] }
  })
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    const results = await Promise.allSettled([getResources(), getAcademicResources(), getEvents(), getStudyGroups()])
    const [resourceResult, academicResult, eventResult, groupResult] = results
    if (resourceResult.status === 'fulfilled') setResources(resourceResult.value.resources || [])
    if (academicResult.status === 'fulfilled') setAcademicResources(academicResult.value.resources || [])
    if (eventResult.status === 'fulfilled') setEvents(eventResult.value.events || [])
    if (groupResult.status === 'fulfilled') setStudyGroups(groupResult.value.groups || [])
    if (results.every((result) => result.status === 'rejected')) setError('Campus updates are temporarily unavailable. Please try again later.')
    setLoading(false)
    setRefreshing(false)
  }

  useEffect(() => { loadDashboard() }, [])

  const toggleSaved = (id) => {
    if (!id) return
    setSavedResources((current) => {
      const next = current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id]
      localStorage.setItem('campusloop-saved-resources', JSON.stringify(next))
      return next
    })
  }

  const upcomingEvents = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return events.filter((event) => event.date && new Date(`${event.date}T12:00:00`) >= today).sort((a, b) => new Date(a.date) - new Date(b.date))
  }, [events])
  const availableResources = resources.filter((resource) => resource.status === 'Available').length
  const categories = useMemo(() => ['All', ...new Set(resources.map((resource) => resource.category).filter(Boolean))], [resources])
  const filteredResources = useMemo(() => resources.filter((resource) => {
    const matchesCategory = resourceFilter === 'All' || (resourceFilter === 'Saved' && savedResources.includes(resource._id || resource.id)) || (resourceFilter !== 'Saved' && resource.category === resourceFilter)
    const text = `${resource.title || ''} ${resource.description || ''} ${resource.category || ''} ${resource.owner || ''}`.toLowerCase()
    return matchesCategory && text.includes(query.trim().toLowerCase())
  }), [resources, resourceFilter, savedResources, query])
  const firstName = profile?.name?.trim().split(/\s+/)[0]
  const stats = [
    { title: 'Resources ready to borrow', value: loading ? '—' : availableResources, description: 'Shared by students on campus', icon: Package },
    { title: 'Study materials', value: loading ? '—' : academicResources.length, description: 'Notes, guides, and course resources', icon: BookOpen },
    { title: 'Upcoming events', value: loading ? '—' : upcomingEvents.length, description: 'Things happening around campus', icon: CalendarDays },
    { title: 'Study groups', value: loading ? '—' : studyGroups.length, description: 'Find a group learning your subject', icon: GraduationCap },
  ]

  return (
    <div className="dashboard-page space-y-8">
      <section className="dashboard-rainbow-frame dashboard-hero relative overflow-hidden rounded-[28px] p-6 text-white sm:p-8 lg:p-10">
        <div className="dashboard-hero-orb dashboard-hero-orb-one" /><div className="dashboard-hero-orb dashboard-hero-orb-two" />
        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1fr_auto]">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90"><Sparkles size={14} />Your campus, in the loop</div>
            <p className="text-sm font-medium text-indigo-100">{getGreeting()}{firstName ? `, ${firstName}` : ''}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[42px]">Make today count.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">Your next useful resource, study session, or campus moment is just around the corner.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/resources" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"><Search size={17} />Explore resources</Link>
              <Link to="/events" className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20">See campus events<ArrowUpRight size={17} /></Link>
            </div>
          </div>
          <div className="hidden min-w-[220px] rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm lg:block">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-100"><Zap size={14} />Your campus pulse</div>
            <p className="mt-4 text-4xl font-bold">{loading ? '—' : availableResources + academicResources.length}</p>
            <p className="mt-1 text-sm text-indigo-100">resources ready to explore</p>
            <div className="mt-5 flex items-center gap-2 border-t border-white/15 pt-4 text-xs text-indigo-100"><TrendingUp size={14} />Fresh opportunities, all in one place</div>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <p className="text-xs text-slate-500">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} <span className="mx-2 text-slate-300">•</span> Fresh campus updates, on demand</p>
        <button type="button" onClick={() => loadDashboard(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-60"><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />{refreshing ? 'Refreshing' : 'Refresh dashboard'}</button>
      </section>

      <section>
        <SectionHeading title="Your campus at a glance" description="A live snapshot of what's available around you." />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((stat, index) => <StatCard key={stat.title} stat={stat} index={index} />)}</div>
      </section>

      <section>
        <SectionHeading title="A good place to start" description="Jump straight into the things students use most." />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">{quickActions.map((action, index) => { const Icon = action.icon; return <Link key={action.title} to={action.path} className="dashboard-rainbow-card group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg" style={{ '--card-accent': accents[index] }}><div className={`rounded-xl p-3 ${action.color}`}><Icon size={23} /></div><div className="min-w-0 flex-1"><h3 className="font-bold text-slate-800">{action.title}</h3><p className="mt-1 text-sm text-slate-500">{action.description}</p></div><ArrowRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" /></Link> })}</div>
      </section>

      <section className="grid grid-cols-1 gap-8 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionHeading title="Recently shared" description="Useful things your campus community has shared." action="Browse all" to="/resources" />
          <div className="mb-4 flex flex-col gap-3 sm:flex-row"><label className="relative min-w-0 flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search shared resources..." aria-label="Search shared resources" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear resource search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X size={15} /></button>}</label><label className="relative"><SlidersHorizontal size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><select value={resourceFilter === 'Saved' ? 'All' : resourceFilter} onChange={(event) => setResourceFilter(event.target.value)} aria-label="Filter resources by category" className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-indigo-400 sm:w-auto">{categories.map((category) => <option key={category} value={category}>{category === 'All' ? 'All categories' : category}</option>)}</select></label><button type="button" onClick={() => setResourceFilter(resourceFilter === 'Saved' ? 'All' : 'Saved')} aria-pressed={resourceFilter === 'Saved'} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${resourceFilter === 'Saved' ? 'border-rose-200 bg-rose-50 text-rose-600' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}><Heart size={15} fill={resourceFilter === 'Saved' ? 'currentColor' : 'none'} />Saved ({savedResources.length})</button></div>
          {error ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">{error}</div> : loading ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Finding the latest campus resources…</div> : resources.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><Package size={32} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">The campus shelf is waiting</p><p className="mt-1 text-sm text-slate-500">Be the first to share something useful with your peers.</p><Link to="/resources" className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Share a resource</Link></div> : filteredResources.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><Search size={26} className="mx-auto text-slate-300" /><p className="mt-2 font-semibold text-slate-700">No resources match this view</p><button type="button" onClick={() => { setQuery(''); setResourceFilter('All') }} className="mt-2 text-sm font-semibold text-indigo-600">Clear filters</button></div> : <><p className="mb-3 text-xs text-slate-500">Showing {Math.min(filteredResources.length, 4)} of {filteredResources.length} matching resources</p><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{filteredResources.slice(0, 4).map((resource, index) => <ResourceCard key={resource._id || resource.id || index} resource={resource} index={index} saved={savedResources.includes(resource._id || resource.id)} onToggleSaved={toggleSaved} />)}</div></>}
        </div>
        <div>
          <SectionHeading title="Coming up" description="A few things to look forward to." action="Full calendar" to="/events" />
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">{upcomingEvents.slice(0, 3).map((event) => <EventCard key={event._id || event.id} event={event} />)}{!loading && upcomingEvents.length === 0 && <div className="p-5 text-center"><CalendarDays size={25} className="mx-auto text-slate-300" /><p className="mt-2 text-sm text-slate-500">No events on the calendar yet.</p></div>}<Link to="/events" className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50">Explore campus events<ArrowRight size={16} /></Link></div>
          <Link to="/study-groups" className="mt-4 flex items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 transition hover:bg-indigo-50"><div className="rounded-xl bg-white p-2.5 text-indigo-600 shadow-sm"><Compass size={20} /></div><div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-800">Learn better together</p><p className="mt-0.5 text-xs text-slate-500">Explore active study circles</p></div><ArrowRight size={16} className="text-indigo-500" /></Link>
        </div>
      </section>

      <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-400 sm:flex-row sm:items-center"><p>© 2026 CampusLoop. Connecting campus communities.</p><p>Built for students, powered by collaboration.</p></footer>
    </div>
  )
}
