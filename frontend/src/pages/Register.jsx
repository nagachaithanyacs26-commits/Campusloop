import { SignUp } from '@clerk/react'
import { Link } from 'react-router-dom'
import AuthExperience from '../components/auth/AuthExperience'

function Register() {
  return <AuthExperience mode="register">
    <SignUp
      routing="hash"
      signInUrl="/login"
      forceRedirectUrl="/"
      fallbackRedirectUrl="/"
      appearance={{
        variables: { colorPrimary: '#4f46e5', colorBackground: 'transparent', colorText: '#ffffff', colorTextSecondary: '#a1a1aa', borderRadius: '0.75rem', fontFamily: 'inherit' },
        elements: {
          rootBox: 'register-clerk-root', cardBox: 'register-clerk-card-box', card: 'register-clerk-card',
          headerTitle: 'register-clerk-headerTitle', headerSubtitle: 'register-clerk-headerSubtitle', formFieldLabel: 'register-clerk-label', formFieldInput: 'register-clerk-input',
          socialButtonsBlockButton: 'register-clerk-social', formButtonPrimary: 'register-clerk-primary',
          footer: 'register-clerk-footer', footerActionText: 'register-clerk-footerActionText', footerActionLink: 'register-clerk-footerActionLink',
          identityPreviewEditButton: 'register-clerk-identityPreviewEditButton', dividerLine: 'register-clerk-dividerLine', dividerText: 'register-clerk-divider',
        },
      }}
    />
    <p className="mt-4 text-center text-sm text-white/70">
      Already registered? <Link to="/login" className="font-semibold text-indigo-300 hover:text-white">Log in</Link>
    </p>
  </AuthExperience>
}

export default Register
