import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@clerk/react'
import { ArrowDownLeft, ArrowUpRight, Check, CheckCheck, Clock3, ExternalLink, History, LoaderCircle, MessageCircle, Package, RefreshCw, Search, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { getMyResourceRequests, updateResourceRequestStatus } from '../services/api'

const filters = ['All', 'Pending', 'Approved', 'Rejected', 'Cancelled', 'Borrowed', 'Return Requested', 'Returned', 'Completed']
const statusStyles = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200', Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-slate-200', Borrowed: 'bg-blue-50 text-blue-700 ring-blue-200', 'Return Requested': 'bg-orange-50 text-orange-700 ring-orange-200', Returned: 'bg-violet-50 text-violet-700 ring-violet-200', Completed: 'bg-teal-50 text-teal-700 ring-teal-200',
}
const dateLabel = (date, options = { dateStyle: 'medium' }) => date ? new Date(date).toLocaleDateString('en-IN', options) : '—'
const dateTimeLabel = (date) => date ? new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export default function MyRequests() {
  const { getToken } = useAuth()
  const [activeTab, setActiveTab] = useState('received')
  const [sentRequests, setSentRequests] = useState([])
  const [receivedRequests, setReceivedRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sort, setSort] = useState('newest')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const loadRequests = useCallback(async (quiet = false) => {
    try {
      if (quiet) setRefreshing(true)
      else setLoading(true)
      const token = await getToken()
      if (!token) { toast.error('Please sign in again.'); return }
      const response = await getMyResourceRequests(token)
      if (response.success) {
        setSentRequests(response.sentRequests || [])
        setReceivedRequests(response.receivedRequests || [])
      }
    } catch (error) {
      console.error('Error loading requests:', error)
      toast.error(error.response?.data?.message || 'Unable to load requests.')
    } finally { setLoading(false); setRefreshing(false) }
  }, [getToken])

  useEffect(() => { loadRequests() }, [loadRequests])

  const allRequests = useMemo(() => {
    const rows = new Map()
    const combined = [...sentRequests.map((request) => ({ ...request, direction: 'sent' })), ...receivedRequests.map((request) => ({ ...request, direction: 'received' }))]
    combined.forEach((request) => rows.set(request._id, request))
    return [...rows.values()]
  }, [sentRequests, receivedRequests])
  const pendingCount = allRequests.filter((request) => request.status === 'Pending').length
  const acceptedCount = allRequests.filter((request) => request.status === 'Approved').length
  const completedCount = allRequests.filter((request) => ['Returned', 'Completed'].includes(request.status)).length
  const categories = useMemo(() => [...new Set(allRequests.map((request) => request.resourceId?.category).filter(Boolean))], [allRequests])
  const visibleRequests = useMemo(() => {
    let list = activeTab === 'received' ? receivedRequests : activeTab === 'sent' ? sentRequests : activeTab === 'history' ? allRequests.filter((request) => ['Rejected', 'Cancelled', 'Returned', 'Completed'].includes(request.status)) : allRequests
    const needle = search.trim().toLowerCase()
    list = list.filter((request) => {
      const resource = request.resourceId || {}
      const other = activeTab === 'received' ? request.requesterProfile?.name || request.requesterName : request.ownerProfile?.name || request.ownerName
      const matchesText = !needle || [resource.title, request._id, other, request.message].some((value) => String(value || '').toLowerCase().includes(needle))
      const requestDate = request.createdAt ? new Date(request.createdAt).toISOString().slice(0, 10) : ''
      return matchesText && (statusFilter === 'All' || request.status === statusFilter) && (typeFilter === 'All' || (request.requestType || resource.type) === typeFilter) && (categoryFilter === 'All' || resource.category === categoryFilter) && (!dateFrom || requestDate >= dateFrom) && (!dateTo || requestDate <= dateTo)
    })
    return list.sort((a, b) => sort === 'oldest' ? new Date(a.createdAt) - new Date(b.createdAt) : sort === 'updated' ? new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt) : new Date(b.createdAt) - new Date(a.createdAt))
  }, [activeTab, receivedRequests, sentRequests, allRequests, search, statusFilter, typeFilter, categoryFilter, sort, dateFrom, dateTo])

  async function handleStatusUpdate(request, status) {
    try {
      setUpdatingId(request._id)
      const token = await getToken()
      if (!token) { toast.error('Please sign in again.'); return }
      let extra = {}
      if (status === 'Approved' && ['Borrow', 'For Borrowing'].includes(request.requestType || request.resourceId?.type)) {
        const answer = window.prompt('How many days should the student borrow this resource? (1–365)', String(request.durationDays || 7))
        if (answer === null) return
        const durationDays = Number(answer)
        if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) { toast.error('Enter a borrowing duration from 1 to 365 days.'); return }
        extra = { durationDays }
      }
      const response = await updateResourceRequestStatus(request._id, status, token, extra)
      if (response.success) { toast.success(status === 'Approved' ? 'Request accepted.' : `Request ${status.toLowerCase()}.`); await loadRequests(true); setSelectedRequest(null) }
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to update request.') }
    finally { setUpdatingId(null) }
  }

  function clearFilters() { setSearch(''); setStatusFilter('All'); setTypeFilter('All'); setCategoryFilter('All'); setSort('newest'); setDateFrom(''); setDateTo('') }
  function jumpTo(status, tab = 'all') { setActiveTab(tab); setStatusFilter(status) }

  function RequestCard({ request }) {
    const resource = request.resourceId || {}
    const isReceived = request.direction === 'received' || activeTab === 'received'
    const person = isReceived ? request.requesterProfile : request.ownerProfile
    const personName = person?.name || (isReceived ? request.requesterName : request.ownerName) || 'Student'
    const image = resource.images?.[0]?.url
    const isOverdue = request.expectedReturnAt && new Date(request.expectedReturnAt) < new Date() && ['Borrowed', 'Return Requested'].includes(request.status)
    const canAct = !updatingId
    return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-indigo-50 to-violet-100 sm:h-24 sm:w-28">{image ? <img src={image} alt={resource.title || 'Resource'} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-indigo-300"><Package size={30} /></div>}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${statusStyles[request.status] || statusStyles.Pending}`}>{request.status === 'Approved' ? 'Accepted' : request.status}</span>{isOverdue && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">Overdue</span>}<span className="text-xs text-slate-400">{dateLabel(request.createdAt)}</span></div>
          <h2 className="mt-2 truncate text-lg font-bold text-slate-900">{resource.title || 'Resource no longer available'}</h2>
          <p className="mt-1 text-sm text-slate-500">{resource.category || 'Resource'}{request.requestType || resource.type ? ` · ${request.requestType || resource.type}` : ''}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500"><span className="inline-flex items-center gap-2">{person?.avatar ? <img src={person.avatar} alt="" className="h-6 w-6 rounded-full object-cover" /> : <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">{personName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span>}<span>{isReceived ? 'Requested by' : 'Owner'} <strong className="font-semibold text-slate-700">{personName}</strong></span></span><span>{request.durationDays ? `${request.durationDays} day${request.durationDays === 1 ? '' : 's'}` : 'Duration not set'}{request.expectedReturnAt ? ` · due ${dateLabel(request.expectedReturnAt)}` : ''}</span></div>
          {request.message && <p className="mt-3 line-clamp-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">“{request.message}”</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
        <button type="button" onClick={() => setSelectedRequest(request)} className="rounded-lg px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50">View details</button>
        <div className="flex flex-wrap gap-2">
          <Link to={`/messages?to=${encodeURIComponent(person?.clerkId || (isReceived ? request.requesterClerkId : request.ownerClerkId))}&name=${encodeURIComponent(personName)}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-200 hover:text-indigo-700"><MessageCircle size={14} />Contact</Link>
          {!isReceived && request.status === 'Pending' && <button disabled={!canAct} onClick={() => handleStatusUpdate(request, 'Cancelled')} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-50">Cancel request</button>}
          {isReceived && request.status === 'Pending' && <><button disabled={!canAct} onClick={() => handleStatusUpdate(request, 'Rejected')} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-50">Reject</button><button disabled={!canAct} onClick={() => handleStatusUpdate(request, 'Approved')} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{updatingId === request._id ? 'Saving…' : 'Accept request'}</button></>}
          {isReceived && request.status === 'Approved' && <button disabled={!canAct} onClick={() => handleStatusUpdate(request, 'Borrowed')} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Mark picked up</button>}
          {!isReceived && request.status === 'Borrowed' && <button disabled={!canAct} onClick={() => handleStatusUpdate(request, 'Return Requested')} className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Request return</button>}
          {isReceived && request.status === 'Return Requested' && <button disabled={!canAct} onClick={() => handleStatusUpdate(request, 'Returned')} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Confirm return</button>}
          {request.status === 'Returned' && <button disabled={!canAct} onClick={() => handleStatusUpdate(request, 'Completed')} className="rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Complete request</button>}
          {!isReceived && resource._id && <Link to={`/resources?resource=${encodeURIComponent(resource._id)}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><ExternalLink size={13} />Resource</Link>}
        </div>
      </div>
    </article>
  }

  const stats = [
    { label: 'Total requests', value: allRequests.length, icon: Package, onClick: () => jumpTo('All', 'all'), color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Received', value: receivedRequests.length, icon: ArrowDownLeft, onClick: () => jumpTo('All', 'received'), color: 'text-blue-700 bg-blue-50' },
    { label: 'Sent', value: sentRequests.length, icon: ArrowUpRight, onClick: () => jumpTo('All', 'sent'), color: 'text-violet-700 bg-violet-50' },
    { label: 'Pending', value: pendingCount, icon: Clock3, onClick: () => jumpTo('Pending', 'all'), color: 'text-amber-700 bg-amber-50' },
    { label: 'Accepted', value: acceptedCount, icon: Check, onClick: () => jumpTo('Approved', 'all'), color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Completed', value: completedCount, icon: CheckCheck, onClick: () => { setActiveTab('history'); setStatusFilter('All') }, color: 'text-teal-700 bg-teal-50' },
  ]
  const noRequests = activeTab === 'received' ? 'No requests received yet. When students request your resources, they will appear here.' : activeTab === 'sent' ? "You haven't sent any resource requests yet. Explore Resource Exchange to discover useful resources." : activeTab === 'all' ? 'Your sent and received resource requests will appear here.' : 'Your completed and older resource requests will appear here.'

  return <div className="mx-auto max-w-7xl space-y-6 pb-8">
    <header className="flex flex-col justify-between gap-4 rounded-3xl border border-indigo-100 bg-gradient-to-br from-white via-white to-indigo-50 p-5 shadow-sm sm:flex-row sm:items-center sm:p-7"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Resource exchange</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">My Requests</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Keep track of what you’ve requested, manage requests for your listings, and follow each handoff through completion.</p></div><div className="flex gap-2"><button type="button" onClick={() => loadRequests(true)} disabled={refreshing || loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50"><RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />Refresh</button><Link to="/resources" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"><Package size={15} />Explore resources</Link></div></header>

    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{stats.map(({ label, value, icon: Icon, onClick, color }) => <button key={label} type="button" onClick={onClick} className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><span className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}><Icon size={17} /></span><span className="mt-3 block text-2xl font-bold text-slate-900">{value}</span><span className="mt-0.5 block text-xs font-medium text-slate-500">{label}</span></button>)}</section>

    <section className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"><div className="grid grid-cols-4 gap-1">{[{ id: 'all', label: 'All requests', count: allRequests.length, Icon: Package }, { id: 'received', label: 'Received', count: receivedRequests.length, Icon: ArrowDownLeft }, { id: 'sent', label: 'Sent', count: sentRequests.length, Icon: ArrowUpRight }, { id: 'history', label: 'History', count: allRequests.filter((request) => ['Rejected', 'Cancelled', 'Returned', 'Completed'].includes(request.status)).length, Icon: History }].map(({ id, label, count, Icon }) => <button key={id} type="button" onClick={() => { setActiveTab(id); setStatusFilter('All') }} className={`flex items-center justify-center gap-2 rounded-xl px-2 py-3 text-sm font-semibold transition ${activeTab === id ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-indigo-700'}`}><Icon size={16} /><span className="hidden sm:inline">{label}</span><span className="sm:hidden">{id === 'all' ? 'All' : label}</span><span className={`rounded-full px-2 py-0.5 text-[10px] ${activeTab === id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{count}</span></button>)}</div></section>

    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><div className="flex flex-col gap-3 xl:flex-row"><div className="relative min-w-0 flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search resource, student, request ID, or message" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-[580px]"><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter status" className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All statuses</option>{filters.slice(1).map((status) => <option key={status} value={status}>{status === 'Approved' ? 'Accepted' : status}</option>)}</select><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter request type" className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All types</option>{[...new Set([...sentRequests, ...receivedRequests].map((request) => request.requestType || request.resourceId?.type).filter(Boolean))].map((type) => <option key={type}>{type}</option>)}</select><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter category" className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort requests" className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="updated">Recently updated</option></select></div></div>
      <div className="grid grid-cols-2 gap-2 sm:max-w-md"><label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">From<input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-700" /></label><label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">To<input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-700" /></label></div>
      <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap gap-1.5">{filters.map((status) => <button key={status} type="button" onClick={() => setStatusFilter(status)} className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${statusFilter === status ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'}`}>{status === 'All' ? 'All' : status === 'Approved' ? 'Accepted' : status}</button>)}</div><div className="flex items-center gap-3"><span className="text-xs text-slate-400">{visibleRequests.length} result{visibleRequests.length === 1 ? '' : 's'}</span><button type="button" onClick={clearFilters} className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">Clear filters</button></div></div>
    </section>

    {loading ? <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-white"><LoaderCircle size={26} className="animate-spin text-indigo-600" /></div> : visibleRequests.length ? <div className="space-y-3">{visibleRequests.map((request) => <RequestCard key={request._id} request={request} />)}</div> : <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-400"><Package size={25} /></span><h2 className="mt-4 font-bold text-slate-900">{statusFilter === 'Pending' ? "You're all caught up. No pending requests." : activeTab === 'history' ? 'No request history yet' : activeTab === 'received' && !receivedRequests.length ? 'No requests received yet' : activeTab === 'sent' && !sentRequests.length ? 'No sent requests yet' : activeTab === 'all' && !allRequests.length ? 'No resource requests yet' : 'No matching requests'}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{visibleRequests.length === 0 && (search || statusFilter !== 'All' || typeFilter !== 'All' || categoryFilter !== 'All' || dateFrom || dateTo) ? 'Try adjusting your search or filters.' : noRequests}</p>{['sent', 'all'].includes(activeTab) && !sentRequests.length && <Link to="/resources" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"><Package size={15} />Explore Resource Exchange</Link>}<button type="button" onClick={clearFilters} className="ml-3 mt-4 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Clear filters</button></section>}

    {selectedRequest && <RequestDetails request={selectedRequest} onClose={() => setSelectedRequest(null)} />}
  </div>
}

function RequestDetails({ request, onClose }) {
  const resource = request.resourceId || {}
  const isOverdue = request.expectedReturnAt && new Date(request.expectedReturnAt) < new Date() && ['Borrowed', 'Return Requested'].includes(request.status)
  const fallbackActivities = [{ action: 'Submitted', description: 'Request submitted.', createdAt: request.createdAt, actorName: request.requesterName || 'Requester' }]
  const activities = request.activities?.length ? request.activities : fallbackActivities
  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section role="dialog" aria-modal="true" aria-labelledby="request-details-title" className="my-auto max-h-[94vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"><div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Request details · #{request._id?.slice(-8)}</p><h2 id="request-details-title" className="mt-1 text-xl font-bold text-slate-900">{resource.title || 'Resource request'}</h2></div><button type="button" aria-label="Close details" onClick={onClose} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div><div className="max-h-[calc(94vh-150px)] space-y-6 overflow-y-auto p-5 sm:p-6"><div className="grid gap-4 sm:grid-cols-[180px_1fr]">{resource.images?.[0]?.url ? <img src={resource.images[0].url} alt={resource.title || ''} className="h-40 w-full rounded-2xl object-cover" /> : <div className="grid h-40 place-items-center rounded-2xl bg-indigo-50 text-indigo-300"><Package size={38} /></div>}<div><div className="flex flex-wrap gap-2"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${statusStyles[request.status] || statusStyles.Pending}`}>{request.status === 'Approved' ? 'Accepted' : request.status}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{request.requestType || resource.type || 'Resource request'}</span>{isOverdue && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">Overdue</span>}</div><p className="mt-3 text-sm leading-6 text-slate-600">{resource.description || 'No resource description available.'}</p><p className="mt-2 text-xs text-slate-500">{resource.category || 'Resource'} · {resource.condition || 'Condition not specified'} · {resource.status || 'Availability unknown'}</p></div></div>
      <div className="grid gap-3 sm:grid-cols-2">{[['Request ID', request._id], ['Request date', dateTimeLabel(request.createdAt)], ['Borrowing duration', request.durationDays ? `${request.durationDays} days` : 'Not specified'], ['Expected return', dateTimeLabel(request.expectedReturnAt)], ['Last updated', dateTimeLabel(request.updatedAt)], ['Owner response', request.ownerResponse || 'No response yet']].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-700">{value}</p></div>)}</div>
      <div className="grid gap-3 sm:grid-cols-2">{[['Requester', request.requesterProfile || { name: request.requesterName }], ['Resource owner', request.ownerProfile || { name: request.ownerName }]].map(([label, person]) => <div key={label} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">{person.avatar ? <img src={person.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{(person.name || 'Student').split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span>}<div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="text-sm font-semibold text-slate-800">{person.name || 'Student'}</p><p className="text-xs text-slate-500">{[person.department, person.year].filter(Boolean).join(' · ') || 'CampusLoop student'}</p></div></div>)}</div>
      {request.message && <div><h3 className="text-sm font-bold text-slate-800">Request message</h3><p className="mt-2 rounded-xl border border-slate-100 p-3 text-sm leading-6 text-slate-600">{request.message}</p></div>}
      <div><h3 className="mb-3 text-sm font-bold text-slate-800">Activity</h3><ol className="space-y-0">{activities.map((activity, index) => <li key={`${activity.action}-${activity.createdAt}-${index}`} className="relative flex gap-3 pb-4 last:pb-0"><span className="relative mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-50 text-indigo-600"><Check size={13} />{index < activities.length - 1 && <span className="absolute left-1/2 top-7 h-full w-px -translate-x-1/2 bg-indigo-100" />}</span><div className="min-w-0"><p className="text-sm font-semibold text-slate-800">{activity.action}</p><p className="mt-0.5 text-xs leading-5 text-slate-500">{activity.description || `Updated by ${activity.actorName || 'Student'}`}</p><p className="mt-1 text-[10px] text-slate-400">{dateTimeLabel(activity.createdAt)} · {activity.actorName || 'Student'}</p></div></li>)}</ol></div>
    </div><div className="flex justify-end border-t border-slate-100 p-4"><button type="button" onClick={onClose} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Close</button></div></section></div>
}
