import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CalendarClock, ClipboardCheck, GraduationCap, Layers3, MessageSquareText, Package, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getAdminDashboard } from '../../services/adminApi'
import AdminLiveBadge from '../../components/admin/AdminLiveBadge'
import AdminTrendChart from '../../components/admin/AdminTrendChart'
import useAdminPolling from '../../hooks/useAdminPolling'

const statCards = [
  { key: 'students', label: 'Students', note: 'Registered campus accounts', icon: Users, color: 'text-blue-700 bg-blue-50' },
  { key: 'events', label: 'Campus events', note: 'Published and submitted', icon: CalendarClock, color: 'text-emerald-700 bg-emerald-50' },
  { key: 'resources', label: 'Shared resources', note: 'Available in the directory', icon: Package, color: 'text-violet-700 bg-violet-50' },
  { key: 'posts', label: 'Community posts', note: 'Campus feed activity', icon: MessageSquareText, color: 'text-amber-700 bg-amber-50' },
]

const queueCards = [
  { key: 'pendingEvents', label: 'Event proposals', path: '/admin/event-approvals', icon: CalendarClock },
  { key: 'pendingBookings', label: 'Facility bookings', path: '/admin/permissions', icon: ClipboardCheck },
  { key: 'pendingResourceRequests', label: 'Resource requests', path: '/admin/permissions', icon: Package },
  { key: 'pendingPermissions', label: 'Campus permissions', path: '/admin/permissions', icon: ShieldCheck },
  { key: 'openReports', label: 'Open reports', path: '/admin/reports', icon: ShieldCheck },
]

export default function AdminDashboard() {
  const [data, setData] = useState({ stats: {}, trend: [], recentActivity: [] })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const result = await getAdminDashboard()
      setData(result)
      setUpdatedAt(new Date())
      setError('')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Campus overview could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])
  useAdminPolling(refresh, 20000)

  const stats = data.stats || {}
  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl bg-[linear-gradient(115deg,#13284a,#234f98_64%,#4169ad)] p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-blue-100"><ShieldCheck size={13} /> Campus operations centre</div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">Good day, Administrator</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-50/85">Review campus activity, respond to requests and keep student services moving from one place.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <AdminLiveBadge updatedAt={updatedAt} />
            <button type="button" onClick={refresh} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh data</button>
          </div>
        </div>
      </section>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ key, label, note, icon: Icon, color }) => (
          <article key={key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{loading ? '—' : Number(stats[key] || 0).toLocaleString()}</p></div><span className={`grid h-11 w-11 place-items-center rounded-xl ${color}`}><Icon size={21} /></span></div>
            <p className="mt-3 text-xs text-slate-400">{note}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <AdminTrendChart items={data.trend || []} />
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-600">Needs attention</p><h2 className="mt-1 text-lg font-bold text-slate-900">Review queue</h2></div><ClipboardCheck className="text-slate-400" size={20} /></div>
          <div className="mt-4 divide-y divide-slate-100">
            {queueCards.map(({ key, label, path, icon: Icon }) => <Link key={key} to={path} className="flex items-center justify-between gap-3 py-3 transition hover:text-indigo-700"><span className="flex items-center gap-3 text-sm text-slate-600"><span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 text-slate-500"><Icon size={17} /></span>{label}</span><span className="flex items-center gap-2"><b className="text-sm text-slate-900">{Number(stats[key] || 0)}</b><ArrowRight size={14} className="text-slate-300" /></span></Link>)}
          </div>
          <Link to="/admin/event-approvals" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-indigo-700 hover:text-indigo-900">Open approvals <ArrowRight size={14} /></Link>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-600">Latest changes</p><h2 className="mt-1 text-lg font-bold text-slate-900">Administration activity</h2></div><Link to="/admin/audit-logs" className="text-xs font-semibold text-indigo-700 hover:underline">Full audit trail</Link></div>
          <div className="mt-4 space-y-3">
            {(data.recentActivity || []).length ? data.recentActivity.map((item) => <div key={item._id} className="flex gap-3 rounded-xl bg-slate-50 p-3"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-indigo-600"><Layers3 size={16} /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{item.action}</p><p className="mt-0.5 truncate text-xs text-slate-500">{item.targetLabel || item.targetType}{item.details ? ` · ${item.details}` : ''}</p></div><time className="shrink-0 text-[10px] text-slate-400">{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}</time></div>) : <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">Admin changes will appear here as actions are recorded.</div>}
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-600">Quick actions</p><h2 className="mt-1 text-lg font-bold text-slate-900">Campus tools</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <Link to="/admin/events" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/40"><CalendarClock className="text-indigo-600" size={18} /><span><b className="block text-sm text-slate-800">Publish an event</b><small className="text-xs text-slate-500">Add an official campus activity</small></span></Link>
            <Link to="/admin/notifications" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/40"><MessageSquareText className="text-indigo-600" size={18} /><span><b className="block text-sm text-slate-800">Post an announcement</b><small className="text-xs text-slate-500">Reach students across campus</small></span></Link>
            <Link to="/admin/students" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/40"><GraduationCap className="text-indigo-600" size={18} /><span><b className="block text-sm text-slate-800">Find a student</b><small className="text-xs text-slate-500">Open the student directory</small></span></Link>
          </div>
        </section>
      </div>
    </div>
  )
}
