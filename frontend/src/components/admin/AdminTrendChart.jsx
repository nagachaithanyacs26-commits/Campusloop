const DAY = new Intl.DateTimeFormat(undefined, { weekday: 'short' })

export default function AdminTrendChart({ items = [], series = ['students', 'events', 'posts', 'resources'], days = 7, onDaysChange, loading = false }) {
  const max = Math.max(1, ...items.flatMap((item) => series.map((key) => Number(item[key] || 0))))
  const colors = { students: 'bg-blue-600', events: 'bg-emerald-500', posts: 'bg-amber-500', resources: 'bg-violet-500' }
  const labels = { students: 'New students', events: 'Events', posts: 'Feed posts', resources: 'Resources' }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-indigo-600">Campus activity</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Campus activity · last {days} days</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg bg-slate-100 p-1" aria-label="Activity date range">{[7, 30, 90].map((range) => <button key={range} type="button" onClick={() => onDaysChange?.(range)} aria-pressed={days === range} className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${days === range ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>{range}d</button>)}</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2">{series.map((key) => <span key={key} className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500"><i className={`h-2 w-2 rounded-full ${colors[key] || 'bg-indigo-500'}`} />{labels[key] || key}</span>)}</div>
      {loading && !items.length ? <div className="mt-6 h-48 animate-pulse rounded-xl bg-slate-100" /> : !items.some((item) => series.some((key) => Number(item[key] || 0) > 0)) ? <div className="mt-6 grid h-48 place-items-center rounded-xl border border-dashed border-slate-200 px-6 text-center text-sm text-slate-500">No activity was recorded in this date range.</div> : <div className="mt-5 overflow-x-auto border-b border-slate-100 pb-2"><div className="grid h-48 items-end gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(${days === 90 ? '18px' : '28px'}, 1fr))`, minWidth: days === 90 ? '980px' : 'auto' }}>{items.map((item) => <div key={item.date} className="flex h-full min-w-0 flex-col items-center justify-end gap-2"><div className="flex h-full w-full items-end justify-center gap-px sm:gap-0.5">{series.map((key) => { const value = Number(item[key] || 0); return <div key={key} title={`${labels[key] || key}: ${value}`} className={`w-full max-w-5 rounded-t-sm transition-all duration-500 ${colors[key] || 'bg-indigo-500'} ${value === 0 ? 'opacity-15' : ''}`} style={{ height: `${Math.max(value ? 5 : 2, (value / max) * 100)}%` }} /> })}</div><span className="whitespace-nowrap text-[8px] font-medium text-slate-400">{item.date ? days === 7 ? DAY.format(new Date(`${item.date}T12:00:00`)) : item.date.slice(5) : ''}</span></div>)}</div></div>}
    </section>
  )
}
