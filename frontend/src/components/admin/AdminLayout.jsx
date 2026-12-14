import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import AdminHeader from './AdminHeader'
import AdminSidebar from './AdminSidebar'
import { readAdminTheme } from '../../utils/adminPreferences'
import '../../styles/adminTheme.css'

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const preference = readAdminTheme()
      document.documentElement.classList.toggle('admin-theme-dark', preference === 'dark' || preference === 'system' && media.matches)
    }
    applyTheme()
    window.addEventListener('storage', applyTheme)
    window.addEventListener('campusloop-admin-theme-change', applyTheme)
    media.addEventListener('change', applyTheme)
    return () => {
      window.removeEventListener('storage', applyTheme)
      window.removeEventListener('campusloop-admin-theme-change', applyTheme)
      media.removeEventListener('change', applyTheme)
      document.documentElement.classList.remove('admin-theme-dark')
    }
  }, [])

  return (
    <div data-admin-shell className="min-h-screen bg-[#f4f6fb]">
      <AdminSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="min-h-screen lg:pl-[270px]">
        <AdminHeader onMenuClick={() => setMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
