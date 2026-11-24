import { Infinity as InfinityIcon, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { ADMIN_NAVIGATION } from './adminNavigation'

export default function AdminSidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close administration navigation"
          className="fixed inset-0 z-30 bg-slate-950/55 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col border-r border-white/10 bg-[#0b1121] text-white transition-transform duration-200 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">
          <NavLink to="/admin/dashboard" className="flex items-center gap-3" onClick={onClose}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white">
              <InfinityIcon size={25} strokeWidth={2.6} />
            </span>
            <span>
              <span className="block text-sm font-extrabold tracking-tight">CampusLoop</span>
              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[.18em] text-indigo-300">Admin console</span>
            </span>
          </NavLink>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Administration pages">
          {ADMIN_NAVIGATION.map(({ path, title, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end
              onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${isActive ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-inset ring-indigo-400/20' : 'text-slate-400 hover:bg-white/[.06] hover:text-white'}`}
            >
              <Icon size={17} />
              <span>{title}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[.17em] text-slate-500">CampusLoop</p>
          <p className="mt-1 text-xs text-slate-400">Administration workspace</p>
        </div>
      </aside>
    </>
  )
}
