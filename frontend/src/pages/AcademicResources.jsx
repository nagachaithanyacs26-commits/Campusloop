import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@clerk/react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDownToLine, Bookmark, BookOpen, ClipboardList, Download, FileText, Filter, FlaskConical, GraduationCap, ImagePlus, LoaderCircle, Pencil, Presentation, RefreshCw, Search, Share2, Sparkles, Star, Trash2, Upload, X } from 'lucide-react'
import toast from 'react-hot-toast'
import CustomOptionSelect from '../components/CustomOptionSelect'
import { resolveCustomOption } from '../utils/customOptions'
import { createAcademicResource, deleteAcademicResource, downloadAcademicResource, getAcademicResourcePreview, getAcademicResources, getSavedAcademicResources, reportAcademicResource, toggleSavedAcademicResource, updateAcademicResource } from '../services/api'

const categories = ['Notes', 'Previous Papers', 'Assignments', 'Books', 'Presentations', 'Study Guides', 'Lab Records', 'Project Reports', 'Reference Materials', 'Tutorials', 'Other']
const categoryLabel = (value) => ({ Notes: 'Study Notes', 'Previous Papers': 'Previous Year Question Papers', Books: 'Textbooks' })[value] || value
const categoryVisuals = {
  Notes: { icon: FileText, label: 'STUDY NOTES', color: 'from-sky-500 to-blue-700', ink: 'text-sky-700', paper: 'bg-sky-50' },
  'Previous Papers': { icon: ClipboardList, label: 'PAST PAPERS', color: 'from-violet-500 to-indigo-800', ink: 'text-violet-700', paper: 'bg-violet-50' },
  Assignments: { icon: ClipboardList, label: 'ASSIGNMENT', color: 'from-amber-400 to-orange-700', ink: 'text-amber-700', paper: 'bg-amber-50' },
  Books: { icon: BookOpen, label: 'TEXTBOOK', color: 'from-emerald-500 to-teal-800', ink: 'text-emerald-700', paper: 'bg-emerald-50' },
  Presentations: { icon: Presentation, label: 'SLIDE DECK', color: 'from-pink-500 to-rose-800', ink: 'text-pink-700', paper: 'bg-pink-50' },
  'Study Guides': { icon: GraduationCap, label: 'STUDY GUIDE', color: 'from-indigo-500 to-blue-900', ink: 'text-indigo-700', paper: 'bg-indigo-50' },
  'Lab Records': { icon: FlaskConical, label: 'LAB RECORD', color: 'from-teal-500 to-cyan-900', ink: 'text-teal-700', paper: 'bg-teal-50' },
  'Project Reports': { icon: FileText, label: 'PROJECT', color: 'from-fuchsia-500 to-purple-900', ink: 'text-fuchsia-700', paper: 'bg-fuchsia-50' },
  'Reference Materials': { icon: BookOpen, label: 'REFERENCE', color: 'from-orange-400 to-red-800', ink: 'text-orange-700', paper: 'bg-orange-50' },
  Tutorials: { icon: Presentation, label: 'TUTORIAL', color: 'from-cyan-500 to-blue-900', ink: 'text-cyan-700', paper: 'bg-cyan-50' },
}
const docMimeTypes = new Set(['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'application/x-zip-compressed'])
const coverMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const fileFormat = (resource) => (resource.fileAttachment?.format || resource.fileName?.split('.').pop() || resource.resourceUrl?.split(/[?#]/)[0]?.split('.').pop() || 'FILE').toUpperCase()
const hasPdfPreview = (resource) => resource.fileAttachment?.mimeType?.toLowerCase() === 'application/pdf' && Boolean(resource.fileAttachment?.url)
const formatBytes = (bytes) => bytes ? bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB` : ''
const readDataUrl = (file) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file) })

function CategoryArtwork({ resource, compact = false }) {
  const visual = categoryVisuals[resource.category] || categoryVisuals['Study Guides']
  const Icon = visual.icon
  if (resource.coverImageUrl) return <div className={`relative overflow-hidden ${compact ? 'h-full min-h-40' : 'h-52'}`}><img src={resource.coverImageUrl} alt={`${resource.title} cover`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" /><span className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1 text-[10px] font-bold text-slate-700 backdrop-blur">{visual.label}</span></div>
  return <div className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br ${visual.color} p-4 text-white ${compact ? 'min-h-40' : 'h-52'}`}><span className="absolute -right-7 -top-9 h-36 w-36 rounded-full border border-white/20" /><span className="absolute -right-1 top-5 h-24 w-24 rounded-full border border-white/20" /><div className="relative flex items-start justify-between"><span className="rounded-lg bg-white/15 px-2.5 py-1 text-[9px] font-black tracking-[0.18em]">{visual.label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 backdrop-blur"><Icon size={18} /></span></div><div className="relative"><p className="line-clamp-2 max-w-[85%] text-xl font-bold leading-tight">{resource.subject || 'Campus library'}</p><div className="mt-3 flex items-end justify-between"><span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75">{resource.semester || 'ACADEMIC RESOURCE'}</span><span className="text-5xl font-black leading-none text-white/20">{fileFormat(resource).slice(0, 3)}</span></div></div></div>
}

function PdfPreview({ resource }) {
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewError, setPreviewError] = useState('')
  useEffect(() => {
    let objectUrl = ''
    let cancelled = false
    const controller = new AbortController()
    setPreviewUrl('')
    setPreviewError('')
    getAcademicResourcePreview(resource._id, controller.signal).then((blob) => {
      if (cancelled) return
      objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      setPreviewUrl(objectUrl)
    }).catch(async (error) => {
      if (controller.signal.aborted) return
      let message = error.response?.data?.message
      if (!message && error.response?.data instanceof Blob) {
        try { message = JSON.parse(await error.response.data.text()).message } catch { /* show the fallback below */ }
      }
      if (!cancelled) setPreviewError(message || 'PDF preview is temporarily unavailable.')
    })
    return () => { cancelled = true; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [resource._id])

  if (previewError) return <div className="grid min-h-[55vh] place-items-center bg-slate-100 p-8 text-center lg:min-h-[680px]"><div className="max-w-md"><FileText className="mx-auto text-indigo-500" size={36} /><p className="mt-4 font-semibold text-slate-800">PDF preview unavailable</p><p className="mt-2 text-sm leading-6 text-slate-600">{previewError}</p></div></div>
  if (!previewUrl) return <div className="grid min-h-[55vh] place-items-center bg-slate-100 text-sm text-slate-500 lg:min-h-[680px]">Loading PDF preview…</div>
  return <iframe title={`Document preview: ${resource.title}`} src={`${previewUrl}#toolbar=1&navpanes=0`} className="h-[55vh] w-full border-0 bg-slate-100 lg:h-full lg:min-h-[680px]" />
}

function ResourceModal({ resource, onClose, onDownload, onToggleSave, onEdit, onDelete, onReport, onRelated, isOwner, isSaved, busy }) {
  if (!resource) return null
  const isPdf = hasPdfPreview(resource)
  const related = resource.relatedResources || []
  const share = async () => { try { await navigator.clipboard.writeText(`${window.location.origin}/academics?resource=${encodeURIComponent(resource._id)}`); toast.success('Resource link copied.') } catch { toast.error('Could not copy the link.') } }
  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section role="dialog" aria-modal="true" aria-labelledby="academic-detail-title" className="my-auto max-h-[94vh] w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl"><div className="flex items-start justify-between gap-4 border-b border-slate-100 p-4 sm:p-5"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">Campus academic library</p><h2 id="academic-detail-title" className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">{resource.title}</h2></div><button onClick={onClose} aria-label="Close details" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button></div><div className="grid max-h-[calc(94vh-145px)] overflow-y-auto lg:grid-cols-[1.25fr_0.75fr]">{isPdf ? <PdfPreview resource={resource} /> : <div className="p-4 sm:p-6"><CategoryArtwork resource={resource} compact /><div className="mt-4 rounded-2xl bg-slate-50 p-4"><p className="font-semibold text-slate-800">{fileFormat(resource)} document</p><p className="mt-1 text-sm text-slate-500">Preview is not available for this format. Download the file to open it.</p><p className="mt-2 text-xs text-slate-400">{resource.fileName || 'Shared resource'}{resource.fileAttachment?.bytes ? ` · ${formatBytes(resource.fileAttachment.bytes)}` : ''}</p></div></div>}<aside className="space-y-5 p-4 sm:p-6"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{categoryLabel(resource.category)}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{fileFormat(resource)}</span></div><p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{resource.description || 'No description provided.'}</p><div className="grid grid-cols-2 gap-2">{[['Subject', resource.subject], ['Semester', resource.semester], ['Department', resource.department], ['Academic year', resource.academicYear]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 text-xs font-semibold text-slate-700">{value || 'Not specified'}</p></div>)}</div><div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><div className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{resource.uploaderAvatar ? <img src={resource.uploaderAvatar} alt="" className="h-full w-full object-cover" /> : resource.uploaderName?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('') || 'CL'}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{resource.uploaderName || 'Campus student'}</p><p className="text-xs text-slate-500">Shared {resource.createdAt ? new Date(resource.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'on CampusLoop'}</p></div></div><div className="flex flex-wrap gap-4 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><Download size={14} />{resource.downloads || 0} downloads</span>{resource.ratingCount > 0 && <span className="inline-flex items-center gap-1"><Star size={14} className="fill-amber-400 text-amber-400" />{resource.ratingAverage?.toFixed?.(1)} ({resource.ratingCount})</span>}{resource.fileAttachment?.bytes && <span>{formatBytes(resource.fileAttachment.bytes)}</span>}</div>{resource.tags?.length > 0 && <div className="flex flex-wrap gap-1.5">{resource.tags.map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">#{tag}</span>)}</div>}<div className="grid grid-cols-2 gap-2"><button onClick={() => onToggleSave(resource)} disabled={busy} className={`inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold ${isSaved ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}><Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />{isSaved ? 'Saved' : 'Save'}</button><button onClick={share} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Share2 size={15} />Share</button></div><button onClick={() => onDownload(resource)} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"><ArrowDownToLine size={17} />{busy ? 'Opening resource…' : 'Download resource'}</button>{isOwner && <div className="grid grid-cols-2 gap-2"><button onClick={() => onEdit(resource)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600"><Pencil size={14} />Edit resource</button><button onClick={() => onDelete(resource)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 py-2.5 text-xs font-semibold text-rose-600"><Trash2 size={14} />Delete</button></div>}<button onClick={() => onReport(resource)} className="w-full rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-500 hover:border-rose-200 hover:text-rose-600">Report a problem with this resource</button>{related.length > 0 && <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Related resources</h3><div className="mt-2 space-y-2">{related.map((item) => <button key={item._id} onClick={() => onRelated(item)} className="block w-full rounded-xl bg-slate-50 p-3 text-left text-xs font-semibold text-slate-700 hover:bg-indigo-50">{item.title}<span className="mt-1 block text-[10px] font-normal text-slate-400">{item.subject} · {item.category}</span></button>)}</div></div>}</aside></div></section></div>
}

export default function AcademicResources() {
  const { getToken, isSignedIn, userId } = useAuth()
  const [searchParams] = useSearchParams()
  const [resources, setResources] = useState([])
  const [savedIds, setSavedIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingResource, setEditingResource] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [selectedResource, setSelectedResource] = useState(null)
  const [view, setView] = useState('all')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [subject, setSubject] = useState('All')
  const [semester, setSemester] = useState('All')
  const [department, setDepartment] = useState('All')
  const [academicYear, setAcademicYear] = useState('All')
  const [fileType, setFileType] = useState('All')
  const [sort, setSort] = useState('newest')
  const [formCategory, setFormCategory] = useState('Notes')
  const [customCategory, setCustomCategory] = useState('')
  const [formSemester, setFormSemester] = useState('')
  const [customSemester, setCustomSemester] = useState('')
  const [documentFile, setDocumentFile] = useState(null)
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState('')
  const [formProgress, setFormProgress] = useState(0)
  const documentInputRef = useRef(null)

  const loadResources = useCallback(async (quiet = false) => {
    try {
      if (!quiet) setLoading(true)
      setError('')
      const response = await getAcademicResources()
      if (response.success) setResources(response.resources || [])
      else throw new Error('Academic resources could not be loaded.')
      if (isSignedIn) {
        const token = await getToken()
        if (token) { const saved = await getSavedAcademicResources(token); setSavedIds((saved.resources || []).map((resource) => resource._id)) }
      }
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.message || 'Unable to load academic resources.'); if (!quiet) toast.error('Unable to load academic resources.') }
    finally { setLoading(false) }
  }, [getToken, isSignedIn])

  useEffect(() => { loadResources() }, [loadResources])
  useEffect(() => { const id = searchParams.get('resource'); const match = id && resources.find((resource) => resource._id === id); if (match) setSelectedResource(match) }, [searchParams, resources])
  useEffect(() => { if (!coverFile) { setCoverPreview(''); return undefined } const previewUrl = URL.createObjectURL(coverFile); setCoverPreview(previewUrl); return () => URL.revokeObjectURL(previewUrl) }, [coverFile])

  const subjects = useMemo(() => [...new Set(resources.map((resource) => resource.subject).filter(Boolean))].sort(), [resources])
  const departments = useMemo(() => [...new Set(resources.map((resource) => resource.department).filter(Boolean))].sort(), [resources])
  const academicYears = useMemo(() => [...new Set(resources.map((resource) => resource.academicYear).filter(Boolean))].sort(), [resources])
  const visibleResources = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const filtered = resources.filter((resource) => {
      const mine = resource.uploaderClerkId === userId
      const saved = savedIds.includes(resource._id)
      const matchesView = view === 'all' || view === 'saved' && saved || view === 'mine' && mine
      const matchesText = !needle || [resource.title, resource.description, resource.subject, resource.uploaderName, ...(resource.tags || [])].join(' ').toLowerCase().includes(needle)
      return matchesView && matchesText && (category === 'All' || resource.category === category) && (subject === 'All' || resource.subject === subject) && (semester === 'All' || resource.semester === semester) && (department === 'All' || resource.department === department) && (academicYear === 'All' || resource.academicYear === academicYear) && (fileType === 'All' || fileFormat(resource) === fileType)
    })
    return filtered.sort((left, right) => sort === 'oldest' ? new Date(left.createdAt) - new Date(right.createdAt) : sort === 'downloads' || sort === 'popular' ? (right.downloads || 0) - (left.downloads || 0) : sort === 'rated' ? (right.ratingAverage || 0) - (left.ratingAverage || 0) : new Date(right.createdAt) - new Date(left.createdAt))
  }, [resources, savedIds, userId, view, search, category, subject, semester, department, academicYear, fileType, sort])

  const totalDownloads = resources.reduce((total, resource) => total + (resource.downloads || 0), 0)
  const mineCount = resources.filter((resource) => resource.uploaderClerkId === userId).length
  const popularSubjects = [...new Set(resources.map((resource) => resource.subject).filter(Boolean))].map((name) => ({ name, count: resources.filter((resource) => resource.subject === name).length })).sort((a, b) => b.count - a.count).slice(0, 5)
  const recentResources = [...resources].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4)
  const mostDownloaded = [...resources].sort((a, b) => (b.downloads || 0) - (a.downloads || 0)).slice(0, 4)

  function resetForm() { setEditingResource(null); setShowForm(false); setFormCategory('Notes'); setCustomCategory(''); setFormSemester(''); setCustomSemester(''); setDocumentFile(null); setCoverFile(null); setFormProgress(0) }
  function openCreate() { setEditingResource(null); setFormCategory('Notes'); setCustomCategory(''); setFormSemester(''); setCustomSemester(''); setDocumentFile(null); setCoverFile(null); setShowForm(true) }
  function openEdit(resource) { setSelectedResource(null); setEditingResource(resource); setFormCategory(categories.includes(resource.category) ? resource.category : '__campusloop_other__'); setCustomCategory(categories.includes(resource.category) ? '' : resource.category); setFormSemester(resource.semester || ''); setCustomSemester(''); setDocumentFile(null); setCoverFile(null); setShowForm(true) }
  const validateSelectedFile = (file, isCover) => {
    if (!file) return true
    const max = isCover ? 1.5 * 1024 * 1024 : 5 * 1024 * 1024
    const allowedTypes = isCover ? coverMimeTypes : docMimeTypes
    if (!allowedTypes.has(file.type)) { toast.error(isCover ? 'Use a JPEG, PNG, or WebP cover image.' : 'Use a PDF, DOC, DOCX, PPT, PPTX, or ZIP file.'); return false }
    if (file.size > max) { toast.error(`${isCover ? 'Cover image' : 'Document'} must be ${isCover ? '1.5 MB' : '5 MB'} or smaller.`); return false }
    return true
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!isSignedIn) { toast.error('Please sign in to share academic resources.'); return }
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title') || '').trim()
    const categoryValue = resolveCustomOption(formCategory, customCategory)
    const subjectValue = String(form.get('subject') || '').trim()
    const urlValue = String(form.get('resourceUrl') || '').trim()
    if (!title || !categoryValue || !subjectValue || (!urlValue && !documentFile && !editingResource)) { toast.error('Add a title, category, subject, and resource file or URL.'); return }
    if (documentFile && !validateSelectedFile(documentFile, false) || coverFile && !validateSelectedFile(coverFile, true)) return
    try {
      setSubmitting(true)
      setFormProgress(12)
      const token = await getToken()
      if (!token) { toast.error('Please sign in again.'); return }
      const payload = {
        title, description: String(form.get('description') || '').trim(), category: categoryValue, subject: subjectValue,
        department: String(form.get('department') || '').trim(), semester: resolveCustomOption(formSemester, customSemester),
        academicYear: String(form.get('academicYear') || '').trim(), tags: String(form.get('tags') || '').split(',').map((tag) => tag.trim()).filter(Boolean),
        ...(documentFile ? { fileUpload: { name: documentFile.name, mimeType: documentFile.type, dataUrl: await readDataUrl(documentFile) } } : {}),
        ...(coverFile ? { coverImage: { name: coverFile.name, mimeType: coverFile.type, dataUrl: await readDataUrl(coverFile) } } : {}),
      }
      if (!documentFile && !(editingResource?.fileAttachment && urlValue === editingResource.resourceUrl)) payload.resourceUrl = urlValue
      if (!documentFile && form.get('fileName')) payload.fileName = String(form.get('fileName')).trim()
      setFormProgress(45)
      const response = editingResource ? await updateAcademicResource(editingResource._id, payload, token) : await createAcademicResource(payload, token)
      setFormProgress(100)
      toast.success(editingResource ? 'Academic resource updated.' : 'Academic resource published.')
      resetForm()
      await loadResources(true)
      if (response.resource) setSelectedResource(response.resource)
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not save the academic resource.') }
    finally { setSubmitting(false); setFormProgress(0) }
  }

  async function handleDelete(resource) {
    if (!window.confirm(`Delete ·?o${resource.title}…? Students will no longer be able to open this resource.`)) return
    try { setDeletingId(resource._id); const token = await getToken(); if (!token) throw new Error('Please sign in again.'); await deleteAcademicResource(resource._id, token); setResources((items) => items.filter((item) => item._id !== resource._id)); setSavedIds((ids) => ids.filter((id) => id !== resource._id)); setSelectedResource(null); toast.success('Resource deleted.') }
    catch (requestError) { toast.error(requestError.response?.data?.message || requestError.message || 'Could not delete this resource.') }
    finally { setDeletingId(null) }
  }

  async function handleDownload(resource) {
    let downloadWindow
    try {
      setDownloadingId(resource._id)
      downloadWindow = window.open('about:blank', '_blank')
      if (downloadWindow) downloadWindow.opener = null
      const response = await downloadAcademicResource(resource._id)
      if (!response.success || !response.resourceUrl) throw new Error('This resource is not available for download.')
      setResources((items) => items.map((item) => item._id === resource._id ? { ...item, downloads: response.downloads } : item))
      setSelectedResource((item) => item?._id === resource._id ? { ...item, downloads: response.downloads } : item)
      if (downloadWindow) downloadWindow.location.href = response.resourceUrl
      else window.open(response.resourceUrl, '_blank', 'noopener,noreferrer')
      toast.success('Resource opened in a new tab.')
    } catch (requestError) { downloadWindow?.close(); toast.error(requestError.response?.data?.message || requestError.message || 'Unable to open this resource.') }
    finally { setDownloadingId(null) }
  }

  async function handleToggleSaved(resource) {
    try { setSavingId(resource._id); const token = await getToken(); if (!token) throw new Error('Please sign in again.'); const result = await toggleSavedAcademicResource(resource._id, token); setSavedIds((ids) => result.saved ? [...new Set([...ids, resource._id])] : ids.filter((id) => id !== resource._id)); toast.success(result.saved ? 'Saved to your library.' : 'Removed from saved resources.') }
    catch (requestError) { toast.error(requestError.response?.data?.message || requestError.message || 'Could not update saved resources.') }
    finally { setSavingId(null) }
  }

  async function handleReport(resource) {
    const reason = window.prompt(`What issue did you find with "${resource.title}"?`)
    if (!reason?.trim()) return
    try { const token = await getToken(); if (!token) throw new Error('Please sign in again.'); await reportAcademicResource(resource._id, reason.trim(), token); toast.success('Report submitted for review.') }
    catch (requestError) { toast.error(requestError.response?.data?.message || requestError.message || 'Could not report this resource.') }
  }

  function clearFilters() { setSearch(''); setCategory('All'); setSubject('All'); setSemester('All'); setDepartment('All'); setAcademicYear('All'); setFileType('All'); setSort('newest') }
  const activeFilterCount = [category !== 'All', subject !== 'All', semester !== 'All', department !== 'All', academicYear !== 'All', fileType !== 'All'].filter(Boolean).length

  const stats = [
    { label: 'Total resources', value: resources.length, icon: BookOpen, color: 'bg-indigo-50 text-indigo-700', action: () => setView('all') },
    { label: 'Study categories', value: new Set(resources.map((item) => item.category)).size, icon: GraduationCap, color: 'bg-violet-50 text-violet-700', action: () => setView('all') },
    { label: 'Total downloads', value: totalDownloads, icon: Download, color: 'bg-emerald-50 text-emerald-700', action: () => setSort('downloads') },
    { label: 'My uploads', value: mineCount, icon: Upload, color: 'bg-sky-50 text-sky-700', action: () => setView('mine') },
    { label: 'Saved resources', value: savedIds.length, icon: Bookmark, color: 'bg-rose-50 text-rose-700', action: () => setView('saved') },
  ]

  return <div className="mx-auto max-w-[1500px] space-y-6 pb-8">
    <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#21175c] via-indigo-800 to-violet-700 p-6 text-white shadow-lg shadow-indigo-950/10 sm:p-8"><div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10" /><div className="pointer-events-none absolute right-20 top-5 h-48 w-48 rounded-full border border-white/10" /><div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end"><div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-100"><Sparkles size={13} />Campus knowledge, shared</span><h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Academic Resources</h1><p className="mt-3 text-sm leading-6 text-indigo-100 sm:text-base">Discover notes, previous papers, assignments, textbooks, and study materials shared by your campus community.</p></div><button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-800 shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50 lg:self-auto"><Upload size={17} />Add Resource</button></div></header>

    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{stats.map(({ label, value, icon: Icon, color, action }) => <button key={label} type="button" onClick={action} className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-5"><span className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon size={19} /></span><span className="mt-3 block text-2xl font-bold text-slate-900">{value.toLocaleString()}</span><span className="mt-0.5 block text-xs font-medium text-slate-500">{label}</span></button>)}</section>

    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]"><main className="min-w-0 space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><div className="flex items-center gap-2"><Filter size={17} className="text-indigo-600" /><h2 className="font-bold text-slate-900">Find study materials</h2></div><p className="mt-1 text-xs text-slate-500">Search the resources shared by students across your campus.</p></div><div className="flex items-center gap-2"><span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">{visibleResources.length} result{visibleResources.length === 1 ? '' : 's'}</span><button type="button" onClick={() => loadResources()} disabled={loading} aria-label="Refresh resources" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button></div></div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3"><div className="relative sm:col-span-2 lg:col-span-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} type="search" placeholder="Title, subject, tags, uploader…" aria-label="Search academic materials" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></div><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter category" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All categories</option>{[...new Set([...categories, ...resources.map((item) => item.category).filter(Boolean)])].map((item) => <option key={item}>{item}</option>)}</select><select value={subject} onChange={(event) => setSubject(event.target.value)} aria-label="Filter subject" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All subjects</option>{subjects.map((item) => <option key={item}>{item}</option>)}</select><select value={semester} onChange={(event) => setSemester(event.target.value)} aria-label="Filter semester" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All semesters</option>{[...Array.from({ length: 8 }, (_, index) => `Semester ${index + 1}`), ...new Set(resources.map((item) => item.semester).filter((value) => value && !/^Semester [1-8]$/.test(value)))].map((item) => <option key={item}>{item}</option>)}</select><select value={department} onChange={(event) => setDepartment(event.target.value)} aria-label="Filter department" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select><select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} aria-label="Filter academic year" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All academic years</option>{academicYears.map((item) => <option key={item}>{item}</option>)}</select><select value={fileType} onChange={(event) => setFileType(event.target.value)} aria-label="Filter file type" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="All">All file types</option>{['PDF', 'DOC', 'DOCX', 'PPT', 'PPTX', 'ZIP'].map((item) => <option key={item}>{item}</option>)}</select><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort resources" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="newest">Recently uploaded</option><option value="oldest">Oldest first</option><option value="downloads">Most downloaded</option><option value="popular">Most popular</option><option value="rated">Highest rated</option></select></div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3"><div className="flex flex-wrap gap-1.5">{[{ id: 'all', label: 'All resources' }, { id: 'saved', label: 'Saved' }, { id: 'mine', label: 'My uploads' }].map((item) => <button type="button" key={item.id} onClick={() => setView(item.id)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${view === item.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'}`}>{item.label}</button>)}</div><div className="flex items-center gap-2"><span className="text-[10px] text-slate-400">{activeFilterCount ? `${activeFilterCount} filters active` : 'Browse the library'}</span><button type="button" onClick={clearFilters} className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">Clear filters</button></div></div>
      </section>

      {error && <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5"><p className="font-semibold text-rose-800">Library couldn·?Tt load</p><p className="mt-1 text-sm text-rose-700">{error}</p><button onClick={() => loadResources()} className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-bold text-rose-700">Try again</button></section>}
      {loading ? <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="h-48 animate-pulse bg-slate-100" /><div className="space-y-3 p-4"><div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" /><div className="h-3 w-full animate-pulse rounded bg-slate-100" /><div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" /></div></div>)}</div> : visibleResources.length ? <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{visibleResources.map((resource) => {
        const visual = categoryVisuals[resource.category] || categoryVisuals['Study Guides']
        const Icon = visual.icon
        const isOwner = resource.uploaderClerkId === userId
        const isSaved = savedIds.includes(resource._id)
        return <article key={resource._id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl"><button type="button" onClick={() => setSelectedResource(resource)} className="relative block w-full text-left"><CategoryArtwork resource={resource} /><span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-black text-slate-700 shadow-sm"><Icon size={12} />{fileFormat(resource)}</span></button><div className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-indigo-700">{categoryLabel(resource.category)}</span><h3 className="mt-2 line-clamp-2 text-base font-bold leading-6 text-slate-900">{resource.title}</h3></div><button type="button" onClick={() => handleToggleSaved(resource)} disabled={savingId === resource._id} aria-label={isSaved ? 'Remove from saved' : 'Save resource'} className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${isSaved ? 'bg-rose-50 text-rose-600' : 'text-slate-400 hover:bg-indigo-50 hover:text-indigo-700'}`}><Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} /></button></div><p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">{resource.description || 'Explore this student-shared academic resource.'}</p><div className="mt-3 flex flex-wrap gap-1.5"><span className={`rounded-md px-2 py-1 text-[10px] font-semibold ${visual.paper} ${visual.ink}`}>{resource.subject}</span>{resource.semester && <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{resource.semester}</span>}{resource.academicYear && <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{resource.academicYear}</span>}</div><div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"><div className="flex min-w-0 items-center gap-2"><span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-[10px] font-bold text-indigo-700">{resource.uploaderAvatar ? <img src={resource.uploaderAvatar} alt="" loading="lazy" className="h-full w-full object-cover" /> : resource.uploaderName?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('') || 'CL'}</span><div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-700">{resource.uploaderName || 'Campus student'}</p><p className="text-[10px] text-slate-400">{resource.createdAt ? new Date(resource.createdAt).toLocaleDateString('en-IN') : 'Shared on campus'}</p></div></div><div className="shrink-0 text-right"><p className="text-xs font-bold text-slate-700">{(resource.downloads || 0).toLocaleString()}</p><p className="text-[9px] text-slate-400">downloads{resource.fileAttachment?.bytes ? ` · ${formatBytes(resource.fileAttachment.bytes)}` : ''}</p></div></div><div className="mt-3 grid grid-cols-[1fr_auto] gap-2"><button onClick={() => setSelectedResource(resource)} className="rounded-xl border border-indigo-200 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50">View details</button><button onClick={() => handleDownload(resource)} disabled={downloadingId === resource._id} aria-label="Download resource" className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"><Download size={14} />{downloadingId === resource._id ? '…' : 'Download'}</button></div>{isOwner && <div className="mt-2 flex justify-end gap-3"><button onClick={() => openEdit(resource)} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-indigo-700"><Pencil size={12} />Edit upload</button><button onClick={() => handleDelete(resource)} disabled={deletingId === resource._id} className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-500 hover:text-rose-700"><Trash2 size={12} />Delete</button></div>}</div></article>
      })}</div> : <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-500"><BookOpen size={26} /></span><h2 className="mt-4 font-bold text-slate-900">{view === 'saved' ? "You haven't saved any academic resources yet." : view === 'mine' ? "You haven't shared any study materials yet." : 'No study materials found.'}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{view === 'all' ? 'Try changing your filters, or upload the first resource for your campus.' : 'Saved resources and your uploads will appear here.'}</p><button onClick={view === 'all' ? openCreate : clearFilters} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white">{view === 'all' ? 'Add a resource' : 'Clear filters'}</button></section>}
    </main>

    <aside className="hidden space-y-4 xl:block"><section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-2"><Sparkles size={16} className="text-indigo-600" /><h2 className="text-sm font-bold text-slate-900">Recently uploaded</h2></div><div className="mt-3 space-y-3">{recentResources.length ? recentResources.map((resource) => <button key={resource._id} onClick={() => setSelectedResource(resource)} className="flex w-full items-center gap-3 text-left"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${categoryVisuals[resource.category]?.paper || 'bg-indigo-50'} ${categoryVisuals[resource.category]?.ink || 'text-indigo-700'}`}>{(() => { const Icon = categoryVisuals[resource.category]?.icon || BookOpen; return <Icon size={17} /> })()}</span><span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-800">{resource.title}</span><span className="mt-1 block truncate text-[10px] text-slate-400">{resource.subject} · {resource.category}</span></span></button>) : <p className="text-xs text-slate-400">New materials will show up here.</p>}</div></section><section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-2"><Download size={15} className="text-emerald-600" /><h2 className="text-sm font-bold text-slate-900">Most downloaded</h2></div><div className="mt-3 space-y-3">{mostDownloaded.length ? mostDownloaded.map((resource) => <button key={resource._id} onClick={() => setSelectedResource(resource)} className="flex w-full items-center justify-between gap-3 text-left"><span className="min-w-0 truncate text-xs font-semibold text-slate-700">{resource.title}</span><span className="shrink-0 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">{resource.downloads || 0}</span></button>) : <p className="text-xs text-slate-400">Download activity will show here.</p>}</div></section><section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-2"><GraduationCap size={16} className="text-violet-600" /><h2 className="text-sm font-bold text-slate-900">Popular subjects</h2></div><div className="mt-3 space-y-2">{popularSubjects.length ? popularSubjects.map((item) => <button key={item.name} onClick={() => setSubject(item.name)} className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-xs hover:bg-violet-50"><span className="font-medium text-slate-700">{item.name}</span><span className="text-slate-400">{item.count}</span></button>) : <p className="text-xs text-slate-400">Subjects appear as materials are added.</p>}</div></section></aside>
    </div>

    {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) resetForm() }}><section role="dialog" aria-modal="true" aria-labelledby="academic-form-title" className="my-auto max-h-[94vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"><div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.17em] text-indigo-600">Share knowledge</p><h2 id="academic-form-title" className="mt-1 text-xl font-bold text-slate-900">{editingResource ? 'Edit resource' : 'Add academic resource'}</h2><p className="mt-1 text-xs text-slate-500">Provide a document link or upload a file students can use.</p></div><button type="button" onClick={resetForm} disabled={submitting} aria-label="Close upload form" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div><form onSubmit={handleSubmit} className="max-h-[calc(94vh-86px)] space-y-4 overflow-y-auto p-5 sm:p-6"><div className="grid gap-4 sm:grid-cols-2"><label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Resource title *</span><input name="title" required maxLength={150} defaultValue={editingResource?.title || ''} placeholder="e.g. Data Structures Complete Notes" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></label><label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Description <span className="font-normal text-slate-400">(up to 1000 characters)</span></span><textarea name="description" rows={3} maxLength={1000} defaultValue={editingResource?.description || ''} placeholder="What will students learn from this material?" className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /></label><CustomOptionSelect label="Category *" value={formCategory} customValue={customCategory} onChange={setFormCategory} onCustomChange={setCustomCategory} options={categories.filter((item) => item !== 'Other')} required /><label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Subject *</span><input name="subject" required maxLength={150} defaultValue={editingResource?.subject || ''} placeholder="e.g. Mathematics" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></label><label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Department</span><input name="department" maxLength={120} defaultValue={editingResource?.department || ''} placeholder="e.g. Computer Science" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></label><div><CustomOptionSelect label="Semester" value={formSemester} customValue={customSemester} onChange={setFormSemester} onCustomChange={setCustomSemester} options={Array.from({ length: 8 }, (_, index) => `Semester ${index + 1}`)} emptyLabel="Select semester" maxLength={40} /></div><label><span className="mb-1.5 block text-xs font-semibold text-slate-700">Academic year</span><input name="academicYear" maxLength={40} defaultValue={editingResource?.academicYear || ''} placeholder="e.g. 2025-2026" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></label><label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Tags <span className="font-normal text-slate-400">(comma separated)</span></span><input name="tags" maxLength={800} defaultValue={editingResource?.tags?.join(', ') || ''} placeholder="algorithms, exam prep, unit 3" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /></label></div>
      <div className="grid gap-4 md:grid-cols-2"><div className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-4" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files?.[0]; if (validateSelectedFile(file, false)) setDocumentFile(file || null) }}><div className="flex items-center gap-2"><Upload size={16} className="text-indigo-600" /><p className="text-xs font-bold text-slate-800">Resource document</p></div><input ref={documentInputRef} type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/zip" className="mt-3 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white" onChange={(event) => { const file = event.target.files?.[0]; if (validateSelectedFile(file, false)) setDocumentFile(file || null) }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files?.[0]; if (validateSelectedFile(file, false)) setDocumentFile(file || null) }} /><p className="mt-2 text-[10px] leading-4 text-slate-500">PDF, DOC, DOCX, PPT, PPTX, or ZIP · up to 5 MB. Selecting a file replaces the current document.</p>{documentFile ? <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white p-2.5"><span className="min-w-0 truncate text-xs font-semibold text-slate-700">{documentFile.name} · {formatBytes(documentFile.size)}</span><button type="button" onClick={() => { setDocumentFile(null); if (documentInputRef.current) documentInputRef.current.value = '' }} aria-label="Remove document" className="rounded-lg p-1 text-rose-500"><X size={14} /></button></div> : editingResource?.fileName && <p className="mt-3 truncate text-xs text-slate-600">Current file: {editingResource.fileName}</p>}</div><div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/40 p-4" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files?.[0]; if (validateSelectedFile(file, true)) setCoverFile(file || null) }}><div className="flex items-center gap-2"><ImagePlus size={16} className="text-violet-600" /><p className="text-xs font-bold text-slate-800">Cover image <span className="font-normal text-slate-400">(optional)</span></p></div><input type="file" accept="image/jpeg,image/png,image/webp" className="mt-3 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white" onChange={(event) => { const file = event.target.files?.[0]; if (validateSelectedFile(file, true)) setCoverFile(file || null) }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files?.[0]; if (validateSelectedFile(file, true)) setCoverFile(file || null) }} /><p className="mt-2 text-[10px] text-slate-500">JPEG, PNG, or WebP · up to 1.5 MB.</p>{coverFile && <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-2"><img src={coverPreview} alt="Selected cover preview" className="h-14 w-20 rounded-lg object-cover" /><span className="min-w-0 truncate text-xs font-semibold text-violet-700">{coverFile.name} · {formatBytes(coverFile.size)}</span></div>}{editingResource?.coverImageUrl && !coverFile && <p className="mt-2 text-xs text-slate-600">Current cover will be kept.</p>}</div></div>
      <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Or use a shareable URL</span><input name="resourceUrl" type="url" defaultValue={editingResource?.resourceUrl || ''} placeholder="https://…" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400" /><span className="mt-1 block text-[10px] text-slate-400">If you upload a document, its secure file URL is used automatically.</span></label><input name="fileName" type="hidden" defaultValue={editingResource?.fileName || ''} />
      {submitting && <div className="space-y-1"><div className="h-1.5 overflow-hidden rounded-full bg-indigo-100"><div className="h-full animate-pulse rounded-full bg-indigo-600 transition-all" style={{ width: `${formProgress}%` }} /></div><p className="text-[10px] text-slate-500">{formProgress < 45 ? 'Preparing your files…' : 'Publishing to the campus library…'}</p></div>}<div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row"><button type="button" onClick={resetForm} disabled={submitting} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{submitting ? <LoaderCircle size={15} className="animate-spin" /> : <Upload size={15} />}{submitting ? 'Publishing…' : editingResource ? 'Save changes' : 'Publish resource'}</button></div></form></section></div>}
    <ResourceModal resource={selectedResource ? { ...selectedResource, relatedResources: resources.filter((item) => item._id !== selectedResource._id && (item.subject === selectedResource.subject || item.category === selectedResource.category)).slice(0, 3) } : null} onClose={() => setSelectedResource(null)} onRelated={setSelectedResource} onDownload={handleDownload} onToggleSave={handleToggleSaved} onEdit={openEdit} onDelete={handleDelete} onReport={handleReport} isOwner={selectedResource?.uploaderClerkId === userId} isSaved={selectedResource ? savedIds.includes(selectedResource._id) : false} busy={Boolean(downloadingId || savingId)} />
  </div>
}
