import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bot, LoaderCircle, MessageCircle, Minus, Send, Sparkles, X } from 'lucide-react'
import api from '../../services/api'

const pagePaths = {
  dashboard: '/dashboard', resources: '/resources', 'my-requests': '/my-requests',
  academics: '/academics', 'lost-found': '/lost-found', feed: '/feed',
  events: '/events', 'study-groups': '/study-groups', messages: '/messages',
  profile: '/profile', settings: '/settings',
}

const searchPaths = {
  resources: '/resources', academics: '/academics', events: '/events',
  groups: '/study-groups', 'lost-found': '/lost-found',
}

const suggestions = [
  'Find biology textbooks',
  'Show upcoming events',
  'How do I use CampusLoop?',
]

export default function CampusAssistant() {
  const { getToken } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState([])
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy, open, minimized])
  useEffect(() => { if (open && !minimized) inputRef.current?.focus() }, [open, minimized])

  async function sendMessage(text = input) {
    const value = text.trim()
    if (!value || busy) return
    const history = messages.map(({ role, text: itemText }) => ({ role, text: itemText }))
    setMessages((items) => [...items, { role: 'user', text: value }])
    setInput('')
    setBusy(true)

    try {
      const token = await getToken()
      const { data } = await api.post('/chat', { message: value, history }, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const rawReply = typeof data.reply === 'string' ? data.reply : 'I could not generate a response. Please try again.'
      const actionMatch = rawReply.match(/\[\[ACTION:(\{[^\n]+\})\]\]/)
      let action
      if (actionMatch) {
        try { action = JSON.parse(actionMatch[1]) } catch { action = undefined }
      }
      const reply = rawReply.replace(/\s*\[\[ACTION:\{[^\n]+\}\]\]\s*/g, '').trim()
      setMessages((items) => [...items, { role: 'assistant', text: reply || 'Done.', action }])

      if (action?.type === 'navigate' && pagePaths[action.target]) {
        navigate(pagePaths[action.target])
      } else if (action?.type === 'search' && searchPaths[action.target] && typeof action.query === 'string') {
        const query = action.query.trim().slice(0, 160)
        const targetUrl = new URL(searchPaths[action.target], window.location.origin)
        targetUrl.searchParams.set('search', query)
        navigate(`${targetUrl.pathname}${targetUrl.search}`)
      }
    } catch (error) {
      const message = error.response?.data?.message || (error.response ? 'The assistant could not respond. Please try again.' : 'Could not reach the server. Check your connection and try again.')
      setMessages((items) => [...items, { role: 'assistant', text: message, error: true }])
    } finally {
      setBusy(false)
    }
  }

  function resetChat() {
    setMessages([])
    setInput('')
  }

  return (
    <div className="fixed bottom-5 right-5 z-[60] sm:bottom-6 sm:right-6">
      {open && !minimized && (
        <section aria-label="Loop AI chat" className="mb-3 flex h-[min(650px,calc(100dvh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-[0_24px_80px_-18px_rgba(15,23,42,0.4)]">
          <header className="relative flex items-center justify-between overflow-hidden bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 px-4 py-4 text-white">
            <div className="pointer-events-none absolute -right-4 -top-12 h-32 w-32 rounded-full border border-white/10 shadow-[0_0_0_16px_rgba(255,255,255,0.04),0_0_0_32px_rgba(255,255,255,0.03)]" />
            <div className="relative flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20"><Sparkles size={19} /></div>
              <div><h2 className="text-sm font-bold">Loop AI</h2><p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-indigo-100"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Campus assistant</p></div>
            </div>
            <div className="relative flex items-center gap-1">
              <button type="button" onClick={() => setMinimized(true)} aria-label="Minimize chat" className="rounded-lg p-2 text-white/75 transition hover:bg-white/15 hover:text-white"><Minus size={17} /></button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-lg p-2 text-white/75 transition hover:bg-white/15 hover:text-white"><X size={17} /></button>
            </div>
          </header>

          <div className="flex min-h-0 flex-1 flex-col bg-slate-50/75">
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
              {!messages.length && (
                <div className="pt-5 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[1.25rem] bg-indigo-100 text-indigo-600"><Bot size={27} /></div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">What can I help with?</h3>
                  <p className="mx-auto mt-1.5 max-w-[270px] text-xs leading-5 text-slate-500">Ask a question, find campus resources, or jump to a page.</p>
                  <div className="mt-5 space-y-2">
                    {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => sendMessage(suggestion)} disabled={busy} className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50">{suggestion}<span className="float-right text-slate-300">↗</span></button>)}
                  </div>
                </div>
              )}

              {messages.map((item, index) => (
                <div key={`${index}-${item.role}`} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-5 ${item.role === 'user' ? 'rounded-br-md bg-indigo-600 text-white shadow-sm' : item.error ? 'rounded-bl-md border border-rose-100 bg-rose-50 text-rose-700' : 'rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm'}`}>
                    {item.text}
                    {item.action?.type === 'search' && <span className="mt-1.5 block text-[10px] font-medium text-indigo-500">Searching {item.action.target}…</span>}
                  </div>
                </div>
              ))}
              {busy && <div className="flex justify-start"><div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-400 shadow-sm"><LoaderCircle size={15} className="animate-spin text-indigo-500" />Thinking</div></div>}
              <div ref={bottomRef} />
            </div>

            {messages.length > 0 && <div className="border-t border-slate-100 px-4 py-2"><button type="button" onClick={resetChat} disabled={busy} className="text-[11px] font-semibold text-slate-400 transition hover:text-indigo-600 disabled:opacity-40">Start a new conversation</button></div>}
            <form onSubmit={(event) => { event.preventDefault(); sendMessage() }} className="border-t border-slate-200 bg-white p-3">
              <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 transition focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50">
                <textarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage() } }} maxLength={4000} rows={1} placeholder="Ask Loop AI anything…" aria-label="Message Loop AI" className="max-h-24 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-2 text-[13px] leading-5 text-slate-700 outline-none placeholder:text-slate-400" />
                <button type="submit" disabled={!input.trim() || busy} aria-label="Send message" className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"><Send size={16} /></button>
              </div>
              <p className="mt-2 text-center text-[10px] text-slate-400">Enter to send · Shift + Enter for a new line</p>
            </form>
          </div>
        </section>
      )}

      {open && minimized && <div className="mb-3 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white"><Sparkles size={17} /></div><button type="button" onClick={() => setMinimized(false)} className="pr-2 text-left"><span className="block text-xs font-bold text-slate-800">Loop AI</span><span className="block text-[10px] text-slate-500">Chat minimized</span></button><button type="button" aria-label="Close chat" onClick={() => setOpen(false)} className="ml-1 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={16} /></button></div>}

      <button type="button" onClick={() => { if (!open) { setOpen(true); setMinimized(false) } else setMinimized((value) => !value) }} aria-label={open ? (minimized ? 'Restore Loop AI chat' : 'Minimize Loop AI chat') : 'Open Loop AI chat'} aria-expanded={open && !minimized} className="group relative ml-auto flex h-[58px] w-[58px] items-center justify-center rounded-[1.3rem] bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-[0_10px_32px_-8px_rgba(79,70,229,0.7)] ring-1 ring-white transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_38px_-9px_rgba(79,70,229,0.78)] focus-visible:outline-white">
        <span className="absolute inset-0 rounded-[1.3rem] bg-white opacity-0 transition group-hover:opacity-[0.08]" />
        {open && !minimized ? <Minus size={23} /> : open ? <MessageCircle size={23} /> : <><Sparkles size={25} /><span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" /></>}
      </button>
      <span className="sr-only">Current page: {location.pathname}</span>
    </div>
  )
}
