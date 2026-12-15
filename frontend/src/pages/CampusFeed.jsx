import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@clerk/react'
import {
  ArrowRight, Bookmark, CalendarDays, Clock3, FileText, Flag, Flame, GraduationCap,
  Heart, Megaphone, MessageCircle, MoreHorizontal, Pencil, Plus, RefreshCw,
  Paperclip, Search, Send, Share2, Sparkles, Trash2, X, Users,
} from 'lucide-react'
import toast from 'react-hot-toast'
import useDebounce from '../hooks/useDebounce'
import CustomOptionSelect from '../components/CustomOptionSelect'
import { resolveCustomOption } from '../utils/customOptions'
import {
  addCampusPostComment, createCampusPost, getCampusPosts, getEvents,
  getStudyGroups, toggleCampusPostLike, getCampusStudents, toggleStudentFollow,
  getMyFollowing, toggleCampusPostReaction, toggleCampusPostBookmark,
  voteCampusPoll, updateCampusPost, deleteCampusPost, reportCampusPost,
  replyToCampusComment, updateCampusComment, deleteCampusComment,
  toggleCampusCommentLike,
  getMyCampusBookmarks,
} from '../services/api'

const categories = [
  { label: 'All posts', value: 'All Posts' },
  { label: 'Academic', value: 'Academic' },
  { label: 'Announcements', value: 'Announcement' },
  { label: 'General', value: 'General' },
]

function initialsFor(name = '') {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'ST'
}

