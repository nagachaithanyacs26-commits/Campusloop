import { useState } from 'react'
import { ArrowUpRight, LoaderCircle, LogOut, Menu } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ADMIN_NAVIGATION } from './adminNavigation'
import { logoutAdmin } from '../../services/adminApi'

export default function AdminHeader({ onMenuClick }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const current = ADMIN_NAVIGATION.find(({ path }) => path === pathname)

  const handleLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await logoutAdmin()
    } catch {
      // The session cookie may already be expired; continue to the login screen.
    } finally {
      navigate('/admin/login', { replace: true })
    }
  }

  return (
    <header data-admin-topbar className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Open administration menu"
        >
          <Menu size={19} />
        </button>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[.17em] text-indigo-600">Administration</p>
          <h1 className="truncate text-base font-bold text-slate-900">{current?.title || 'Admin Portal'}</h1>
        </div>
      </div>
      <div className="flex items-center gap-3 sm:gap-5">
        <Link to="/dashboard" className="hidden items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-700 sm:flex">
          Student portal <ArrowUpRight size={14} />
        </Link>
        <span className="hidden h-7 w-px bg-slate-200 sm:block" />
        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
        >
          {signingOut ? <LoaderCircle size={15} className="animate-spin" /> : <LogOut size={15} />}
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  )
}
