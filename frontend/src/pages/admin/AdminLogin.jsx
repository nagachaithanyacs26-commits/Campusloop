import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { loginAdmin } from '../../services/adminApi'
import '../../components/auth/campus-auth.css'

function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    setError('')
    setSubmitting(true)

    try {
      await loginAdmin({ email, password })
      navigate('/admin/dashboard', { replace: true })
    } catch (loginError) {
      setError(loginError.response?.data?.message || 'Unable to sign in. Check that the admin API is running and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-auth-page">
      <div className="admin-auth-card">
        <aside className="admin-auth-aside">
          <video
            className="admin-auth-video"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            aria-hidden="true"
          >
            <source
              src="https://videos.pexels.com/video-files/7683332/7683332-hd_1920_1080_30fps.mp4"
              type="video/mp4"
            />
          </video>
          <div>
            <span className="admin-auth-kicker">CAMPUSLOOP ADMIN</span>
            <h1>One place to keep campus moving.</h1>
            <p>
              Review activity, manage campus services, and keep your community
              running smoothly from the administration portal.
            </p>
          </div>
          <Link className="admin-auth-back" to="/login">
            <ArrowLeft size={15} className="mr-2 inline" />
            Back to student login
          </Link>
        </aside>

        <section className="admin-auth-form">
          <div className="admin-auth-lock" aria-hidden="true">
            <LockKeyhole size={21} />
          </div>
          <h2>Admin Login</h2>
          <p>Sign in with your CampusLoop administrator credentials.</p>

          <form
            className="admin-auth-fields"
            onSubmit={handleSubmit}
            aria-busy={submitting}
          >
            <label className="admin-auth-field">
              <span>Admin email</span>
              <input
                type="email"
                name="admin-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="off"
                placeholder="Enter admin email"
                disabled={submitting}
                required
              />
            </label>

            <label className="admin-auth-field">
              <span>Password</span>
              <span className="admin-auth-password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="admin-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  disabled={submitting}
                  required
                />
                <button
                  type="button"
                  className="admin-auth-password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  disabled={submitting}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>

            {error && (
              <p className="admin-auth-error" role="alert">{error}</p>
            )}

            <button
              type="submit"
              className="admin-auth-submit"
              disabled={submitting}
            >
              {submitting ? <LoaderCircle size={16} className="animate-spin" /> : <LockKeyhole size={16} />}
              {submitting ? 'Signing in securely…' : 'Login as Admin'}
            </button>
          </form>

          <p className="admin-auth-security">
            <ShieldCheck size={14} />
            Admin credentials are verified securely by the CampusLoop API.
          </p>
        </section>
      </div>
    </main>
  )
}

export default AdminLogin