function formatPostTime(value) {
  if (!value) return 'Recently'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function Avatar({ post }) {
  if (post.avatar) return <img src={post.avatar} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white" />
  return <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-sm font-bold text-indigo-700 ring-2 ring-white">{post.initials || initialsFor(post.author)}</div>
}

function LoadingCard() {
  return <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex items-center gap-3"><div className="h-12 w-12 rounded-full bg-slate-100" /><div className="flex-1"><div className="h-3 w-36 rounded bg-slate-100" /><div className="mt-2 h-2.5 w-24 rounded bg-slate-100" /></div></div><div className="mt-6 h-4 w-28 rounded bg-slate-100" /><div className="mt-3 h-3 w-full rounded bg-slate-100" /><div className="mt-2 h-3 w-4/5 rounded bg-slate-100" /><div className="mt-6 h-10 rounded-xl bg-slate-100" /></div>
}

function PostAttachments({ attachments = [] }) {
  if (!attachments.length) return null
  const images = attachments.filter((item) => item.mimeType?.startsWith('image/'))
  const presentations = attachments.filter((item) => ['application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'].includes(item.mimeType))
  const documents = attachments.filter((item) => !item.mimeType?.startsWith('image/') && !presentations.includes(item))
  return <div className="mt-4 space-y-3">
    {images.length > 0 && <div className={`grid gap-2 ${images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>{images.map((item) => <a key={item._id || item.publicId || item.url} href={item.url} target="_blank" rel="noreferrer" aria-label={`Open image ${item.name}`} className="overflow-hidden rounded-xl bg-slate-100"><img src={item.url} alt={item.name} loading="lazy" className="max-h-[420px] w-full object-cover transition hover:scale-[1.01]" /></a>)}</div>}
    {presentations.map((item) => <section key={item._id || item.publicId || item.url} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"><div className="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-2.5"><FileText size={18} className="shrink-0 text-indigo-600" /><span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700">{item.name}</span><a href={item.url} download={item.name} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700">Download</a></div><iframe title={`Preview ${item.name}`} src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(item.url)}`} className="h-72 w-full bg-white sm:h-96" loading="lazy" /></section>)}
    {documents.length > 0 && <div className="space-y-2">{documents.map((item) => <a key={item._id || item.publicId || item.url} href={item.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-indigo-600"><FileText size={18} /></span><span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700">{item.name}</span><span className="text-[10px] font-bold uppercase text-indigo-600">Open</span></a>)}</div>}
  </div>
}

function PollCard({ post, onVote }) {
  const poll = post.poll
  const closed = poll.expiresAt && new Date(poll.expiresAt) <= new Date()
  return <section className="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-indigo-700"><Users size={14} />Campus poll</div><h3 className="mt-2 text-sm font-bold text-slate-900">{poll.question}</h3><div className="mt-3 space-y-2">{poll.options.map((option, index) => { const percentage = poll.totalVotes ? Math.round(option.votes * 100 / poll.totalVotes) : 0; return <button key={`${index}-${option.text}`} type="button" disabled={poll.voted || closed} onClick={() => onVote(post, index)} className={`relative w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${poll.voted && poll.selectedOption === index ? 'border-indigo-300 bg-white text-indigo-800' : 'border-slate-200 bg-white/80 text-slate-700 hover:border-indigo-200'} disabled:cursor-default`}><span className="absolute inset-y-0 left-0 bg-indigo-100/70 transition-all" style={{ width: poll.voted ? `${percentage}%` : 0 }} /><span className="relative flex items-center justify-between gap-3"><span>{option.text}</span>{poll.voted && <span>{percentage}% · {option.votes}</span>}</span></button> })}</div><p className="mt-2 text-[10px] text-slate-500">{poll.totalVotes || 0} votes{closed ? ' · Poll closed' : poll.expiresAt ? ` · Ends ${new Date(poll.expiresAt).toLocaleDateString('en-IN')}` : poll.voted ? ' · Your vote is recorded' : ' · One vote per student'}</p></section>
}

function FeedPost({ post, onLike, onComment, onReaction, onBookmark, onPollVote, onEdit, onDelete, onReport, onReply, onCommentLike, onEditComment, onDeleteComment, currentUserId, liking, commenting }) {
  const [commentOpen, setCommentOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [reactionMenuOpen, setReactionMenuOpen] = useState(false)
  const [postMenuOpen, setPostMenuOpen] = useState(false)
  const [replyTarget, setReplyTarget] = useState(null)
  const [replyDraft, setReplyDraft] = useState('')
  const [editingComment, setEditingComment] = useState(null)
  const [editDraft, setEditDraft] = useState('')
  const comments = Array.isArray(post.commentItems) ? post.commentItems : []
  const isOwner = Boolean(post.isOwner || (currentUserId && post.authorClerkId === currentUserId))

  async function submitComment(event) {
    event.preventDefault()
    const content = draft.trim()
    if (!content) return
    const added = await onComment(post, content)
    if (added) setDraft('')
  }

  async function sharePost() {
    const url = `${window.location.origin}/feed#post-${post._id || post.id}`
    try {
      if (navigator.share) await navigator.share({ title: post.title, text: post.content, url })
      else if (navigator.clipboard) { await navigator.clipboard.writeText(url); toast.success('Post link copied.') }
      else toast.error('Sharing is unavailable in this browser.')
    } catch (error) {
      if (error.name !== 'AbortError') toast.error('Could not share this post.')
    }
  }

  return (
    <article id={`post-${post._id || post.id}`} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:border-indigo-100 hover:shadow-lg">
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Avatar post={post} />
          <div className="min-w-0 flex-1 pt-0.5">
            {post.authorClerkId ? <Link to={`/students/${encodeURIComponent(post.authorClerkId)}`} className="block truncate text-sm font-bold text-slate-900 hover:text-indigo-700">{post.author || 'Campus member'}</Link> : <p className="truncate text-sm font-bold text-slate-900">{post.author || 'Campus member'}</p>}
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500"><span>{post.department || 'Campus community'}</span><span aria-hidden="true">·</span><Clock3 size={12} /><time dateTime={post.createdAt}>{formatPostTime(post.createdAt)}</time></p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${post.category === 'Announcement' ? 'bg-amber-50 text-amber-700' : post.category === 'Academic' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>{post.category || 'General'}</span>
        </div>

        {post.poll?.question && <PollCard post={post} onVote={onPollVote} />}

        <div className="mt-5">
          <h2 className="text-base font-bold leading-6 text-slate-900 sm:text-lg">{post.title}</h2>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{post.content}</p>
          {(post.content || '').match(/#[\p{L}\p{N}_]+/gu)?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{[...new Set((post.content || '').match(/#[\p{L}\p{N}_]+/gu))].map((tag) => <span key={tag} className="text-xs font-semibold text-indigo-600">{tag}</span>)}</div>}
          <PostAttachments attachments={post.attachments} />
        </div>

        <div className="mt-5 flex items-center justify-between border-b border-slate-100 pb-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><Heart size={14} className={post.liked ? 'fill-rose-500 text-rose-500' : 'text-slate-400'} />{post.likes || 0} {(post.likes || 0) === 1 ? 'like' : 'likes'}</span>
          <button type="button" onClick={() => { setCommentOpen((open) => !open); }} className="rounded-md px-2 py-1 transition hover:bg-indigo-50 hover:text-indigo-700">{post.comments || 0} {(post.comments || 0) === 1 ? 'comment' : 'comments'}</button>
        </div>

        <div className="grid grid-cols-3 gap-1 pt-2 sm:gap-2">
          <button type="button" disabled={liking} onClick={() => onLike(post)} aria-pressed={Boolean(post.liked)} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition sm:text-sm ${post.liked ? 'bg-rose-50 text-rose-600' : 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'} disabled:opacity-60`}><Heart size={17} fill={post.liked ? 'currentColor' : 'none'} />{liking ? 'Saving…' : 'Like'}</button>
          <button type="button" onClick={() => setCommentOpen((open) => !open)} aria-expanded={commentOpen} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl text-xs font-semibold text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700 sm:text-sm"><MessageCircle size={17} />Comment</button>
          <button type="button" onClick={sharePost} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl text-xs font-semibold text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700 sm:text-sm"><Share2 size={17} />Share</button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <div className="relative"><button type="button" aria-expanded={reactionMenuOpen} onClick={() => setReactionMenuOpen((open) => !open)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"><Sparkles size={15} />{post.userReaction || 'React'}</button>{reactionMenuOpen && <div className="absolute bottom-full left-0 z-10 mb-2 flex gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">{['Like', 'Love', 'Helpful', 'Celebrate'].map((reaction) => <button key={reaction} type="button" title={reaction} aria-label={`${reaction} reaction`} onClick={() => { onReaction(post, reaction); setReactionMenuOpen(false) }} className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition hover:bg-indigo-50 ${post.userReaction === reaction ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'}`}>{reaction === 'Like' ? '👍' : reaction === 'Love' ? '💜' : reaction === 'Helpful' ? '💡' : '🎉'}<span className="sr-only">{reaction}</span></button>)}</div>}</div>
          <button type="button" onClick={() => onBookmark(post)} aria-pressed={Boolean(post.bookmarked)} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${post.bookmarked ? 'bg-amber-50 text-amber-700' : 'text-slate-500 hover:bg-amber-50 hover:text-amber-700'}`}><Bookmark size={15} fill={post.bookmarked ? 'currentColor' : 'none'} />{post.bookmarked ? 'Saved' : 'Save'}</button>
          <div className="relative ml-auto">
            <button type="button" onClick={() => setPostMenuOpen((open) => !open)} aria-label="Post options" aria-haspopup="menu" aria-expanded={postMenuOpen} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><MoreHorizontal size={17} /></button>
            {postMenuOpen && <div role="menu" className="absolute right-0 top-full z-20 mt-1 min-w-36 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
              <button type="button" role="menuitem" onClick={() => { setPostMenuOpen(false); setCommentOpen(true); document.getElementById(`comment-${post._id || post.id}`)?.focus() }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"><MessageCircle size={14} />Reply</button>
              {isOwner ? <>
                <button type="button" role="menuitem" onClick={() => { setPostMenuOpen(false); onEdit(post) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"><Pencil size={14} />Edit</button>
                <button type="button" role="menuitem" onClick={() => { setPostMenuOpen(false); onDelete(post) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"><Trash2 size={14} />Delete</button>
              </> : <button type="button" role="menuitem" onClick={() => { setPostMenuOpen(false); onReport(post) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-600"><Flag size={14} />Report</button>}
            </div>}
          </div>
        </div>
      </div>

      {commentOpen && <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
        {comments.length > 0 ? <div className="mb-4 space-y-3">{comments.map((comment) => <div key={comment._id || comment.id || comment.createdAt} className="flex gap-2.5"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700">{initialsFor(comment.authorName)}</div><div className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5"><div className="flex flex-wrap items-baseline justify-between gap-x-3"><p className="text-xs font-bold text-slate-800">{comment.authorName || 'Campus member'}</p><time className="text-[10px] text-slate-400" dateTime={comment.createdAt}>{formatPostTime(comment.createdAt)}</time></div>{editingComment === comment._id ? <form onSubmit={async (event) => { event.preventDefault(); if (await onEditComment(post, comment, editDraft)) setEditingComment(null) }} className="mt-2 flex gap-2"><input value={editDraft} onChange={(event) => setEditDraft(event.target.value)} maxLength={1000} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs" /><button className="text-xs font-semibold text-indigo-600">Save</button><button type="button" onClick={() => setEditingComment(null)} className="text-xs text-slate-400">Cancel</button></form> : <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">{comment.content}</p>}<div className="mt-2 flex flex-wrap items-center gap-3"><button type="button" onClick={() => onCommentLike(post, comment)} className={`text-[10px] font-semibold ${comment.liked ? 'text-rose-600' : 'text-slate-400 hover:text-rose-600'}`}><Heart size={11} className="mr-1 inline" fill={comment.liked ? 'currentColor' : 'none'} />{comment.likes || 0}</button><button type="button" onClick={() => { setReplyTarget(replyTarget === comment._id ? null : comment._id); setReplyDraft('') }} className="text-[10px] font-semibold text-slate-400 hover:text-indigo-600">Reply</button>{comment.authorClerkId === currentUserId && <><button type="button" onClick={() => { setEditingComment(comment._id); setEditDraft(comment.content) }} className="text-[10px] font-semibold text-slate-400 hover:text-indigo-600">Edit</button><button type="button" onClick={() => onDeleteComment(post, comment)} className="text-[10px] font-semibold text-slate-400 hover:text-rose-600">Delete</button></>}</div>{comment.replies?.map((reply) => <div key={reply._id} className="mt-3 border-l-2 border-indigo-100 pl-3"><p className="text-[11px] font-bold text-slate-700">{reply.authorName} <time className="ml-1 font-normal text-slate-400">{formatPostTime(reply.createdAt)}</time></p><p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{reply.content}</p></div>)}{replyTarget === comment._id && <form onSubmit={async (event) => { event.preventDefault(); if (await onReply(post, comment, replyDraft)) { setReplyTarget(null); setReplyDraft('') } }} className="mt-3 flex gap-2"><input value={replyDraft} onChange={(event) => setReplyDraft(event.target.value)} maxLength={1000} placeholder={`Reply to ${comment.authorName || 'student'}…`} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs" /><button type="submit" disabled={!replyDraft.trim()} aria-label="Send reply" className="rounded-lg bg-indigo-600 px-3 text-white disabled:opacity-50"><Send size={13} /></button></form>}</div></div>)}</div> : <p className="mb-3 text-xs text-slate-500">Join the conversation with a thoughtful comment.</p>}
        <form onSubmit={submitComment} className="flex items-end gap-2"><label className="sr-only" htmlFor={`comment-${post._id || post.id}`}>Write a comment</label><textarea id={`comment-${post._id || post.id}`} rows={1} maxLength={1000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a comment…" className="max-h-24 min-h-10 flex-1 resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" /><button type="submit" disabled={!draft.trim() || commenting} aria-label="Send comment" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{commenting ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}</button></form>
      </div>}
    </article>
  )
}

export default function CampusFeed() {
  const { getToken, userId } = useAuth()
  const [posts, setPosts] = useState([])
  const [events, setEvents] = useState([])
  const [groups, setGroups] = useState([])
  const [students, setStudents] = useState([])
  const [followingIds, setFollowingIds] = useState([])
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [category, setCategory] = useState('All Posts')
  const [sort, setSort] = useState('recent')
  const [feedMode, setFeedMode] = useState('all')
  const [pollExpiresAt, setPollExpiresAt] = useState('')
  const [pagination, setPagination] = useState({ page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [showComposer, setShowComposer] = useState(false)
  const [editingPost, setEditingPost] = useState(null)
  const [pollEnabled, setPollEnabled] = useState(false)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [attachmentDrafts, setAttachmentDrafts] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', content: '', category: 'General' })
  const [customPostCategory, setCustomPostCategory] = useState('')
  const [likingIds, setLikingIds] = useState([])
  const [commentingIds, setCommentingIds] = useState([])
  const feedRequestId = useRef(0)

  const loadFeed = useCallback(async ({ page = 1, append = false, refresh = false } = {}) => {
    const requestId = ++feedRequestId.current
    if (refresh) setRefreshing(true)
    else if (!append) setLoading(true)
    setError('')
    try {
      const token = await getToken()
      const params = {
        page,
        limit: 10,
        sort,
        ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
        ...(category !== 'All Posts' ? { category } : {}),
        ...(feedMode === 'following' ? { feed: 'following' } : {}),
      }
      const result = feedMode === 'bookmarks'
        ? await getMyCampusBookmarks(token)
        : await getCampusPosts(token, params)
      if (requestId !== feedRequestId.current) return
      setPosts((current) => append ? [...current, ...(result.posts || [])] : result.posts || [])
      setPagination(feedMode === 'bookmarks' ? { page: 1, pages: 1 } : result.pagination || { page: 1, pages: 1 })
    } catch (requestError) {
      if (requestId !== feedRequestId.current) return
      setError(requestError.response?.data?.message || 'Could not load the campus feed. Try again.')
    } finally {
      if (requestId === feedRequestId.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [getToken, debouncedSearch, category, sort, feedMode])

  async function handleAttachmentSelection(event) {
    const selected = [...(event.target.files || [])]
    event.target.value = ''
    if (!selected.length) return
    const allowedTypes = new Set([
      'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
      'application/pdf', 'text/plain', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ])
    if (selected.some((file) => !allowedTypes.has(file.type))) return toast.error('Choose an image, PDF, text, or Word/PowerPoint document.')
    if (selected.some((file) => file.size > 2 * 1024 * 1024)) return toast.error('Each attachment must be 2 MB or smaller.')
    if (attachmentDrafts.length + selected.length > 4) return toast.error('A post can include up to 4 attachments.')
    if ([...attachmentDrafts, ...selected].reduce((total, file) => total + (file.size || 0), 0) > 6 * 1024 * 1024) return toast.error('Attachments must total 6 MB or less.')
    try {
      const additions = await Promise.all(selected.map((file) => new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve({ name: file.name, mimeType: file.type, size: file.size, dataUrl: reader.result })
        reader.onerror = () => reject(new Error(`Could not read ${file.name}.`))
        reader.readAsDataURL(file)
      })))
      setAttachmentDrafts((current) => [...current, ...additions])
    } catch (readError) { toast.error(readError.message || 'Could not read selected files.') }
  }

  useEffect(() => { loadFeed() }, [loadFeed])

  useEffect(() => {
    let active = true
    Promise.allSettled([getEvents(), getStudyGroups(), getToken()]).then(async ([eventResult, groupResult, tokenResult]) => {
      if (!active) return
      setEvents(eventResult.status === 'fulfilled' ? eventResult.value.events || [] : [])
      setGroups(groupResult.status === 'fulfilled' ? groupResult.value.groups || [] : [])
      if (tokenResult.status === 'fulfilled' && tokenResult.value) {
        const [studentResult, followingResult] = await Promise.allSettled([getCampusStudents(tokenResult.value, { limit: 5 }), getMyFollowing(tokenResult.value)])
        if (!active) return
        setStudents(studentResult.status === 'fulfilled' ? studentResult.value.students || [] : [])
        setFollowingIds(followingResult.status === 'fulfilled' ? followingResult.value.following || [] : [])
      }
    })
    return () => { active = false }
  }, [getToken])

  const filteredPosts = posts
  const postCategories = useMemo(() => [...new Set([...categories.filter((item) => item.value !== 'All Posts').map((item) => item.value), ...posts.map((post) => post.category).filter(Boolean)])], [posts])

  const trendingTopics = useMemo(() => {
    const counts = new Map()
    posts.forEach((post) => (post.content || '').match(/#[\p{L}\p{N}_]+/gu)?.forEach((tag) => {
      const normalized = tag.toLowerCase()
      const entry = counts.get(normalized) || { label: tag, count: 0 }
      entry.count += 1
      counts.set(normalized, entry)
    }))
    return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, 5)
  }, [posts])

  const upcomingEvents = useMemo(() => {
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)
    return events.filter((event) => event.date && new Date(`${event.date}T12:00:00`) >= startOfToday).slice(0, 3)
  }, [events])
  const announcementPosts = useMemo(() => posts.filter((post) => post.category === 'Announcement').slice(0, 2), [posts])

  async function handleLike(post) {
    const id = post._id || post.id
    if (!id || likingIds.includes(id)) return
    setLikingIds((current) => [...current, id])
    try {
      const token = await getToken()
      const result = await toggleCampusPostLike(id, token)
      setPosts((current) => current.map((item) => (item._id || item.id) === id ? { ...item, liked: result.liked, likes: result.likes } : item))
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Could not update your like.')
    } finally {
      setLikingIds((current) => current.filter((itemId) => itemId !== id))
    }
  }

  async function handleReaction(post, type) {
    const id = post._id || post.id
    try {
      const token = await getToken()
      const result = await toggleCampusPostReaction(id, type, token)
      setPosts((current) => current.map((item) => (item._id || item.id) === id ? { ...item, userReaction: result.userReaction, reactions: result.reactionCounts, likes: result.likes, liked: Boolean(result.userReaction === 'Like') } : item))
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not save your reaction.') }
  }

  async function handleBookmark(post) {
    const id = post._id || post.id
    try {
      const token = await getToken()
      const result = await toggleCampusPostBookmark(id, token)
      setPosts((current) => feedMode === 'bookmarks' && !result.bookmarked ? current.filter((item) => (item._id || item.id) !== id) : current.map((item) => (item._id || item.id) === id ? { ...item, bookmarked: result.bookmarked } : item))
      toast.success(result.bookmarked ? 'Post saved to bookmarks.' : 'Post removed from bookmarks.')
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not update bookmark.') }
  }

  async function handlePollVote(post, optionIndex) {
    try {
      const token = await getToken()
      const result = await voteCampusPoll(post._id || post.id, optionIndex, token)
      setPosts((current) => current.map((item) => (item._id || item.id) === (post._id || post.id) ? { ...item, poll: result.poll } : item))
      toast.success('Your vote has been recorded.')
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not submit your vote.') }
  }

  function beginCreatePost() {
    setEditingPost(null)
    setNewPost({ title: '', content: '', category: 'General' })
    setCustomPostCategory('')
    setPollEnabled(false)
    setPollQuestion('')
    setPollOptions(['', ''])
    setPollExpiresAt('')
    setAttachmentDrafts([])
    setShowComposer(true)
  }

  function beginEdit(post) {
    setEditingPost(post)
    setAttachmentDrafts([])
    setNewPost({ title: post.title || '', content: post.content || '', category: post.category || 'General' })
    setCustomPostCategory(post.category && !['Academic', 'Announcement', 'General'].includes(post.category) ? post.category : '')
    setPollEnabled(Boolean(post.poll?.question))
    setPollQuestion(post.poll?.question || '')
    setPollOptions(post.poll?.options?.map((option) => option.text) || ['', ''])
    setPollExpiresAt(post.poll?.expiresAt ? new Date(new Date(post.poll.expiresAt).getTime() - new Date(post.poll.expiresAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')
    setShowComposer(true)
  }

  async function handleDelete(post) {
    if (!window.confirm('Delete this post? This action cannot be undone.')) return
    try {
      const token = await getToken()
      await deleteCampusPost(post._id || post.id, token)
      setPosts((current) => current.filter((item) => (item._id || item.id) !== (post._id || post.id)))
      toast.success('Post deleted.')
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not delete the post.') }
  }

  async function handleReport(post) {
    const reason = window.prompt('Why are you reporting this post?')
    if (!reason?.trim()) return
    try {
      const token = await getToken()
      await reportCampusPost(post._id || post.id, reason.trim(), token)
      toast.success('Report sent to the campus moderation team.')
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not submit the report.') }
  }

  async function handleReply(post, comment, content) {
    try {
      const token = await getToken()
      const result = await replyToCampusComment(post._id || post.id, comment._id, content, token)
      setPosts((current) => current.map((item) => (item._id || item.id) !== (post._id || post.id) ? item : { ...item, commentItems: item.commentItems.map((entry) => entry._id === comment._id ? { ...entry, replies: [...(entry.replies || []), result.reply] } : entry) }))
      return true
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not add the reply.'); return false }
  }

  async function handleEditComment(post, comment, content) {
    try {
      const token = await getToken()
      await updateCampusComment(post._id || post.id, comment._id, content, token)
      setPosts((current) => current.map((item) => (item._id || item.id) !== (post._id || post.id) ? item : { ...item, commentItems: item.commentItems.map((entry) => entry._id === comment._id ? { ...entry, content } : entry) }))
      return true
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not edit comment.'); return false }
  }

  async function handleDeleteComment(post, comment) {
    if (!window.confirm('Delete this comment?')) return
    try {
      const token = await getToken()
      const result = await deleteCampusComment(post._id || post.id, comment._id, token)
      setPosts((current) => current.map((item) => (item._id || item.id) !== (post._id || post.id) ? item : { ...item, comments: result.comments, commentItems: item.commentItems.filter((entry) => entry._id !== comment._id) }))
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not delete comment.') }
  }

  async function handleCommentLike(post, comment) {
    try {
      const token = await getToken()
      const result = await toggleCampusCommentLike(post._id || post.id, comment._id, token)
      setPosts((current) => current.map((item) => (item._id || item.id) !== (post._id || post.id) ? item : { ...item, commentItems: item.commentItems.map((entry) => entry._id === comment._id ? { ...entry, likes: result.likes, liked: result.liked } : entry) }))
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not update comment like.') }
  }

  async function handleFollow(student) {
    try {
      const token = await getToken()
      const result = await toggleStudentFollow(student.clerkId, token)
      setFollowingIds((current) => result.following ? [...current, student.clerkId] : current.filter((id) => id !== student.clerkId))
      setStudents((current) => current.map((item) => item.clerkId === student.clerkId ? { ...item, followersCount: result.followersCount, followedByMe: result.following } : item))
    } catch (requestError) { toast.error(requestError.response?.data?.message || 'Could not update follow.') }
  }

  async function handleComment(post, content) {
    const id = post._id || post.id
    if (!id || commentingIds.includes(id)) return false
    setCommentingIds((current) => [...current, id])
    try {
      const token = await getToken()
      const result = await addCampusPostComment(id, content, token)
      setPosts((current) => current.map((item) => {
        if ((item._id || item.id) !== id) return item
        return { ...item, comments: result.comments, commentItems: [...(item.commentItems || []), result.comment] }
      }))
      toast.success('Comment added.')
      return true
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Could not add your comment.')
      return false
    } finally {
      setCommentingIds((current) => current.filter((itemId) => itemId !== id))
    }
  }

  async function handleCreatePost(event) {
    event.preventDefault()
    const title = newPost.title.trim()
    const content = newPost.content.trim()
    if (!title || !content) return toast.error('Add a title and some post text first.')
    if (title.length > 150 || content.length > 5000) return toast.error('Your title or post text is over the allowed length.')
    const cleanPollOptions = pollOptions.map((option) => option.trim()).filter(Boolean)
    if (pollEnabled && (!pollQuestion.trim() || cleanPollOptions.length < 2)) return toast.error('Add a poll question and at least two answer options.')
    setSubmitting(true)
    try {
      const token = await getToken()
      const expiration = pollExpiresAt ? new Date(pollExpiresAt) : null
      if (expiration && expiration <= new Date()) return toast.error('Choose a future poll closing time.')
      const payload = { title, content, category: resolveCustomOption(newPost.category, customPostCategory), ...(!editingPost && attachmentDrafts.length ? { attachments: attachmentDrafts } : {}), ...(pollEnabled && !editingPost ? { poll: { question: pollQuestion.trim(), options: cleanPollOptions, ...(expiration ? { expiresAt: expiration.toISOString() } : {}) } } : {}) }
      if (editingPost) {
        await updateCampusPost(editingPost._id || editingPost.id, payload, token)
        setPosts((current) => current.map((post) => (post._id || post.id) === (editingPost._id || editingPost.id) ? { ...post, ...payload } : post))
      } else {
        const result = await createCampusPost(payload, token)
        setPosts((current) => [result.post, ...current])
      }
      setNewPost({ title: '', content: '', category: 'General' })
      setCustomPostCategory('')
      setEditingPost(null)
      setPollEnabled(false)
      setPollQuestion('')
      setPollOptions(['', ''])
      setPollExpiresAt('')
      setAttachmentDrafts([])
      setCategory('All Posts')
      setFeedMode('all')
      setSort('recent')
      setSearch('')
      setShowComposer(false)
      toast.success(editingPost ? 'Post updated.' : 'Your post is live.')
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Could not publish your post.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-900/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full border-[36px] border-white/5" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-50"><Sparkles size={14} />YOUR CAMPUS COMMUNITY</span><h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Campus Feed</h1><p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">Ideas, questions, and updates from your campus community.</p></div>
          <button type="button" onClick={beginCreatePost} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-50 hover:shadow-md"><Plus size={18} />Create post</button>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <main className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row"><label className="relative min-w-0 flex-1"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search posts, hashtags, or students…" aria-label="Search campus posts" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-10 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50" />{search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200"><X size={14} /></button>}</label><label className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-500"><span className="whitespace-nowrap">Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort feed posts" className="max-w-36 bg-transparent py-3 text-sm font-semibold text-slate-700 outline-none"><option value="recent">Most recent</option><option value="likes">Most liked</option><option value="comments">Most commented</option></select></label></div>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Feed views">{[{ label: 'Campus-wide', value: 'all' }, { label: 'Following', value: 'following' }, { label: 'Saved', value: 'bookmarks' }].map((item) => <button key={item.value} type="button" role="tab" aria-selected={feedMode === item.value} onClick={() => setFeedMode(item.value)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${feedMode === item.value ? 'bg-violet-600 text-white shadow-sm shadow-violet-600/20' : 'bg-slate-100 text-slate-600 hover:bg-violet-50 hover:text-violet-700'}`}>{item.label}</button>)}</div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Feed categories">{[{ label: 'All posts', value: 'All Posts' }, ...postCategories.map((value) => ({ label: value, value }))].map((item) => <button key={item.value} type="button" role="tab" aria-selected={category === item.value} onClick={() => setCategory(item.value)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${category === item.value ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20' : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'}`}>{item.label}</button>)}</div>
          </section>

          {loading ? <div className="space-y-4" aria-label="Loading posts"><LoadingCard /><LoadingCard /><LoadingCard /></div> : error ? <section className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><RefreshCw size={22} /></div><h2 className="mt-4 font-bold text-slate-900">Feed couldn’t load</h2><p className="mt-1 text-sm text-slate-500">{error}</p><button type="button" onClick={() => loadFeed()} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Try again</button></section> : filteredPosts.length ? <><div className="flex items-center justify-between px-1"><p className="text-xs font-medium text-slate-500">{filteredPosts.length} posts in this view{pagination.total ? ` · ${pagination.total} total` : ''}</p><button type="button" onClick={() => loadFeed({ refresh: true })} disabled={refreshing} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-white hover:text-indigo-700 disabled:opacity-60"><RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />Refresh</button></div><div className="space-y-4">{filteredPosts.map((post) => <FeedPost key={post._id || post.id} post={post} currentUserId={userId} onLike={handleLike} onComment={handleComment} onReaction={handleReaction} onBookmark={handleBookmark} onPollVote={handlePollVote} onEdit={beginEdit} onDelete={handleDelete} onReport={handleReport} onReply={handleReply} onCommentLike={handleCommentLike} onEditComment={handleEditComment} onDeleteComment={handleDeleteComment} liking={likingIds.includes(post._id || post.id)} commenting={commentingIds.includes(post._id || post.id)} />)}</div>{pagination.page < pagination.pages && <button type="button" onClick={() => loadFeed({ page: pagination.page + 1, append: true })} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700"><ArrowRight size={15} />Load more posts</button>}</> : <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500"><MessageCircle size={26} /></div><h2 className="mt-4 text-lg font-bold text-slate-900">{posts.length ? 'No posts match your search' : feedMode === 'following' ? 'Your following feed is quiet' : feedMode === 'bookmarks' ? 'No saved posts yet' : 'Start the conversation'}</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{posts.length ? 'Try another keyword or category, or clear your filters.' : feedMode === 'following' ? 'Follow a few students to see their updates here.' : feedMode === 'bookmarks' ? 'Use the Save button on any post to keep it handy here.' : 'Ask a question, share a useful update, or invite classmates to collaborate.'}</p><button type="button" onClick={() => { if (search || category !== 'All Posts') { setSearch(''); setCategory('All Posts') } else if (feedMode === 'following' || feedMode === 'bookmarks') { setFeedMode('all') } else { beginCreatePost() } }} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">{posts.length ? 'Clear filters' : feedMode === 'following' || feedMode === 'bookmarks' ? 'Browse campus-wide posts' : <><Plus size={16} />Create the first post</>}</button></section>}
        </main>

        <aside className="space-y-4 xl:sticky xl:top-[96px]">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Flame size={18} className="text-orange-500" /><h2 className="font-bold text-slate-900">Trending topics</h2></div><p className="mt-1 text-xs text-slate-500">Hashtags appearing in live posts</p><div className="mt-4 space-y-1">{trendingTopics.length ? trendingTopics.map((topic) => <button key={topic.label.toLowerCase()} type="button" onClick={() => { setSearch(topic.label); setCategory('All Posts') }} className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition hover:bg-indigo-50"><span className="text-sm font-semibold text-indigo-700">{topic.label}</span><span className="text-[11px] text-slate-400">{topic.count} {topic.count === 1 ? 'post' : 'posts'}</span></button>) : <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">Hashtags from campus posts will show here.</p>}</div></section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><CalendarDays size={18} className="text-indigo-600" /><h2 className="font-bold text-slate-900">Upcoming events</h2></div><Link to="/events" aria-label="View all events" className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"><ArrowRight size={16} /></Link></div><div className="mt-4 space-y-3">{upcomingEvents.length ? upcomingEvents.map((event) => <Link key={event._id || event.id} to="/events" className="block rounded-xl border border-slate-100 p-3 transition hover:border-indigo-100 hover:bg-indigo-50/40"><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">{event.date ? new Date(`${event.date}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Campus event'}{event.time ? ` · ${event.time}` : ''}</p><p className="mt-1 line-clamp-2 text-sm font-semibold text-slate-800">{event.title}</p><p className="mt-1 truncate text-xs text-slate-500">{event.location || 'Campus'}</p></Link>) : <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No upcoming events listed.</p>}</div></section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><GraduationCap size={18} className="text-violet-600" /><h2 className="font-bold text-slate-900">Study groups</h2></div><div className="mt-4 space-y-3">{groups.slice(0, 3).length ? groups.slice(0, 3).map((group) => <Link key={group._id || group.id} to="/study-groups" className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-violet-50"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-xs font-bold text-violet-700">{group.initials || initialsFor(group.name)}</div><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{group.name}</span><span className="mt-1 block truncate text-xs text-slate-500">{group.subject} · {group.members || 0} {(group.members || 0) === 1 ? 'member' : 'members'}</span></span></Link>) : <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No study groups listed yet.</p>}<Link to="/study-groups" className="flex items-center justify-center gap-1 rounded-xl bg-slate-50 py-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50">Explore study groups<ArrowRight size={14} /></Link></div></section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Users size={18} className="text-indigo-600" /><h2 className="font-bold text-slate-900">Students to follow</h2></div><p className="mt-1 text-xs text-slate-500">Visible campus profiles you may know</p><div className="mt-3 space-y-2">{students.filter((student) => !followingIds.includes(student.clerkId)).slice(0, 3).map((student) => <div key={student.clerkId} className="flex items-center gap-2 rounded-xl p-2 hover:bg-slate-50"><div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{student.avatar ? <img src={student.avatar} alt="" loading="lazy" className="h-full w-full object-cover" /> : initialsFor(student.name)}</div><span className="min-w-0 flex-1"><Link to={`/students/${encodeURIComponent(student.clerkId)}`} className="block truncate text-xs font-semibold text-slate-800 hover:text-indigo-700">{student.name}</Link><span className="block truncate text-[10px] text-slate-500">{student.department || student.headline || 'Campus member'}</span></span><button type="button" onClick={() => handleFollow(student)} aria-label={`Follow ${student.name}`} className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100">Follow</button></div>)}{students.filter((student) => !followingIds.includes(student.clerkId)).length === 0 && <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">You’re following all the suggested profiles.</p>}</div></section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Megaphone size={18} className="text-amber-600" /><h2 className="font-bold text-slate-900">Campus announcements</h2></div><div className="mt-3 space-y-2">{announcementPosts.length ? announcementPosts.map((post) => <a key={post._id || post.id} href={`#post-${post._id || post.id}`} className="block rounded-xl bg-amber-50/70 p-3 transition hover:bg-amber-50"><p className="line-clamp-2 text-sm font-semibold text-slate-800">{post.title}</p><p className="mt-1 text-[11px] text-slate-500">{post.author || 'Campus member'} · {formatPostTime(post.createdAt)}</p></a>) : <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No campus announcements in the feed right now.</p>}</div><button type="button" onClick={() => setCategory('Announcement')} className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-slate-50 py-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50">Browse announcements<ArrowRight size={14} /></button></section>

          <section className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm"><div className="flex items-center gap-2"><Megaphone size={17} className="text-violet-300" /><h2 className="font-bold">Good campus conversations</h2></div><p className="mt-2 text-xs leading-5 text-slate-300">Be kind, share useful context, and keep personal information private.</p><button type="button" onClick={beginCreatePost} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-indigo-50"><Plus size={16} />Write a post</button></section>
        </aside>
      </div>

      {showComposer && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setShowComposer(false) }}><section role="dialog" aria-modal="true" aria-labelledby="feed-composer-title" className="my-auto w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl"><div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6"><div><span className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">Campus community</span><h2 id="feed-composer-title" className="mt-1 text-xl font-bold text-slate-900">{editingPost ? 'Edit your post' : 'Create a post'}</h2><p className="mt-1 text-sm text-slate-500">Share a useful thought or update with students.</p></div><button type="button" disabled={submitting} onClick={() => setShowComposer(false)} aria-label="Close composer" className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={19} /></button></div><form onSubmit={handleCreatePost} className="max-h-[calc(100vh-9rem)] space-y-4 overflow-y-auto p-5 sm:p-6"><label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Title</span><input required maxLength={150} value={newPost.title} onChange={(event) => setNewPost((current) => ({ ...current, title: event.target.value }))} placeholder="Give your post a clear title" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /><span className="mt-1 block text-right text-[11px] text-slate-400">{newPost.title.length}/150</span></label><label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Category</span><CustomOptionSelect label="Category" value={newPost.category} customValue={customPostCategory} onChange={(value) => setNewPost((current) => ({ ...current, category: value }))} onCustomChange={setCustomPostCategory} options={["Academic", "Announcement", "General"]} required /></label><label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Post</span><textarea required maxLength={5000} rows={6} value={newPost.content} onChange={(event) => setNewPost((current) => ({ ...current, content: event.target.value }))} placeholder="What would you like your campus to know? Add hashtags to help people find your post." className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50" /><span className="mt-1 block text-right text-[11px] text-slate-400">{newPost.content.length}/5000</span></label>{!editingPost && <section className="rounded-2xl border border-slate-200 p-4"><label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={pollEnabled} onChange={(event) => setPollEnabled(event.target.checked)} className="h-4 w-4 accent-indigo-600" />Add a poll</label>{pollEnabled && <div className="mt-3 space-y-2"><input value={pollQuestion} onChange={(event) => setPollQuestion(event.target.value)} maxLength={300} placeholder="Ask a question" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />{pollOptions.map((option, index) => <div key={index} className="flex gap-2"><input value={option} onChange={(event) => setPollOptions((current) => current.map((value, optionIndex) => optionIndex === index ? event.target.value : value))} maxLength={120} placeholder={`Option ${index + 1}`} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />{pollOptions.length > 2 && <button type="button" aria-label={`Remove option ${index + 1}`} onClick={() => setPollOptions((current) => current.filter((_, optionIndex) => optionIndex !== index))} className="rounded-lg px-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X size={16} /></button>}</div>)}{pollOptions.length < 8 && <button type="button" onClick={() => setPollOptions((current) => [...current, ''])} className="text-xs font-semibold text-indigo-600">+ Add option</button>}<label className="block pt-2"><span className="mb-1 block text-xs font-semibold text-slate-600">Close poll (optional)</span><input type="datetime-local" value={pollExpiresAt} onChange={(event) => setPollExpiresAt(event.target.value)} min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></label></div>}</section>}<section className="rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-700">Attachments</p><p className="mt-1 text-xs text-slate-500">Images and documents · up to 4 files, 2 MB each</p></div><label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"><Paperclip size={14} />Add files<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf,text/plain,.doc,.docx,.ppt,.pptx" multiple disabled={Boolean(editingPost)} onChange={handleAttachmentSelection} className="sr-only" /></label></div>{editingPost && <p className="mt-2 text-[11px] text-slate-500">Attachments can be added when creating a new post.</p>}{attachmentDrafts.length > 0 && <div className="mt-3 space-y-2">{attachmentDrafts.map((attachment, index) => <div key={`${attachment.name}-${index}`} className="flex items-center gap-2 rounded-xl bg-slate-50 p-2">{attachment.mimeType.startsWith("image/") ? <img src={attachment.dataUrl} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <FileText size={18} className="ml-2 text-indigo-600" />}<span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">{attachment.name}</span><button type="button" onClick={() => setAttachmentDrafts((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${attachment.name}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X size={15} /></button></div>)}</div>}</section><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={submitting} onClick={() => { setShowComposer(false); setEditingPost(null) }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">Cancel</button><button type="submit" disabled={submitting || !newPost.title.trim() || !newPost.content.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? <><RefreshCw size={16} className="animate-spin" />Saving…</> : <><Send size={16} />{editingPost ? 'Save changes' : 'Publish post'}</>}</button></div></form></section></div>}
    </div>
  )
}
