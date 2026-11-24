import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertCircle, ArrowRight, BookOpen, CalendarDays, Check, CheckCheck, ClipboardCheck, FileText, LoaderCircle, MapPin, MessageCircle, Plus, RefreshCw, Send, ShieldCheck, Trash2, Users, X } from 'lucide-react'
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

const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50'
const primaryButton = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#214d86] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#173b6b] disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50'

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
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${tone}`}>{value || '—'}</span>
}
function EmptyState({ icon: Icon = FileText, title = 'Nothing to review', detail = 'New items will appear here when students submit them.' }) { return <div className={`${panel} grid min-h-48 place-items-center p-8 text-center`}><div><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-50 text-slate-400"><Icon size={22} /></span><h3 className="mt-3 text-sm font-bold text-slate-800">{title}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{detail}</p></div></div> }
function LoadingPanel() { return <div className={`${panel} grid min-h-48 place-items-center text-sm text-slate-500`}><span className="inline-flex items-center gap-2"><LoaderCircle className="animate-spin" size={17} />Loading campus records…</span></div> }
function ActionButton({ children, onClick, tone = 'primary', disabled }) { return <button type="button" disabled={disabled} onClick={onClick} className={tone === 'primary' ? primaryButton : `${secondaryButton} ${tone === 'danger' ? 'hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700' : ''}`}>{children}</button> }
function Metric({ label, value, icon: Icon }) { return <div className={`${panel} p-4`}><div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{label}</span><Icon size={16} className="text-blue-700" /></div><p className="mt-2 text-2xl font-extrabold text-slate-900">{Number(value || 0).toLocaleString()}</p></div> }

function EventManagement() {
  const loader = useCallback(() => getAdminEvents({ status: 'All' }), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader)
  const [form, setForm] = useState({ title: '', category: 'Campus', date: '', time: '', location: '', description: '', capacity: 100 })
  const [saving, setSaving] = useState(false)
  const events = data?.events || []
  const submit = async (event) => {
    event.preventDefault(); setSaving(true)
    try { await createAdminEvent(form); setForm({ title: '', category: 'Campus', date: '', time: '', location: '', description: '', capacity: 100 }); toast.success('Official event published to students.'); await refresh(true) }
    catch (requestError) { toast.error(requestError.response?.data?.message || 'Event could not be published.') }
    finally { setSaving(false) }
  }
  const remove = async (item) => { if (!window.confirm(`Delete “${item.title}”?`)) return; try { await deleteAdminEvent(item._id); toast.success('Event removed.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Event could not be removed.') } }
  return <div className="space-y-6"><PageHeader title="Event management" description="Publish official campus activities and manage student event proposals." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><form onSubmit={submit} className={`${panel} grid gap-3 p-5 md:grid-cols-2 xl:grid-cols-3`}><div className="md:col-span-2 xl:col-span-3"><h2 className="text-sm font-bold text-slate-900">Publish an official event</h2><p className="mt-1 text-xs text-slate-500">Official events appear immediately in the student events page.</p></div><input className={field} placeholder="Event title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /><input className={field} placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /><input className={field} type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /><input className={field} type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /><input className={field} placeholder="Campus location" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /><input className={field} type="number" min="1" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /><textarea className={`${field} md:col-span-2 xl:col-span-3`} placeholder="Event description" required rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /><div className="md:col-span-2 xl:col-span-3"><ActionButton disabled={saving}>{saving ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />}Publish event</ActionButton></div></form><section className={`${panel} overflow-hidden`}><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-bold text-slate-900">Campus calendar</h2><p className="mt-1 text-xs text-slate-500">{events.length} event records</p></div><CalendarDays size={18} className="text-slate-400" /></div>{loading && !data ? <LoadingPanel /> : events.length ? <div className="divide-y divide-slate-100">{events.map((item) => <article key={item._id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{item.title}</h3><Status value={item.status} /></div><p className="mt-1 text-xs text-slate-500">{item.date} · {item.time} · {item.location} · {item.attendees?.length || 0}/{item.capacity} registered</p><p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.description}</p></div><ActionButton tone="danger" onClick={() => remove(item)}><Trash2 size={14} />Delete</ActionButton></article>)}</div> : <div className="p-8"><EmptyState icon={CalendarDays} title="No campus events yet" detail="Publish the first official campus event using the form above." /></div>}</section></div>
}

function ApprovalCard({ title, label, description, meta, onApprove, onReject, busy }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="text-[10px] font-extrabold uppercase tracking-[.15em] text-indigo-600">{label}</span><h3 className="mt-1 text-base font-bold text-slate-900">{title}</h3></div><Status value="Pending" /></div><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{description || 'No additional details provided.'}</p><p className="mt-3 text-xs text-slate-400">{meta}</p><div className="mt-4 flex gap-2"><ActionButton disabled={busy} onClick={onApprove}><Check size={14} />Approve</ActionButton><ActionButton disabled={busy} tone="danger" onClick={onReject}><X size={14} />Decline</ActionButton></div></article>
}

function EventApprovals() {
  const loader = useCallback(() => getAdminApprovals(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 15000)
  const [busyId, setBusyId] = useState('')
  const queues = data?.approvals || { events: [], bookings: [], resourceRequests: [], permissions: [] }
  const decide = async (kind, item, status, action) => { setBusyId(item._id); try { await action(item._id, status); toast.success(`Request ${status.toLowerCase()}.`); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Request could not be updated.') } finally { setBusyId('') } }
  const cards = [
    ...queues.events.map((item) => ({ key: `event-${item._id}`, item, label: 'Event proposal', title: item.title, description: item.description, meta: `${item.organizer || 'Student organizer'} · ${item.date} at ${item.time} · ${item.location}`, act: (id, status) => reviewAdminEvent(id, status) })),
    ...queues.bookings.map((item) => ({ key: `booking-${item._id}`, item, label: 'Facility booking', title: `${item.facility} · ${item.date} ${item.time}`, description: item.purpose, meta: `${item.requester?.name || 'Student'}${item.requester?.department ? ` · ${item.requester.department}` : ''}`, act: (id, status) => reviewAdminBooking(id, status) })),
    ...queues.resourceRequests.map((item) => ({ key: `resource-${item._id}`, item, label: 'Resource request', title: item.resourceId?.title || 'Shared resource', description: item.message, meta: `Requested by ${item.requesterName || 'student'}`, act: (id, status) => reviewAdminResourceRequest(id, status) })),
    ...queues.permissions.map((item) => ({ key: `permission-${item._id}`, item, label: 'Campus permission', title: item.permissionType, description: item.reason, meta: `${item.requesterName || 'Student'} · ${item.requestedDate || 'Date not specified'}`, act: (id, status) => reviewAdminPermission(id, status) })),
  ]
  return <div className="space-y-6"><PageHeader title="Approvals desk" description="Review event proposals, facility bookings and resource access requests." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><div className="grid gap-3 sm:grid-cols-4"><Metric label="Event proposals" value={queues.events.length} icon={CalendarDays} /><Metric label="Facility bookings" value={queues.bookings.length} icon={ClipboardCheck} /><Metric label="Resource requests" value={queues.resourceRequests.length} icon={BookOpen} /><Metric label="Other permissions" value={queues.permissions.length} icon={ShieldCheck} /></div>{loading && !data ? <LoadingPanel /> : cards.length ? <div className="grid gap-4 xl:grid-cols-2">{cards.map((card) => <ApprovalCard key={card.key} {...card} busy={busyId === card.item._id} onApprove={() => decide(card.label, card.item, 'Approved', card.act)} onReject={() => decide(card.label, card.item, 'Rejected', card.act)} />)}</div> : <EmptyState icon={CheckCheck} title="All caught up" detail="New event and campus service requests will appear here for review." />}</div>
}

function PermissionRequests() {
  const loader = useCallback(() => getAdminApprovals(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 15000)
  const queues = data?.approvals || { bookings: [], resourceRequests: [], permissions: [] }
  const rows = [
    ...queues.bookings.map((item) => ({ id: item._id, kind: 'Facility booking', subject: item.facility, requester: item.requester?.name || 'Student', detail: `${item.date} · ${item.time}${item.purpose ? ` · ${item.purpose}` : ''}`, status: item.status, act: reviewAdminBooking })),
    ...queues.resourceRequests.map((item) => ({ id: item._id, kind: 'Resource access', subject: item.resourceId?.title || 'Resource request', requester: item.requesterName, detail: item.message || 'Shared resource request', status: item.status, act: reviewAdminResourceRequest })),
    ...queues.permissions.map((item) => ({ id: item._id, kind: item.permissionType, subject: item.permissionType, requester: item.requesterName, detail: `${item.reason}${item.requestedDate ? ` · ${item.requestedDate}` : ''}`, status: item.status, act: reviewAdminPermission })),
  ]
  const decide = async (row, status) => { try { await row.act(row.id, status); toast.success(`Request ${status.toLowerCase()}.`); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Request could not be updated.') } }
  return <div className="space-y-6"><PageHeader title="Campus permissions" description="Approve facility bookings and student requests that need campus authorization." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><div className={`${panel} overflow-hidden`}><div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-bold text-slate-900">Requests awaiting review</h2><p className="mt-1 text-xs text-slate-500">{rows.length} requests need a decision</p></div>{loading && !data ? <LoadingPanel /> : rows.length ? <div className="divide-y divide-slate-100">{rows.map((row) => <article key={row.id} className="grid gap-3 p-5 lg:grid-cols-[1fr_auto] lg:items-center"><div><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">{row.kind}</span><Status value={row.status} /></div><h3 className="mt-1 font-bold text-slate-900">{row.subject}</h3><p className="mt-1 text-sm text-slate-600">{row.detail}</p><p className="mt-2 text-xs text-slate-400">Requested by {row.requester}</p></div>{row.status === 'Pending' && <div className="flex gap-2"><ActionButton onClick={() => decide(row, 'Approved')}><Check size={14} />Approve</ActionButton><ActionButton tone="danger" onClick={() => decide(row, 'Rejected')}><X size={14} />Decline</ActionButton></div>}</article>)}</div> : <div className="p-5"><EmptyState icon={ClipboardCheck} title="No permission requests" /></div>}</div></div>
}

function LostAndFoundManagement() {
  const loader = useCallback(() => getAdminLostFound(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader)
  const items = data?.items || []
  const update = async (item, status) => { try { await updateAdminLostFound(item._id, status); toast.success(`Listing marked ${status.toLowerCase()}.`); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Listing could not be updated.') } }
  const remove = async (item) => { if (!window.confirm(`Remove “${item.title}”?`)) return; try { await deleteAdminLostFound(item._id); toast.success('Listing removed.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Listing could not be removed.') } }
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
                    <p className="text-xs text-slate-500">{post.author} · {post.department} · {post.createdAt ? new Date(post.createdAt).toLocaleString() : ''}</p>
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
  const remove = async (group) => { if (!window.confirm(`Remove study group “${group.name}”?`)) return; try { await deleteAdminStudyGroup(group._id); toast.success('Study group removed.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Study group could not be removed.') } }
  return <div className="space-y-6"><PageHeader title="Study groups" description="Review student-led learning groups and remove inactive or unsuitable listings." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner>{loading && !data ? <LoadingPanel /> : groups.length ? <div className="grid gap-4 lg:grid-cols-2">{groups.map((group) => <article key={group._id} className={`${panel} p-5`}><div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><Users size={19} /></span><ActionButton tone="danger" onClick={() => remove(group)}><Trash2 size={14} />Remove</ActionButton></div><h2 className="mt-4 text-lg font-bold text-slate-900">{group.name}</h2><p className="mt-1 text-xs font-semibold text-indigo-700">{group.subject} · {group.level}</p><p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{group.description}</p><div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500"><span>{group.members?.length || 0}/{group.capacity} members</span><span>{group.schedule} · {group.time}</span><span>{group.location}</span></div></article>)}</div> : <EmptyState icon={Users} title="No active study groups" />}</div>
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
  return <div className="space-y-6"><PageHeader title="Reports & analytics" description="Use live campus data to understand participation and follow up on student reports." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner>{loading && !data ? <LoadingPanel /> : <><div className="grid gap-4 lg:grid-cols-2"><BarList title="Students by department" items={analytics.departments} /><BarList title="Events by category" items={analytics.eventCategories} /><BarList title="Resources by category" items={analytics.resourceCategories} /><BarList title="Campus posts by category" items={analytics.postCategories} /><section className={`${panel} p-5 lg:col-span-2`}><h2 className="text-sm font-bold text-slate-900">Student registrations · last six months</h2><div className="mt-5 flex h-48 items-end gap-3 border-b border-slate-100 pb-2">{(analytics.monthlyUsers || []).map((item) => { const max = Math.max(1, ...analytics.monthlyUsers.map((entry) => entry.count)); return <div key={item._id} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div title={`${item.count} students`} className="w-full max-w-12 rounded-t-lg bg-blue-600 transition-all" style={{ height: `${Math.max(4, (item.count / max) * 100)}%` }} /><span className="text-[10px] text-slate-500">{item._id}</span></div> })}</div>{!analytics.monthlyUsers?.length && <p className="mt-4 text-xs text-slate-400">Registration trends will appear as student profiles are added.</p>}</section></div><section className={`${panel} overflow-hidden`}><div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-bold text-slate-900">Student reports</h2><p className="mt-1 text-xs text-slate-500">Review submitted concerns and record their status.</p></div>{reports.length ? <div className="divide-y divide-slate-100">{reports.map((report) => <article key={report._id} className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Status value={report.status} /><span className="text-[10px] uppercase tracking-wider text-indigo-600">{report.category}</span></div><h3 className="mt-2 font-bold text-slate-900">{report.subject}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{report.description}</p><p className="mt-2 text-xs text-slate-400">{report.reporterName} · {new Date(report.createdAt).toLocaleString()}</p></div><div className="flex flex-wrap gap-2">{report.status === 'Open' && <ActionButton onClick={() => updateReport(report, 'In review')}>Mark in review</ActionButton>}{report.status !== 'Resolved' && report.status !== 'Dismissed' && <ActionButton onClick={() => updateReport(report, 'Resolved')}><Check size={14} />Resolve</ActionButton>}{report.status !== 'Dismissed' && <ActionButton tone="danger" onClick={() => updateReport(report, 'Dismissed')}>Dismiss</ActionButton>}</div></article>)}</div> : <div className="p-5"><EmptyState icon={FileText} title="No student reports" detail="When reports are submitted, they will appear here for follow-up." /></div>}</section></>}</div>
}

function AuditLogs() {
  const loader = useCallback(() => getAdminAuditLogs(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 20000)
  const logs = data?.logs || []
  return <div className="space-y-6"><PageHeader title="Audit history" description="A traceable record of actions taken in the CampusLoop administration portal." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner>{loading && !data ? <LoadingPanel /> : logs.length ? <section className={`${panel} overflow-hidden`}><div className="hidden grid-cols-[1.3fr_1fr_1.2fr_1fr] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:grid"><span>Action</span><span>Area</span><span>Record</span><span>Time</span></div><div className="divide-y divide-slate-100">{logs.map((log) => <div key={log._id} className="grid gap-1 px-5 py-4 text-sm sm:grid-cols-[1.3fr_1fr_1.2fr_1fr] sm:items-center sm:gap-4"><span className="font-semibold text-slate-800">{log.action}</span><span className="text-xs text-slate-500">{log.targetType}</span><span className="truncate text-xs text-slate-600">{log.targetLabel || log.targetId || '—'}</span><time className="text-xs text-slate-400">{new Date(log.createdAt).toLocaleString()}</time></div>)}</div></section> : <EmptyState icon={ShieldCheck} title="No admin actions recorded yet" detail="Approval and moderation actions will appear in this audit history." />}</div>
}

function AdminNotifications() {
  const loader = useCallback(() => getAdminAnnouncements(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 20000)
  const [form, setForm] = useState({ title: '', message: '', category: 'Campus update', audience: 'Everyone' })
  const [saving, setSaving] = useState(false)
  const announcements = data?.announcements || []
  const submit = async (event) => { event.preventDefault(); setSaving(true); try { const result = await createAdminAnnouncement(form); toast.success(`Announcement posted to ${result.notifiedStudents || 0} student account(s).`); setForm({ title: '', message: '', category: 'Campus update', audience: 'Everyone' }); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Announcement could not be sent.') } finally { setSaving(false) } }
  const remove = async (item) => { if (!window.confirm(`Delete “${item.title}”?`)) return; try { await deleteAdminAnnouncement(item._id); toast.success('Announcement deleted.'); await refresh(true) } catch (requestError) { toast.error(requestError.response?.data?.message || 'Announcement could not be deleted.') } }
  return <div className="space-y-6"><PageHeader title="Announcements" description="Publish official campus notices to the student feed and notification inbox." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><form onSubmit={submit} className={`${panel} grid gap-3 p-5 md:grid-cols-2`}><div className="md:col-span-2"><h2 className="text-sm font-bold text-slate-900">New campus announcement</h2><p className="mt-1 text-xs text-slate-500">Publishing creates a feed post and an in-app notification for students.</p></div><input required className={field} placeholder="Announcement title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /><select className={field} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Campus update</option><option>Academic notice</option><option>Urgent information</option><option>Student services</option></select><select className={field} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}><option>Everyone</option><option>Students</option></select><textarea required rows="4" className={`${field} md:col-span-2`} placeholder="Write the official notice…" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /><div className="md:col-span-2"><ActionButton disabled={saving}>{saving ? <LoaderCircle size={14} className="animate-spin" /> : <Send size={14} />}Publish announcement</ActionButton></div></form><section className={`${panel} overflow-hidden`}><div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-bold text-slate-900">Published notices</h2></div>{loading && !data ? <LoadingPanel /> : announcements.length ? <div className="divide-y divide-slate-100">{announcements.map((item) => <article key={item._id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row"><div><div className="flex flex-wrap items-center gap-2"><Status value={item.category} /><span className="text-[10px] text-slate-400">{item.audience}</span></div><h3 className="mt-2 font-bold text-slate-900">{item.title}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.message}</p><p className="mt-2 text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</p></div><ActionButton tone="danger" onClick={() => remove(item)}><Trash2 size={14} />Delete</ActionButton></article>)}</div> : <div className="p-5"><EmptyState icon={MessageCircle} title="No announcements yet" /></div>}</section></div>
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
    <aside className="border-b border-slate-100 lg:border-b-0 lg:border-r"><div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h2 className="text-sm font-bold text-slate-900">Inbox</h2><p className="mt-1 text-[11px] text-slate-400">{conversations.length} conversations</p></div><button type="button" className={secondaryButton} onClick={startNew}><Plus size={14} />New</button></div><div className="max-h-[420px] overflow-y-auto">{conversations.map(({ student, lastMessage }) => <button key={student.clerkId} type="button" onClick={() => loadConversation(student)} className={`w-full border-b border-slate-50 p-4 text-left transition hover:bg-blue-50/60 ${selected?.clerkId === student.clerkId ? 'bg-blue-50' : ''}`}><span className="block truncate text-sm font-bold text-slate-800">{student.name}</span><span className="mt-1 block truncate text-xs text-slate-500">{lastMessage?.text}</span><span className="mt-1 block text-[10px] text-slate-400">{student.department || student.email || ''}</span></button>)}{!conversations.length && <p className="p-5 text-xs leading-5 text-slate-400">No student messages yet. Start a conversation from the New button.</p>}</div>{students.length > 0 && <div className="border-t border-slate-100 p-3"><input className={field} placeholder="Find a student…" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} /><div className="mt-2 max-h-40 overflow-auto">{filteredStudents.slice(0, 8).map((student) => <button key={student._id} type="button" onClick={() => { loadConversation({ clerkId: student.clerkId, name: student.name, email: student.email, department: student.department }); setStudents([]) }} className="block w-full rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50"><b className="text-slate-700">{student.name}</b><span className="ml-2 text-slate-400">{student.email}</span></button>)}</div></div>}</aside>
    <div className="flex min-h-[460px] flex-col">{selected ? <><div className="border-b border-slate-100 p-4"><p className="font-bold text-slate-900">{selected.name}</p><p className="mt-1 text-xs text-slate-500">{selected.email || selected.department || 'CampusLoop student'}</p></div><div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4">{messages.map((message) => <div key={message.id} className={`flex ${message.sender === 'admin' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${message.sender === 'admin' ? 'bg-[#214d86] text-white' : 'border border-slate-200 bg-white text-slate-700'}`}><p className="whitespace-pre-wrap">{message.text}</p><time className={`mt-1 block text-[10px] ${message.sender === 'admin' ? 'text-blue-100' : 'text-slate-400'}`}>{new Date(message.time).toLocaleString()}</time></div></div>)}{!messages.length && <p className="pt-10 text-center text-xs text-slate-400">Start the conversation with a helpful response.</p>}</div><form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-3"><input className={field} placeholder="Write a message…" value={text} onChange={(e) => setText(e.target.value)} /><button className={primaryButton} disabled={sending || !text.trim()} aria-label="Send message">{sending ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}</button></form></> : <div className="grid flex-1 place-items-center p-8 text-center"><div><MessageCircle className="mx-auto text-slate-300" size={32} /><h3 className="mt-3 text-sm font-bold text-slate-700">Choose a conversation</h3><p className="mt-1 text-xs text-slate-400">Select a student or start a new message.</p><button type="button" onClick={startNew} className={`${primaryButton} mt-4`}><Plus size={14} />Find student</button></div></div>}</div>
  </section></div>
}

function AdminSettings() {
  const loader = useCallback(() => getAdminSession(), [])
  const { data, loading, error, updatedAt, refresh } = useAdminQuery(loader, 60000)
  const admin = data?.admin
  return <div className="space-y-6"><PageHeader title="Administration settings" description="Review your administrator profile and security settings." updatedAt={updatedAt} onRefresh={refresh} refreshing={loading} /><ErrorBanner>{error}</ErrorBanner><div className="grid gap-5 lg:grid-cols-2"><section className={`${panel} p-6`}><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><ShieldCheck size={20} /></span><div><h2 className="font-bold text-slate-900">Administrator account</h2><p className="text-xs text-slate-500">Campus operations access</p></div></div><dl className="mt-6 divide-y divide-slate-100 text-sm"><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Display name</dt><dd className="font-semibold text-slate-800">{admin?.name || 'CampusLoop Admin'}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Admin email</dt><dd className="font-semibold text-slate-800">{admin?.email || '—'}</dd></div><div className="flex justify-between gap-4 py-3"><dt className="text-slate-500">Session duration</dt><dd className="font-semibold text-slate-800">8 hours</dd></div></dl></section><section className={`${panel} p-6`}><h2 className="font-bold text-slate-900">Access and data</h2><p className="mt-2 text-sm leading-6 text-slate-500">The admin session is issued by the CampusLoop backend in a secure, HTTP-only cookie. Student accounts continue to use Clerk. Administrative actions are recorded in the audit history.</p><div className="mt-5 space-y-3"><div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"><ShieldCheck size={16} />Admin API protection is active</div><div className="flex items-center gap-3 rounded-xl bg-blue-50 p-3 text-xs font-semibold text-blue-800"><Activity size={16} />Management lists refresh automatically</div><button type="button" onClick={() => window.location.assign('/admin/audit-logs')} className={secondaryButton}>View audit history <ArrowRight size={14} /></button></div></section></div></div>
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
