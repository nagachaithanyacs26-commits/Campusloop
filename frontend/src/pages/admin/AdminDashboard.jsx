import { useCallback, useEffect, useState } from 'react'
import { Activity, ArrowRight, CalendarClock, CheckCircle2, ClipboardCheck, FileClock, GraduationCap, Layers3, MessageSquareText, Package, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getAdminDashboard } from '../../services/adminApi'
import AdminLiveBadge from '../../components/admin/AdminLiveBadge'
import AdminTrendChart from '../../components/admin/AdminTrendChart'
import useAdminPolling from '../../hooks/useAdminPolling'

const TODAY_LABEL = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date())

const statCards = [
  { key: 'students', label: 'Total students', note: 'Registered campus accounts', path: '/admin/students', icon: Users, color: 'text-blue-700 bg-blue-50' },
  { key: 'events', label: 'Campus events', note: 'Published and submitted', path: '/admin/events', icon: CalendarClock, color: 'text-emerald-700 bg-emerald-50' },
  { key: 'resources', label: 'Shared resources', note: 'Student exchange listings', path: '/admin/resources', icon: Package, color: 'text-violet-700 bg-violet-50' },
  { key: 'posts', label: 'Community posts', note: 'Campus feed activity', path: '/admin/feed', icon: MessageSquareText, color: 'text-amber-700 bg-amber-50' },
  { key: 'pendingEvents', label: 'Event approvals', note: 'Awaiting review', path: '/admin/event-approvals', icon: ClipboardCheck, color: 'text-orange-700 bg-orange-50' },
  { key: 'pendingPermissions', label: 'Permission requests', note: 'Awaiting decision', path: '/admin/permissions', icon: ShieldCheck, color: 'text-indigo-700 bg-indigo-50' },
  { key: 'openLostFound', label: 'Open lost & found', note: 'Active listings', path: '/admin/lost-found', icon: Activity, color: 'text-teal-700 bg-teal-50' },
  { key: 'groups', label: 'Study groups', note: 'Student-created groups', path: '/admin/study-groups', icon: GraduationCap, color: 'text-fuchsia-700 bg-fuchsia-50' },
]

const queueCards = [
  { key: 'pendingEvents', label: 'Event proposals', path: '/admin/event-approvals', icon: CalendarClock },
  { key: 'pendingBookings', label: 'Facility bookings', path: '/admin/permissions', icon: ClipboardCheck },
  { key: 'pendingResourceRequests', label: 'Resource requests', path: '/admin/permissions', icon: Package },
  { key: 'pendingPermissions', label: 'Campus permissions', path: '/admin/permissions', icon: ShieldCheck },
  { key: 'openReports', label: 'Open reports', path: '/admin/reports', icon: MessageSquareText },
]

function Panel({ eyebrow, title, action, children, className = '' }) {
  return <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}><div className="mb-4 flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-600">{eyebrow}</p><h2 className="mt-1 text-lg font-bold text-slate-900">{title}</h2></div>{action}</div>{children}</section>
}

function Empty({ children }) { return <div className="rounded-xl border border-dashed border-slate-200 px-4 py-7 text-center text-sm text-slate-500">{children}</div> }

