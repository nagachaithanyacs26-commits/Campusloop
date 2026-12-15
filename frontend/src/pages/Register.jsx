import { SignUp } from '@clerk/react'
import { Infinity as InfinityIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

function Register() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2 text-xl font-extrabold tracking-tight text-slate-900">
          <InfinityIcon size={30} className="text-indigo-600" />
          Campus<span className="-ml-2 text-indigo-600">Loop</span>
        </Link>

        <h1 className="text-center text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mb-6 mt-2 text-center text-sm text-slate-500">Register to join your campus community.</p>

        <SignUp
          routing="hash"
          signInUrl="/login"
          forceRedirectUrl="/"
          fallbackRedirectUrl="/"
          appearance={{
            variables: {
              colorPrimary: '#4f46e5',
              colorBackground: '#ffffff',
              colorText: '#172033',
              colorTextSecondary: '#64748b',
              borderRadius: '0.75rem',
              fontFamily: 'inherit',
            },
            elements: {
              rootBox: 'simple-register-root',
              cardBox: 'simple-register-card-box',
              card: 'simple-register-card',
              header: 'hidden',
              footer: 'simple-register-footer',
              formFieldLabel: 'simple-register-label',
              formFieldInput: 'simple-register-input',
              formButtonPrimary: 'simple-register-primary',
              socialButtonsBlockButton: 'simple-register-social',
              dividerLine: 'simple-register-divider-line',
              dividerText: 'simple-register-divider',
              footerActionLink: 'simple-register-footer-link',
            },
          }}
        />

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:underline">Log in</Link>
        </p>
      </section>
    </main>
  )
}

export default Register
