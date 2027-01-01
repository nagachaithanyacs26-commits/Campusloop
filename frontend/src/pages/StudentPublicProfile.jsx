import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { ArrowLeft, ArrowUpRight, BookOpen, Heart, LoaderCircle, UserRound, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import { getCampusStudent, toggleStudentFollow } from '../services/api'

export default function StudentPublicProfile() {
  const { clerkId } = useParams()
  const { getToken, userId } = useAuth()
  const [student, setStudent] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingFollow, setSavingFollow] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const token = await getToken()
        const result = await getCampusStudent(clerkId, token)
        if (!active) return
        setStudent(result.student)
        setPosts(result.posts || [])
      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not load this student profile.')
      } finally { if (active) setLoading(false) }
    }
    load()
    return () => { active = false }
  }, [clerkId, getToken])

  async function toggleFollow() {
    setSavingFollow(true)
    try {
      const token = await getToken()
      const result = await toggleStudentFollow(clerkId, token)
      setStudent((current) => ({ ...current, followedByMe: result.following, followersCount: result.followersCount }))
    } catch (error) { toast.error(error.response?.data?.message || 'Could not update follow.') }
    finally { setSavingFollow(false) }
  }

  if (loading) return <div className="flex min-h-72 items-center justify-center text-sm text-slate-500"><LoaderCircle size={18} className="mr-2 animate-spin" />Loading student profile…</div>
  if (!student) return <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center"><UserRound size={30} className="mx-auto text-slate-300" /><h1 className="mt-3 text-lg font-bold text-slate-900">Profile unavailable</h1><p className="mt-1 text-sm text-slate-500">This student profile may be private or no longer available.</p><Link to="/feed" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"><ArrowLeft size={15} />Back to Campus Feed</Link></section>

  return <div className="mx-auto max-w-4xl space-y-5"><Link to="/feed" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-700"><ArrowLeft size={16} />Campus Feed</Link><section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="h-32 bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600" /><div className="px-5 pb-6 sm:px-8"><div className="-mt-12 flex flex-wrap items-end justify-between gap-4"><div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-br from-indigo-100 to-violet-100 text-2xl font-bold text-indigo-700 shadow-sm">{student.avatar ? <img src={student.avatar} alt="" className="h-full w-full object-cover" /> : student.name?.split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</div>{student.clerkId !== userId && <button type="button" onClick={toggleFollow} disabled={savingFollow} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${student.followedByMe ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50' : 'bg-indigo-600 text-white hover:bg-indigo-700'} disabled:opacity-60`}>{savingFollow ? <LoaderCircle size={15} className="animate-spin" /> : <Users size={15} />}{student.followedByMe ? 'Following' : 'Follow'}</button>}</div><h1 className="mt-4 text-2xl font-bold text-slate-900">{student.name}</h1><p className="mt-1 text-sm text-slate-600">{student.headline || 'Campus member'}</p><p className="mt-2 text-xs text-slate-500">{[student.department, student.year].filter(Boolean).join(' · ') || 'CampusLoop student'}</p>{student.bio && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-slate-600">{student.bio}</p>}<div className="mt-5 flex flex-wrap gap-5 border-t border-slate-100 pt-4 text-sm"><span><strong className="text-slate-900">{student.postCount}</strong> <span className="text-slate-500">posts</span></span><span><strong className="text-slate-900">{student.followersCount}</strong> <span className="text-slate-500">followers</span></span><span><strong className="text-slate-900">{student.followingCount}</strong> <span className="text-slate-500">following</span></span></div>{(student.skills?.length || student.interests?.length) > 0 && <div className="mt-4 flex flex-wrap gap-2">{[...(student.skills || []), ...(student.interests || [])].slice(0, 12).map((item) => <span key={item} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">{item}</span>)}</div>}</div></section><section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">Recent posts</h2><span className="text-xs text-slate-500">{posts.length} shown</span></div>{posts.length ? <div className="space-y-3">{posts.map((post) => <article key={post._id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">{post.category}</span><time className="text-xs text-slate-400">{post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-IN') : ''}</time></div><h3 className="mt-3 font-bold text-slate-900">{post.title}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{post.content}</p><div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><Heart size={14} />{post.likes}</span><span className="inline-flex items-center gap-1"><BookOpen size={14} />{post.comments}</span><Link to={`/feed#post-${post._id}`} className="ml-auto inline-flex items-center gap-1 font-semibold text-indigo-600">Open in feed<ArrowUpRight size={13} /></Link></div></article>)}</div> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No posts to show.</div>}</section></div>
}
