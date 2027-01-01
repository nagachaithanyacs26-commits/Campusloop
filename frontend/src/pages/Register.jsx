import { useState } from 'react'
import { Infinity as InfinityIcon, Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'

function Register() {
  const { register, isSignedIn } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', college: '', department: '', course: '', year: '' })
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [duplicate, setDuplicate] = useState(false)
  const passwordStrength = [form.password.length >= 10, /[A-Za-z]/.test(form.password), /\d/.test(form.password)].filter(Boolean).length
  if (isSignedIn) return <Navigate to="/" replace />
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  async function submit(event) {
    event.preventDefault()
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match.')
    setLoading(true)
    setDuplicate(false)
    try { const result = await register(form); toast.success('We sent a verification code to your email.'); navigate(`/verify-email?email=${encodeURIComponent(result.email || form.email.trim().toLowerCase())}`, { replace: true }) }
    catch (error) {
      const message = error.response?.data?.message || 'Unable to create your account.'
      if (error.response?.status === 409) setDuplicate(true)
      else toast.error(message)
    }
    finally { setLoading(false) }
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2 text-xl font-extrabold tracking-tight text-slate-900">
          <InfinityIcon size={30} className="text-indigo-600" />
          Campus<span className="-ml-2 text-indigo-600">Loop</span>
        </Link>

        <h1 className="text-center text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mb-6 mt-2 text-center text-sm text-slate-500">Register to join your campus community.</p>

        <form onSubmit={submit} className="space-y-3">
          {duplicate && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900"><p>This email is already registered. Please sign in or use Forgot Password if you cannot access your account.</p><div className="mt-2 flex gap-4 font-semibold"><Link to="/login" className="text-indigo-700 underline">Sign In</Link><Link to="/forgot-password" className="text-indigo-700 underline">Forgot Password</Link></div></div>}
          {[['name', 'Full name', 'text'], ['email', 'Email', 'email'], ['college', 'College', 'text'], ['department', 'Department', 'text'], ['course', 'Course', 'text'], ['year', 'Academic year', 'text']].map(([key, label, type]) => <label key={key} className="block text-xs font-semibold text-slate-700">{label}<input required={['name', 'email'].includes(key)} type={type} value={form[key]} onChange={update(key)} autoComplete={key === 'email' ? 'email' : key === 'name' ? 'name' : 'off'} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>)}
          {['password', 'confirmPassword'].map((key) => <label key={key} className="block text-xs font-semibold text-slate-700">{key === 'password' ? 'Password' : 'Confirm password'}<span className="relative mt-1.5 block"><input required minLength={10} type={visible ? 'text' : 'password'} value={form[key]} onChange={update(key)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 pr-11 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /><button type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>)}
          {form.password && <div aria-live="polite" className="space-y-1"><div className="flex gap-1">{[0, 1, 2].map((item) => <span key={item} className={`h-1.5 flex-1 rounded-full ${item < passwordStrength ? (passwordStrength === 3 ? 'bg-emerald-500' : 'bg-amber-400') : 'bg-slate-200'}`} />)}</div><p className="text-[11px] text-slate-500">Password strength: {['Weak', 'Weak', 'Almost there', 'Strong'][passwordStrength]}</p></div>}
          <p className="text-[11px] text-slate-500">Use at least 10 characters and include a number.</p>
          <button disabled={loading} className="mt-2 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{loading ? 'Creating account…' : 'Create account'}</button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:underline">Log in</Link>
        </p>
      </section>
    </main>
  )
}

export default Register