export default function AdminDashboard() {
  const [data, setData] = useState({ stats: {}, trend: [], recentActivity: [], insights: {} })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [days, setDays] = useState(7)

  const refresh = useCallback(async () => {
    try {
      const result = await getAdminDashboard({ days })
      setData(result)
      setUpdatedAt(new Date(result.updatedAt || Date.now()))
      setError('')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Campus overview could not be loaded.')
    } finally { setLoading(false) }
  }, [days])

  useEffect(() => { refresh() }, [refresh])
  useAdminPolling(refresh, 30000)

  const stats = data.stats || {}
  const insights = data.insights || {}
  const quickActions = [
    ['Manage students', '/admin/students', Users], ['Manage events', '/admin/events', CalendarClock],
    ['Review approvals', '/admin/event-approvals', ClipboardCheck], ['Manage resources', '/admin/resources', Package],
    ['Permission requests', '/admin/permissions', ShieldCheck], ['Reports & analytics', '/admin/reports', Activity],
    ['Audit logs', '/admin/audit-logs', FileClock], ['Notifications', '/admin/notifications', MessageSquareText],
  ]

  return <div className="space-y-6">
    <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#122443] via-[#244f91] to-[#5546a7] p-6 text-white shadow-lg sm:p-8 lg:p-9">
      <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" /><div className="pointer-events-none absolute -bottom-36 right-1/3 -z-10 h-72 w-72 rounded-full bg-sky-300/10 blur-3xl" />
      <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end"><div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-blue-100"><ShieldCheck size={13} />Campus operations centre</span><h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">Good day, Administrator</h1><p className="mt-3 max-w-xl text-sm leading-6 text-blue-50/90">Monitor campus activity, manage student services, and keep your campus community running smoothly.</p><p className="mt-4 text-xs text-blue-100">{TODAY_LABEL}{updatedAt && <span className="ml-2 text-blue-200">· Updated {updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}</p></div><div className="flex flex-wrap items-center gap-3"><AdminLiveBadge updatedAt={updatedAt} /><button type="button" onClick={refresh} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-70"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh dashboard</button></div></div>
    </section>

    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button onClick={refresh} className="font-semibold underline">Try again</button></div>}

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{statCards.map(({ key, label, note, path, icon: Icon, color }) => <Link key={key} to={path} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{loading ? '—' : Number(stats[key] || 0).toLocaleString()}</p></div><span className={`grid h-11 w-11 place-items-center rounded-xl ${color}`}><Icon size={21} /></span></div><div className="mt-3 flex items-center justify-between text-xs"><span className="text-slate-400">{note}</span><ArrowRight size={14} className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600" /></div></Link>)}</section>

    <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]"><AdminTrendChart items={data.trend || []} days={days} onDaysChange={setDays} loading={loading} /><Panel eyebrow="Needs attention" title="Review queue" action={<ClipboardCheck className="text-slate-400" size={20} />}><div className="divide-y divide-slate-100">{queueCards.map(({ key, label, path, icon: Icon }) => <Link key={key} to={path} className="flex items-center justify-between gap-3 py-3 transition hover:text-indigo-700"><span className="flex items-center gap-3 text-sm text-slate-600"><span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 text-slate-500"><Icon size={17} /></span>{label}</span><span className="flex items-center gap-2"><b className={`text-sm ${Number(stats[key] || 0) > 0 ? 'text-orange-700' : 'text-slate-900'}`}>{loading ? '—' : Number(stats[key] || 0)}</b><ArrowRight size={14} className="text-slate-300" /></span></Link>)}</div><Link to="/admin/event-approvals" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-indigo-700 hover:text-indigo-900">Open approvals <ArrowRight size={14} /></Link></Panel></div>

    <div className="grid gap-6 xl:grid-cols-2"><Panel eyebrow="Student insights" title="Recently joined students" action={<Link to="/admin/students" className="text-xs font-semibold text-indigo-700 hover:underline">View all students</Link>}>{insights.recentStudents?.length ? <div className="divide-y divide-slate-100">{insights.recentStudents.map((student) => <div key={student._id} className="flex items-center gap-3 py-3"><span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">{student.avatar ? <img src={student.avatar} alt="" className="h-full w-full object-cover" /> : student.name?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{student.name || 'Student'}</p><p className="truncate text-xs text-slate-500">{[student.department, student.course, student.year].filter(Boolean).join(' · ') || 'Academic details not provided'}</p></div><time className="shrink-0 text-[10px] text-slate-400">{student.createdAt ? new Date(student.createdAt).toLocaleDateString() : ''}</time></div>)}</div> : <Empty>{loading ? 'Loading student records…' : 'No student profiles to show yet.'}</Empty>}{insights.departments?.length > 0 && <div className="mt-4 border-t border-slate-100 pt-4"><p className="mb-3 text-xs font-bold text-slate-600">Students by department</p><div className="flex flex-wrap gap-2">{insights.departments.map((item) => <span key={item._id} className="rounded-full bg-slate-50 px-3 py-1.5 text-xs text-slate-600">{item._id}<b className="ml-2 text-slate-900">{item.count}</b></span>)}</div></div>}</Panel>
      <Panel eyebrow="Campus calendar" title="Upcoming events" action={<Link to="/admin/events" className="text-xs font-semibold text-indigo-700 hover:underline">Manage events</Link>}>{insights.upcomingEvents?.length ? <><div className="mb-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">{Number(insights.totalRegistrations || 0).toLocaleString()} registrations across approved events</div><div className="divide-y divide-slate-100">{insights.upcomingEvents.map((event) => <div key={event._id} className="flex gap-3 py-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><CalendarClock size={18} /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{event.title}</p><p className="mt-1 truncate text-xs text-slate-500">{event.date}{event.time ? ` · ${event.time}` : ''} · {event.location}</p><p className="mt-1 text-[10px] text-slate-400">{event.organizer || 'Campus organizer'} · {event.attendees?.length || 0} registrations</p></div><span className="h-fit rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">{event.status || 'Approved'}</span></div>)}</div></> : <Empty>{loading ? 'Loading event records…' : 'No upcoming approved events.'}</Empty>}</Panel></div>

    <div className="grid gap-6 xl:grid-cols-[1.15fr_1fr]"><Panel eyebrow="Shared resources" title="Recently added resources" action={<Link to="/admin/resources" className="text-xs font-semibold text-indigo-700 hover:underline">Manage resources</Link>}>{insights.recentResources?.length ? <div className="divide-y divide-slate-100">{insights.recentResources.map((resource) => <div key={resource._id} className="flex items-center gap-3 py-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Package size={18} /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{resource.title}</p><p className="mt-1 truncate text-xs text-slate-500">{resource.category} · {resource.type} · {resource.owner}</p></div><time className="shrink-0 text-[10px] text-slate-400">{resource.createdAt ? new Date(resource.createdAt).toLocaleDateString() : ''}</time></div>)}</div> : <Empty>{loading ? 'Loading resources…' : 'No shared resources found.'}</Empty>}</Panel>
      <Panel eyebrow="Latest changes" title="Administrative activity" action={<Link to="/admin/audit-logs" className="text-xs font-semibold text-indigo-700 hover:underline">Full audit trail</Link>}>{data.recentActivity?.length ? <div className="space-y-2">{data.recentActivity.map((item) => <div key={item._id} className="flex gap-3 rounded-xl bg-slate-50 p-3"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-indigo-600"><Layers3 size={16} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{item.action}</p><p className="mt-0.5 truncate text-xs text-slate-500">{item.targetLabel || item.targetType}{item.details ? ` · ${item.details}` : ''}</p></div><time className="shrink-0 text-[10px] text-slate-400">{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}</time></div>)}</div> : <Empty>{loading ? 'Loading activity…' : 'No administrative actions recorded yet.'}</Empty>}</Panel></div>

    <Panel eyebrow="Shortcuts" title="Quick admin actions" className="p-5 sm:p-6"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{quickActions.map(([label, path, Icon]) => <Link key={path} to={path} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/50"><span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-indigo-700"><Icon size={17} /></span><span className="text-xs font-semibold text-slate-700">{label}</span><ArrowRight size={13} className="ml-auto text-slate-300" /></Link>)}</div></Panel>
    <p className="flex items-center gap-2 px-1 text-[11px] text-slate-400"><CheckCircle2 size={13} />Dashboard figures are read from CampusLoop records and refresh automatically.</p>
  </div>
}
