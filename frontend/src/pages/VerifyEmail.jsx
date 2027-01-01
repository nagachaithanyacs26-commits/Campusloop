import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Infinity as InfinityIcon, LoaderCircle, MailCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

const CODE_LENGTH = 6

export default function VerifyEmail() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const email = (params.get('email') || '').trim().toLowerCase()
  const [digits, setDigits] = useState(Array(CODE_LENGTH).fill(''))
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [seconds, setSeconds] = useState(60)
  const [error, setError] = useState('')
  const inputs = useRef([])

  useEffect(() => {
    if (seconds <= 0) return undefined
    const timer = window.setTimeout(() => setSeconds((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])

  function setDigit(index, value) {
    const digit = value.replace(/\D/g, '').slice(-1)
    setDigits((current) => current.map((item, position) => position === index ? digit : item))
    if (digit && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus()
    setError('')
  }

  function handlePaste(event) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH)
    if (!pasted) return
    event.preventDefault()
    setDigits(Array.from({ length: CODE_LENGTH }, (_, index) => pasted[index] || ''))
    inputs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus()
    setError('')
  }

  async function verify(event) {
    event.preventDefault()
    const otp = digits.join('')
    if (otp.length !== CODE_LENGTH) return setError('Enter all 6 digits from the email.')
    setLoading(true); setError('')
    try {
      const { data } = await api.post('/auth/verify-email', { email, otp })
      toast.success(data.message)
      navigate('/login', { replace: true, state: { notice: data.message } })
    } catch (requestError) { setError(requestError.response?.data?.message || 'Could not verify this code.') }
    finally { setLoading(false) }
  }

  async function resend() {
    setResending(true); setError('')
    try {
      const { data } = await api.post('/auth/resend-otp', { email })
      toast.success(data.message)
      setDigits(Array(CODE_LENGTH).fill(''))
      setSeconds(60)
      inputs.current[0]?.focus()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not send another code.')
      if (requestError.response?.data?.retryAfterSeconds) setSeconds(requestError.response.data.retryAfterSeconds)
    } finally { setResending(false) }
  }

  if (!email) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"><MailCheck size={34} className="mx-auto text-indigo-600" /><h1 className="mt-4 text-xl font-bold text-slate-900">Email address needed</h1><p className="mt-2 text-sm text-slate-500">Return to registration to enter the email address you used.</p><Link to="/register" className="mt-5 inline-block font-semibold text-indigo-700">Back to registration</Link></section></main>

  return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><Link to="/login" className="mb-8 flex items-center justify-center gap-2 text-xl font-extrabold tracking-tight text-slate-900"><InfinityIcon size={30} className="text-indigo-600" />Campus<span className="-ml-2 text-indigo-600">Loop</span></Link><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><MailCheck size={27} /></div><h1 className="mt-5 text-center text-2xl font-bold text-slate-900">Verify Your Email</h1><p className="mt-2 text-center text-sm leading-6 text-slate-500">We sent a 6-digit verification code to <strong className="break-all text-slate-700">{email}</strong>.</p><form onSubmit={verify} className="mt-7"><div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>{digits.map((digit, index) => <input key={index} ref={(element) => { inputs.current[index] = element }} aria-label={`Verification digit ${index + 1}`} autoComplete={index === 0 ? 'one-time-code' : 'off'} inputMode="numeric" pattern="[0-9]*" maxLength={1} value={digit} onChange={(event) => setDigit(index, event.target.value)} onKeyDown={(event) => { if (event.key === 'Backspace' && !digits[index] && index > 0) inputs.current[index - 1]?.focus(); if (event.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus(); if (event.key === 'ArrowRight' && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus() }} className="h-12 w-11 rounded-xl border border-slate-200 bg-white text-center text-xl font-bold text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:h-14 sm:w-12" />)}</div>{error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}<button disabled={loading || digits.join('').length !== CODE_LENGTH} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{loading && <LoaderCircle size={16} className="animate-spin" />}{loading ? 'Verifying…' : 'Verify Email'}</button></form><div className="mt-5 text-center text-sm text-slate-500">{seconds > 0 ? <>Resend code in <strong className="text-slate-700">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong></> : <button type="button" disabled={resending} onClick={resend} className="font-semibold text-indigo-700 disabled:opacity-60">{resending ? 'Sending…' : 'Resend OTP'}</button>}</div><Link to="/register" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700"><ArrowLeft size={15} />Change email</Link></section></main>
}
