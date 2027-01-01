import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Infinity as InfinityIcon } from 'lucide-react'
import api from '../services/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  async function submit(event) {
    event.preventDefault(); setLoading(true)
    try { const { data } = await api.post('/auth/forgot-password', { email }); setMessage(data.message) }
    catch (error) { setMessage(error.response?.data?.message || 'Password recovery is not available right now.') }
    finally { setLoading(false) }
  }
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><Link to="/login" className="mb-8 flex items-center justify-center gap-2 text-xl font-extrabold tracking-tight text-slate-900"><InfinityIcon size={30} className="text-indigo-600" />Campus<span className="-ml-2 text-indigo-600">Loop</span></Link><h1 className="text-center text-2xl font-bold text-slate-900">Password help</h1><p className="mt-2 text-center text-sm leading-6 text-slate-500">Enter your email to check password recovery options.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-indigo-500" /></label><button disabled={loading} className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{loading ? 'Checking…' : 'Continue'}</button></form>{message && <p role="status" className="mt-4 rounded-xl bg-indigo-50 p-3 text-sm leading-6 text-indigo-800">{message}</p>}<Link to="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700"><ArrowLeft size={15} />Back to sign in</Link></section></main>
}
