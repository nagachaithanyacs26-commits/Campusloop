import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

import App from './App.jsx'
import { ProfileProvider } from './context/ProfileContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import './index.css'

const root = ReactDOM.createRoot(document.getElementById('root'))
root.render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <ProfileProvider>
          <App />
          <Toaster position="top-right" />
        </ProfileProvider>
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
)
