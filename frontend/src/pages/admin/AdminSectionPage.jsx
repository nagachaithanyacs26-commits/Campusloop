import { ArrowLeft, ArrowUpRight, Construction, LayoutDashboard } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function AdminSectionPage({ section }) {
  const Icon = section.icon

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/admin/dashboard" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-indigo-700">
        <ArrowLeft size={14} /> All admin pages
      </Link>

      <section className="mt-5 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-gradient-to-r from-white via-white to-indigo-50/70 p-6 sm:p-9">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
            <Icon size={23} />
          </span>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-600">CampusLoop Admin</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{section.title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{section.description}</p>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-9">
          <div className="flex gap-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <Construction size={19} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Section is ready</h3>
              <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
                This page is now part of the protected admin portal. Its management tools and live data can be connected here as the section is built.
              </p>
            </div>
          </div>
          <Link to="/admin/dashboard" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700">
            Portal overview <LayoutDashboard size={14} />
          </Link>
        </div>
      </section>

      <div className="mt-5 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-5 text-blue-800">
        <ArrowUpRight size={15} className="shrink-0" />
        Admin access to this route is verified by the CampusLoop API.
      </div>
    </div>
  )
}
