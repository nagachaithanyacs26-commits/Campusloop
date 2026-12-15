import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Download, ExternalLink, FilePlus2, LoaderCircle, Pencil, RefreshCw, Search, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { createAdminAcademicResource, deleteAdminAcademicResource, getAdminAcademicResources, updateAdminAcademicResource } from '../../services/adminApi'
import { downloadAcademicResource } from '../../services/api'

const categories = ['Notes', 'Previous Papers', 'Assignments', 'Books', 'Presentations', 'Study Guides', 'Lab Records', 'Project Reports', 'Reference Materials', 'Tutorials', 'Other']
const fileToDataUrl = (file) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file) })
const panel = 'rounded-2xl border border-slate-200 bg-white shadow-sm'
const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50'

function formatDate(value) { return value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—' }

export default function AcademicResourceManagement() {
  const [resources, setResources] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [categoryOptions, setCategoryOptions] = useState(categories)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)

  const loadResources = useCallback(async (page = 1) => {
    setLoading(true)
    setError('')
    try {
      const result = await getAdminAcademicResources({ search: search.trim(), category, page, limit: 20 })
      setResources(result.resources || [])
      setCategoryOptions([...new Set([...categories, ...(result.categories || [])])].sort())
      setPagination(result.pagination || { page: 1, pages: 1, total: 0 })
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not load academic resources.')
    } finally { setLoading(false) }
  }, [search, category])

  useEffect(() => {
    const timeout = window.setTimeout(() => loadResources(1), 250)
    return () => window.clearTimeout(timeout)
  }, [loadResources])

  function openCreate() { setEditing(null); setSelected(null); setFormOpen(true) }
  function openEdit(resource) { setSelected(null); setEditing(resource); setFormOpen(true) }

  async function handleSave(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const document = form.get('document')
    const cover = form.get('cover')
    const fileUpload = document instanceof File && document.size ? { name: document.name, mimeType: document.type, dataUrl: await fileToDataUrl(document) } : undefined
    const coverImage = cover instanceof File && cover.size ? { name: cover.name, mimeType: cover.type, dataUrl: await fileToDataUrl(cover) } : undefined
    const resourceUrl = String(form.get('resourceUrl') || '').trim()
    const payload = {
      title: String(form.get('title') || '').trim(), description: String(form.get('description') || '').trim(),
      category: String(form.get('category') || '').trim(), subject: String(form.get('subject') || '').trim(),
      department: String(form.get('department') || '').trim(), semester: String(form.get('semester') || '').trim(),
      academicYear: String(form.get('academicYear') || '').trim(), tags: String(form.get('tags') || ''),
      ...(fileUpload || !editing?.fileAttachment || resourceUrl !== editing.resourceUrl ? { resourceUrl } : {}), ...(fileUpload ? { fileUpload } : {}), ...(coverImage ? { coverImage } : {}),
    }
    if (!payload.title || !payload.category || !payload.subject || (!editing && !payload.resourceUrl && !fileUpload)) {
      toast.error('Enter a title, category, subject, and either a file or URL.')
      return
    }
    setBusy(true)
    try {
      const result = editing ? await updateAdminAcademicResource(editing._id, payload) : await createAdminAcademicResource(payload)
      toast.success(editing ? 'Academic resource updated.' : 'Academic resource added.')
      setFormOpen(false)
      setEditing(null)
      setSelected(result.resource || null)
      await loadResources(1)
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not save the academic resource.') }
    finally { setBusy(false) }
  }

  async function handleDelete(resource) {
    if (!window.confirm(`Delete “${resource.title}” permanently?`)) return
    setBusy(true)
    try {
      await deleteAdminAcademicResource(resource._id)
      toast.success('Academic resource deleted.')
      setSelected(null)
      await loadResources(resources.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page)
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not delete the academic resource.') }
    finally { setBusy(false) }
  }

  async function handleDownload(resource) {
    const downloadWindow = window.open('about:blank', '_blank')
    if (downloadWindow) downloadWindow.opener = null
    try {
      const result = await downloadAcademicResource(resource._id)
      if (!result.resourceUrl) throw new Error('This resource has no file URL.')
      if (downloadWindow) downloadWindow.location.href = result.resourceUrl
      else window.open(result.resourceUrl, '_blank', 'noopener,noreferrer')
      setResources((items) => items.map((item) => item._id === resource._id ? { ...item, downloads: result.downloads } : item))
    } catch (requestError) { downloadWindow?.close(); toast.error(requestError.response?.data?.message || requestError.message || 'Could not open the resource.') }
  }

  return <div className="space-y-6">
    <header className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#122443] via-[#244f91] to-[#5546a7] p-6 text-white shadow-lg sm:p-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-blue-100"><BookOpen size={13} />Academic library</span><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Academic Resources</h1><p className="mt-2 max-w-xl text-sm leading-6 text-blue-50/90">Review and manage every academic resource shared with students.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => loadResources(pagination.page)} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20 disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Refresh</button><button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-800 hover:bg-blue-50"><FilePlus2 size={15} />Add resource</button></div></div>
    </header>

    <section className={`${panel} p-4 sm:p-5`}><div className="grid gap-3 sm:grid-cols-[1fr_220px]">
      <label className="relative"><span className="sr-only">Search academic resources</span><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, subject, uploader, tags…" className={`${field} pl-10`} /></label>
      <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category" className={field}><option value="">All categories</option>{categoryOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
    </div><p className="mt-3 text-xs text-slate-500">{pagination.total || 0} academic resource{pagination.total === 1 ? '' : 's'}</p></section>

    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error} <button onClick={() => loadResources(1)} className="ml-2 font-semibold underline">Try again</button></div>}
    <section className={`${panel} overflow-hidden`}><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Resource</th><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Uploader</th><th className="px-4 py-3">Added</th><th className="px-4 py-3">Downloads</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan="6" className="px-4 py-12 text-center text-slate-500"><LoaderCircle size={20} className="mx-auto mb-2 animate-spin" />Loading academic resources…</td></tr> : resources.map((resource) => <tr key={resource._id} className="hover:bg-slate-50/70"><td className="px-4 py-3"><button onClick={() => setSelected(resource)} className="text-left"><span className="block max-w-[280px] truncate font-semibold text-slate-800 hover:text-indigo-700">{resource.title}</span><span className="mt-1 block text-xs text-slate-500">{resource.category} · {resource.fileName || 'Share URL'}</span></button></td><td className="px-4 py-3 text-slate-600">{resource.subject}</td><td className="px-4 py-3"><span className="block text-slate-700">{resource.uploaderName || 'Student'}</span><span className="text-xs text-slate-400">{resource.department || 'Department not set'}</span></td><td className="px-4 py-3 text-slate-500">{formatDate(resource.createdAt)}</td><td className="px-4 py-3 text-slate-600">{resource.downloads || 0}</td><td className="px-4 py-3"><div className="flex justify-end gap-1"><button onClick={() => setSelected(resource)} aria-label={`View ${resource.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"><ExternalLink size={15} /></button><button onClick={() => openEdit(resource)} aria-label={`Edit ${resource.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil size={15} /></button><button onClick={() => handleDelete(resource)} disabled={busy} aria-label={`Delete ${resource.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"><Trash2 size={15} /></button></div></td></tr>)}{!loading && !error && !resources.length && <tr><td colSpan="6" className="px-4 py-14 text-center text-slate-500">No academic resources match these filters.</td></tr>}</tbody></table></div>
      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3"><span className="text-xs text-slate-500">Page {pagination.page || 1} of {pagination.pages || 1}</span><div className="flex gap-2"><button onClick={() => loadResources(pagination.page - 1)} disabled={loading || pagination.page <= 1} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Previous</button><button onClick={() => loadResources(pagination.page + 1)} disabled={loading || pagination.page >= pagination.pages} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Next</button></div></div>
    </section>

    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}><section role="dialog" aria-modal="true" className="my-auto w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-indigo-600">Academic resource details</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.title}</h2></div><button onClick={() => setSelected(null)} aria-label="Close details" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>{selected.coverImageUrl && <img src={selected.coverImageUrl} alt="Resource cover" className="mt-4 max-h-64 w-full rounded-xl object-cover" />}<p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selected.description || 'No description.'}</p><div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">{[['Category', selected.category], ['Subject', selected.subject], ['Department', selected.department], ['Semester', selected.semester], ['Academic year', selected.academicYear], ['Uploader', selected.uploaderName], ['File', selected.fileName || 'Share URL'], ['Downloads', selected.downloads || 0]].map(([label, value]) => <p key={label}><span className="text-xs text-slate-400">{label}</span><span className="mt-0.5 block font-medium text-slate-700">{value || '—'}</span></p>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button onClick={() => handleDownload(selected)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />Open resource</button><button onClick={() => openEdit(selected)} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"><Pencil size={14} />Edit</button><button onClick={() => handleDelete(selected)} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"><Trash2 size={14} />Delete</button></div></section></div>}

    {formOpen && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3"><section role="dialog" aria-modal="true" aria-labelledby="admin-academic-form-title" className="my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-indigo-600">Academic library</p><h2 id="admin-academic-form-title" className="mt-1 text-xl font-bold text-slate-900">{editing ? 'Edit academic resource' : 'Add academic resource'}</h2></div><button onClick={() => { if (!busy) { setFormOpen(false); setEditing(null) } }} aria-label="Close form" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><form onSubmit={handleSave} className="mt-5 space-y-3"><label className="block text-xs font-semibold text-slate-600">Title *<input name="title" required maxLength={150} defaultValue={editing?.title || ''} className={`${field} mt-1`} /></label><label className="block text-xs font-semibold text-slate-600">Description<textarea name="description" maxLength={1000} rows={3} defaultValue={editing?.description || ''} className={`${field} mt-1`} /></label><div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-semibold text-slate-600">Category *<input name="category" required list="academic-category-options" defaultValue={editing?.category || 'Notes'} className={`${field} mt-1`} /><datalist id="academic-category-options">{categories.map((item) => <option key={item}>{item}</option>)}</datalist></label><label className="block text-xs font-semibold text-slate-600">Subject *<input name="subject" required maxLength={150} defaultValue={editing?.subject || ''} className={`${field} mt-1`} /></label><label className="block text-xs font-semibold text-slate-600">Department<input name="department" maxLength={120} defaultValue={editing?.department || ''} className={`${field} mt-1`} /></label><label className="block text-xs font-semibold text-slate-600">Semester<input name="semester" maxLength={40} defaultValue={editing?.semester || ''} className={`${field} mt-1`} /></label><label className="block text-xs font-semibold text-slate-600">Academic year<input name="academicYear" maxLength={40} defaultValue={editing?.academicYear || ''} className={`${field} mt-1`} /></label><label className="block text-xs font-semibold text-slate-600">Tags, comma separated<input name="tags" defaultValue={editing?.tags?.join(', ') || ''} className={`${field} mt-1`} /></label></div><label className="block text-xs font-semibold text-slate-600">Share URL {editing ? '(leave unchanged to keep current file)' : '(optional if uploading a document)'}<input name="resourceUrl" type="url" defaultValue={editing?.resourceUrl || ''} placeholder="https://…" className={`${field} mt-1`} /></label><label className="block text-xs font-semibold text-slate-600">Replace/upload document<input name="document" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.zip" className={`${field} mt-1`} /><span className="mt-1 block font-normal text-slate-400">PDF, DOC, DOCX, PPT, PPTX, ZIP · up to 5 MB</span></label><label className="block text-xs font-semibold text-slate-600">Replace/upload cover image<input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className={`${field} mt-1`} /><span className="mt-1 block font-normal text-slate-400">JPEG, PNG, WebP · up to 1.5 MB</span></label><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => { setFormOpen(false); setEditing(null) }} disabled={busy} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy && <LoaderCircle size={15} className="animate-spin" />}{editing ? 'Save changes' : 'Create resource'}</button></div></form></section></div>}
  </div>
}
