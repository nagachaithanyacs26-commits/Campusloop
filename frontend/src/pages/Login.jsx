import { SignIn } from '@clerk/react'
import { Link } from 'react-router-dom'
import CampusSlideshow from '../components/auth/CampusSlideshow'

function Login() {
  return (
    <CampusSlideshow>
      <h1>Sign In</h1>
      <p className="campus-auth-subtitle">
        Sign in to your campus community and keep your CampusLoop moving.
      </p>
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

      <div className="campus-auth-admin-link">
        <span>CampusLoop administrator?</span>
        <Link to="/admin/login">Admin Login</Link>
      </div>
    </CampusSlideshow>
  )
}

export default Login
