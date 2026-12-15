import { SignIn } from '@clerk/react'
import { Link } from 'react-router-dom'
import { UserRoundPlus } from 'lucide-react'
import CampusSlideshow from '../components/auth/CampusSlideshow'

function Login() {
  return (
    <CampusSlideshow>
      <h1>Sign In</h1>
      <p className="campus-auth-subtitle">
        Sign in to your campus community and keep your CampusLoop moving.
      </p>
      <Link to="/register" className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100">
        <UserRoundPlus size={17} />
        New student? Register first
      </Link>
      <div className="campus-auth-role">
        <span aria-hidden="true">●</span>
        Student / Candidate
      </div>

      <SignIn
        routing="hash"
        withSignUp={false}
        signUpUrl="/register"
        forceRedirectUrl="/"
        fallbackRedirectUrl="/"
        appearance={{
          variables: {
            colorPrimary: '#245ee5',
            colorBackground: 'transparent',
            colorText: '#172033',
            colorTextSecondary: '#64748b',
            borderRadius: '0.75rem',
            fontFamily: 'inherit',
          },
          elements: {
            rootBox: 'campus-clerk-root',
            cardBox: 'campus-clerk-card-box',
            card: 'campus-clerk-card',
            header: 'hidden',
            footer: 'campus-clerk-footer',
            formFieldLabel: 'campus-clerk-label',
            formFieldInput: 'campus-clerk-input',
            formButtonPrimary: 'campus-clerk-primary',
            socialButtonsBlockButton: 'campus-clerk-social',
            dividerLine: 'campus-clerk-divider-line',
            dividerText: 'campus-clerk-divider',
          },
        }}
      />

      <p className="mt-4 text-center text-sm text-slate-600">
        New to CampusLoop? <Link to="/register" className="font-semibold text-indigo-700 hover:underline">Create your student account</Link>
      </p>

      <div className="campus-auth-admin-link">
        <span>CampusLoop administrator?</span>
        <Link to="/admin/login">Admin Login</Link>
      </div>
    </CampusSlideshow>
  )
}

export default Login
