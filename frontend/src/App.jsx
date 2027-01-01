
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'

import MainLayout from './components/layout/MainLayout'

// Student authentication pages
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import VerifyEmail from './pages/VerifyEmail'

// Admin pages
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminWorkspacePage from './pages/admin/AdminWorkspacePage'
import AdminProtectedRoute from './components/admin/AdminProtectedRoute'
import AdminLayout from './components/admin/AdminLayout'
import { ADMIN_SECTIONS } from './components/admin/adminNavigation'

import StudentManagement from './pages/admin/StudentManagement'
import ResourceManagement from './pages/admin/ResourceManagement'
import AcademicResourceManagement from './pages/admin/AcademicResourceManagement'

// Student pages
import Dashboard from './pages/Dashboard'
import ResourceExchange from './pages/ResourceExchange'
import CampusFeed from './pages/CampusFeed'
import StudentPublicProfile from './pages/StudentPublicProfile'
import Events from './pages/Events'
import StudyGroups from './pages/StudyGroups'
import Messages from './pages/Messages'
import Profile from './pages/Profile'
import AcademicResources from './pages/AcademicResources'
import MyRequests from './pages/MyRequests'
import LostAndFound from './pages/LostAndFound'
import Settings from './pages/Settings'
import WhatIfSimulator from './pages/WhatIfSimulator'

// Student protected route
function ProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth()

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="mt-4 text-sm text-slate-500">
            Loading CampusLoop...
          </p>
        </div>
      </div>
    )
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace />
  }

  return children
}

function App() {
  return (
    <Routes>
      {/* Student authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Admin authentication */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Protected admin portal */}
      <Route
        path="/admin"
        element={
          <AdminProtectedRoute>
            <AdminLayout />
          </AdminProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />

        <Route path="dashboard" element={<AdminDashboard />} />

        {ADMIN_SECTIONS.map((section) => (
          <Route
            key={section.route}
            path={section.route}
            element={
              section.route === 'students' ? (
                <StudentManagement />
              ) : section.route === 'resources' ? (
                <ResourceManagement />
              ) : section.route === 'academic-resources' ? (
                <AcademicResourceManagement />
              ) : (
                <AdminWorkspacePage section={section} />
              )
            }
          />
        ))}
      </Route>

      {/* Student application */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="dashboard" element={<Dashboard />} />

        {/* Campus services */}
        <Route path="resources" element={<ResourceExchange />} />
        <Route path="my-requests" element={<MyRequests />} />
        <Route path="academics" element={<AcademicResources />} />
        <Route path="lost-found" element={<LostAndFound />} />
        <Route path="what-if" element={<WhatIfSimulator />} />

        {/* Community */}
        <Route path="feed" element={<CampusFeed />} />
        <Route path="students/:clerkId" element={<StudentPublicProfile />} />
        <Route path="events" element={<Events />} />
        <Route path="study-groups" element={<StudyGroups />} />
        <Route path="messages" element={<Messages />} />

        {/* Other features */}
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/register" replace />} />
    </Routes>
  )
}

export default App
