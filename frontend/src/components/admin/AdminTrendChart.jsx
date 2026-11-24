const DAY = new Intl.DateTimeFormat(undefined, { weekday: 'short' })

export default function AdminTrendChart({ items = [], series = ['students', 'events', 'posts'] }) {
  const max = Math.max(1, ...items.flatMap((item) => series.map((key) => Number(item[key] || 0))))
  const colors = { students: 'bg-blue-600', events: 'bg-emerald-500', posts: 'bg-amber-500' }
  const labels = { students: 'New students', events: 'Events', posts: 'Feed posts' }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-600">Campus activity</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Last 7 days</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          {series.map((key) => <span key={key} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500"><i className={`h-2 w-2 rounded-full ${colors[key] || 'bg-indigo-500'}`} />{labels[key] || key}</span>)}
        </div>
      </div>
      <div className="mt-6 grid h-48 grid-cols-7 items-end gap-2 border-b border-slate-100 pb-2 sm:gap-4">
        {items.map((item) => (
          <div key={item.date} className="flex h-full flex-col items-center justify-end gap-2">
            <div className="flex h-full w-full items-end justify-center gap-1">
              {series.map((key) => {
                const value = Number(item[key] || 0)
                return <div key={key} title={`${labels[key] || key}: ${value}`} className={`w-full max-w-5 rounded-t-md transition-all duration-500 ${colors[key] || 'bg-indigo-500'} ${value === 0 ? 'opacity-20' : ''}`} style={{ height: `${Math.max(value ? 8 : 3, (value / max) * 100)}%` }} />
              })}
            </div>
            <span className="text-[10px] font-medium text-slate-400">{item.date ? DAY.format(new Date(`${item.date}T12:00:00`)) : ''}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
