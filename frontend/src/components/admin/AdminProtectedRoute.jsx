
import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { LoaderCircle, ShieldAlert, ShieldCheck } from 'lucide-react'
import { getAdminSession } from '../../services/adminApi'
import '../auth/campus-auth.css'

function AdminProtectedRoute({ children }) {
  const [status, setStatus] = useState('checking')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    const verifyAdmin = async () => {
      setStatus('checking')

      try {
        await getAdminSession()

        if (active) {
          setStatus('authorized')
        }
      } catch (error) {
        if (!active) return

        if (error.response?.status === 401) {
          setStatus('signed-out')
        } else {
          console.error('Admin verification failed:', error)
          setStatus('error')
        }
      }
    }

    verifyAdmin()

    return () => {
      active = false
    }
  }, [retry])

  if (status === 'checking') {
    return (
      <div className="admin-loading-screen" role="status" aria-live="polite">
        <div className="admin-loading-card">
          <div className="admin-loading-icon"><LoaderCircle size={25} className="animate-spin" /></div>
          <span className="admin-loading-kicker"><ShieldCheck size={13} /> SECURE ADMIN PORTAL</span>
          <h1>Checking your access</h1>
          <p>Verifying your administrator session with CampusLoop. This should only take a moment.</p>
          <div className="admin-loading-track"><span /></div>
          <span className="admin-loading-footnote">Please keep this page open</span>
        </div>
      </div>
    )
  }

  if (status === 'signed-out') {
    return <Navigate to="/admin/login" replace />
  }

  if (status === 'forbidden') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-5">
        <div className="w-full max-w-md rounded-3xl border border-red-400/20 bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert size={34} />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Access Denied
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Your account is signed in, but it does not have administrator
            permissions.
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Go to Student Portal
          </Link>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            Unable to verify access
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            The server could not verify your administrator account. Check
            that the backend is running and try again.
          </p>

          <button
            onClick={() => setRetry((value) => value + 1)}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return children
}

export default AdminProtectedRoute
