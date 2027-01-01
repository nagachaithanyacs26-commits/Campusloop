import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Infinity as InfinityIcon } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const email = params.get('email') || ''
  const token = params.get('token') || ''
  const strength = [password.length >= 10, /[A-Za-z]/.test(password), /\d/.test(password)].filter(Boolean).length
  const strengthLabel = ['', 'Weak', 'Almost there', 'Strong'][strength]

  async function submit(event) {
    event.preventDefault(); setLoading(true); setMessage('')
    try {
      const { data } = await api.post('/auth/reset-password', { email, token, password, confirmPassword })
      toast.success(data.message)
      navigate('/login', { replace: true })
    } catch (error) { setMessage(error.response?.data?.message || 'Password reset failed. Request another reset link.') }
    finally { setLoading(false) }
  }

  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <Link to="/login" className="mb-8 flex items-center justify-center gap-2 text-xl font-extrabold tracking-tight text-slate-900"><InfinityIcon size={30} className="text-indigo-600" />Campus<span className="-ml-2 text-indigo-600">Loop</span></Link>
    <h1 className="text-center text-2xl font-bold text-slate-900">Choose a new password</h1>
    {email && <p className="mt-2 text-center text-sm text-slate-500">For {email}</p>}
    {!email || !token ? <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">This reset link is incomplete. Request a new one.</p> : <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold text-slate-700">New password<span className="relative mt-1.5 block"><input required minLength={10} type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-3 pr-11 outline-none focus:border-indigo-500" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
      {password && <p className={`text-xs font-semibold ${strength === 3 ? 'text-emerald-700' : 'text-amber-700'}`}>Password strength: {strengthLabel}</p>}
      <label className="block text-sm font-semibold text-slate-700">Confirm new password<input required minLength={10} type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-indigo-500" /></label>
      <p className="text-xs text-slate-500">Use at least 10 characters and include a number.</p>
      <button disabled={loading} className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{loading ? 'Saving…' : 'Reset password'}</button>
    </form>}
    {message && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-800">{message}</p>}
    <Link to="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700"><ArrowLeft size={15} />Back to sign in</Link>
  </section></main>
}
