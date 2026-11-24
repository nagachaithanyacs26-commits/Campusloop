import { Activity } from 'lucide-react'

export default function AdminLiveBadge({ updatedAt }) {
  const time = updatedAt instanceof Date ? updatedAt : updatedAt ? new Date(updatedAt) : null
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800" title={time ? `Last refreshed ${time.toLocaleTimeString()}` : 'Live data refreshes automatically'}>
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
      </span>
      <Activity size={13} />
      LIVE{time ? ` · ${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
    </span>
  )
}
