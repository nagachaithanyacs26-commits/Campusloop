import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ClerkProvider } from '@clerk/react'
import { Toaster } from 'react-hot-toast'

import App from './App.jsx'
import { ProfileProvider } from './context/ProfileContext.jsx'
import './index.css'

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim().replace(/^['"]|['"]$/g, '')
const isProduction = import.meta.env.PROD
const isDevelopmentClerkKey = clerkPublishableKey?.startsWith('pk_test_')
const clerkKeyProblem = !clerkPublishableKey
  ? 'missing'
  : isProduction && isDevelopmentClerkKey
    ? 'development'
    : null

// Clerk stores its current factor in the URL hash. Old/expired attempts can
// otherwise reopen on a dead factor route instead of showing a fresh form.
if (
  ['/login', '/admin/login'].includes(window.location.pathname) &&
  /^#\/factor-/.test(window.location.hash)
) {
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}`,
  )
}

const root = ReactDOM.createRoot(document.getElementById('root'))

if (clerkKeyProblem) {
  root.render(
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-white">
      <section className="max-w-xl rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">CampusLoop setup</p>
        <h1 className="mt-3 text-3xl font-bold">{clerkKeyProblem === 'development' ? 'Use a production Clerk key' : 'Add your Clerk key to continue'}</h1>
        <p className="mt-4 leading-7 text-slate-300">{clerkKeyProblem === 'development' ? 'This deployment is configured with a Clerk development key. Set VITE_CLERK_PUBLISHABLE_KEY to your production publishable key in the deployment environment, then redeploy.' : <>Copy <code className="rounded bg-white/10 px-1.5 py-1">frontend/.env.example</code> to <code className="rounded bg-white/10 px-1.5 py-1">frontend/.env</code>, add your Clerk publishable key, then restart <code className="rounded bg-white/10 px-1.5 py-1">npm run dev</code>.</>}</p>
        {clerkKeyProblem === 'missing' && <p className="mt-3 text-sm text-slate-400">Backend and sign-in features also require the private values listed in <code>backend/.env.example</code>.</p>}
      </section>
    </div>,
  )
} else {
root.render(
  <React.StrictMode>
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <BrowserRouter>
        <ProfileProvider>
          <App />
          <Toaster position="top-right" />
        </ProfileProvider>
      </BrowserRouter>
    </ClerkProvider>
  </React.StrictMode>
)
}
