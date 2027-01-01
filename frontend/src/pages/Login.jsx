import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, UserRoundPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import CampusSlideshow from '../components/auth/CampusSlideshow'

function Login() {
  const { login, isSignedIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  if (isSignedIn) return <Navigate to="/" replace />
  async function submit(event) {
    event.preventDefault(); setLoading(true)
    try { await login({ email, password }); navigate(location.state?.from || '/', { replace: true }) }
    catch (error) {
      if (error.response?.data?.code === 'EMAIL_NOT_VERIFIED') navigate(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`)
      else toast.error(error.response?.data?.message || 'Unable to sign in.')
    }
    finally { setLoading(false) }
  }
  return (
    <CampusSlideshow>
      <h1>Sign In</h1>
      <p className="campus-auth-subtitle">
        Sign in to your campus community and keep your CampusLoop moving.
      </p>
      <Link to="/register" className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100">
        <UserRoundPlus size={17} />
        New student? Register first
      </Link>
      <div className="campus-auth-role">
        <span aria-hidden="true">●</span>
        Student / Candidate
      </div>

      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold text-slate-700">Email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="campus-auth-input mt-1.5 w-full" /></label>
        <label className="block text-sm font-semibold text-slate-700">Password<span className="relative mt-1.5 block"><input required type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="campus-auth-input w-full pr-11" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
        <button disabled={loading} className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60">{loading ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/forgot-password" className="block text-center text-sm font-semibold text-indigo-700 hover:underline">Forgot password?</Link>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        New to CampusLoop? <Link to="/register" className="font-semibold text-indigo-700 hover:underline">Create your student account</Link>
      </p>

      <div className="campus-auth-admin-link">
        <span>CampusLoop administrator?</span>
        <Link to="/admin/login">Admin Login</Link>
      </div>
    </CampusSlideshow>
  )
}

export default Login
