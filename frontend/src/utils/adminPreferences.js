export const ADMIN_THEME_KEY = 'campusloop-admin-theme'
export const ADMIN_NOTIFICATION_PREFERENCES_KEY = 'campusloop-admin-notification-preferences'

export const DEFAULT_ADMIN_NOTIFICATION_PREFERENCES = {
  announcements: true,
  eventApprovals: true,
  permissionRequests: true,
  studentReports: true,
  system: true,
}

export function readAdminTheme() {
  try {
    const value = window.localStorage.getItem(ADMIN_THEME_KEY)
    return ['light', 'dark', 'system'].includes(value) ? value : 'light'
  } catch {
    return 'light'
  }
}

export function saveAdminTheme(value) {
  try { window.localStorage.setItem(ADMIN_THEME_KEY, value) } catch { /* Browser storage may be disabled. */ }
  window.dispatchEvent(new Event('campusloop-admin-theme-change'))
}

export function readAdminNotificationPreferences() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(ADMIN_NOTIFICATION_PREFERENCES_KEY) || '{}')
    return { ...DEFAULT_ADMIN_NOTIFICATION_PREFERENCES, ...saved }
  } catch {
    return { ...DEFAULT_ADMIN_NOTIFICATION_PREFERENCES }
  }
}

export function saveAdminNotificationPreferences(value) {
  try { window.localStorage.setItem(ADMIN_NOTIFICATION_PREFERENCES_KEY, JSON.stringify(value)); return true }
  catch { return false }
}
