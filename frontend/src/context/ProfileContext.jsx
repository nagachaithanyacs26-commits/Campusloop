import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'
import { useLocation } from 'react-router-dom'

import { useAuth } from './AuthContext.jsx'
import { getMyProfile, updateMyProfile } from '../services/api'

const ProfileContext = createContext(null)

const defaultProfile = {
  name: '',
  headline: 'Student at CampusLoop',
  email: '',
  phone: '',
  location: '',
  course: '',
  department: '',
  year: '',
  college: '',
  bio: '',
  skills: [],
  interests: [],
  github: '',
  linkedin: '',
  website: '',
  avatar: '',
}

export function ProfileProvider({ children }) {
  const { isLoaded, isSignedIn, user } = useAuth()
  const location = useLocation()

  const [profile, setProfile] = useState(defaultProfile)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState(null)

  // Load profile from MongoDB
  const refreshProfile = useCallback(async () => {
    if (!isLoaded) return

    // Profile data is only needed inside the student application. Keeping this
    // request off public auth pages prevents a missing or stale cookie from
    // producing a protected /users/me request while the user is signing in.
    const isStudentAppRoute = /^\/(?:$|dashboard(?:\/|$)|resources(?:\/|$)|my-requests(?:\/|$)|academics(?:\/|$)|lost-found(?:\/|$)|what-if(?:\/|$)|feed(?:\/|$)|students(?:\/|$)|events(?:\/|$)|study-groups(?:\/|$)|messages(?:\/|$)|profile(?:\/|$)|settings(?:\/|$))/.test(location.pathname)
    if (!isStudentAppRoute) {
      setProfile(defaultProfile)
      setProfileLoading(false)
      setProfileError(null)
      return
    }

    if (!isSignedIn) {
      setProfile(defaultProfile)
      setProfileLoading(false)
      setProfileError(null)
      return
    }

    // The auth state can be invalidated while this effect is queued (for
    // example, when an expired cookie is rejected by the API). Avoid starting
    // a protected profile request after the user has already signed out.
    if (!user) return

    try {
      setProfileLoading(true)
      setProfileError(null)

      const response = await getMyProfile()
      const mongoUser = response.user || {}

      setProfile({
        ...defaultProfile,
        ...mongoUser,
        name: mongoUser.name || user?.name || '',
        email: mongoUser.email || user?.email || '',
        skills: mongoUser.skills || [],
        interests: mongoUser.interests || [],
      })
    } catch (error) {
      if (error.response?.status === 401) {
        setProfile(defaultProfile)
        setProfileError(null)
        return
      }

      console.error('Profile loading error:', error)

      setProfileError(
        error.response?.data?.message ||
        error.message ||
        'Unable to load your profile.'
      )
    } finally {
      setProfileLoading(false)
    }
  }, [isLoaded, isSignedIn, location.pathname, user])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  // Save profile to MongoDB
  const saveProfile = async (profileData) => {
    const response = await updateMyProfile(profileData)

    if (!response.user) {
      throw new Error('The server did not return the updated profile.')
    }

    setProfile({
      ...defaultProfile,
      ...response.user,
      skills: response.user.skills || [],
      interests: response.user.interests || [],
    })

    return response.user
  }

  return (
    <ProfileContext.Provider
      value={{
        profile,
        setProfile,
        saveProfile,
        refreshProfile,
        profileLoading,
        profileError,
      }}
    >
      {children}
    </ProfileContext.Provider>
  )
}

export function useProfile() {
  const context = useContext(ProfileContext)

  if (!context) {
    throw new Error('useProfile must be used inside ProfileProvider')
  }

  return context
}
