import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)
let initialAuthRequest

function getInitialAuthRequest() {
  if (!initialAuthRequest) initialAuthRequest = api.get('/auth/me')
  return initialAuthRequest
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoaded, setLoaded] = useState(false)
  const [authError, setAuthError] = useState(null)
  const refreshUser = useCallback(async () => {
    try { const { data } = await api.get('/auth/me'); setUser(data.user); setAuthError(null); return data.user }
    catch (error) {
      setUser(null)
      if (error.response?.status !== 401) {
        setAuthError(error.response?.data?.message || 'Could not check the current CampusLoop session.')
        console.error('CampusLoop session check failed:', error)
      } else setAuthError(null)
      return null
    }
    finally { setLoaded(true) }
  }, [])
  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('campusloop:unauthorized', handleUnauthorized)
    let active = true
    getInitialAuthRequest().then(({ data }) => {
      if (!active) return
      setUser(data.user)
      setAuthError(null)
    }).catch((error) => {
      if (!active) return
      setUser(null)
      if (error.response?.status !== 401) {
        setAuthError(error.response?.data?.message || 'Could not check the current CampusLoop session.')
        console.error('CampusLoop session check failed:', error)
      }
    }).finally(() => { if (active) setLoaded(true) })
    return () => { active = false; window.removeEventListener('campusloop:unauthorized', handleUnauthorized) }
  }, [])
  const login = useCallback(async (credentials) => { const { data } = await api.post('/auth/login', credentials); setUser(data.user); setAuthError(null); return data.user }, [])
  const register = useCallback(async (details) => (await api.post('/auth/register', details)).data, [])
  const logout = useCallback(async () => { try { await api.post('/auth/logout') } finally { setUser(null); setAuthError(null) } }, [])
  // Student JWTs are intentionally HttpOnly cookies, so browser code must not
  // try to read or synthesize a bearer token. The shared API client sends the
  // cookie and strips legacy `Bearer null` headers from existing page helpers.
  const value = useMemo(() => ({ user, isLoaded, isLoading: !isLoaded, authError, isSignedIn: Boolean(user), isAuthenticated: Boolean(user), userId: user?.id || null, getToken: async () => null, login, register, logout, refreshUser, updateUser: setUser }), [user, isLoaded, authError, login, register, logout, refreshUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used within AuthProvider'); return value }
