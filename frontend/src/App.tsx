import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { AuthProvider, dashboardPathForRole, useAuth } from '@/context/AuthContext'
import type { Role } from '@/types/api'
import { LoadingState } from '@/components/ui/States'

const LandingPage = lazy(() =>
  import('@/pages/public/LandingPage').then((m) => ({ default: m.LandingPage }))
)
const LoginPage = lazy(() =>
  import('@/pages/public/LoginPage').then((m) => ({ default: m.LoginPage }))
)
const RegisterPage = lazy(() =>
  import('@/pages/public/RegisterPage').then((m) => ({ default: m.RegisterPage }))
)
const OpportunitiesPage = lazy(() =>
  import('@/pages/public/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage }))
)
const OpportunityDetailPage = lazy(() =>
  import('@/pages/public/OpportunityDetailPage').then((m) => ({ default: m.OpportunityDetailPage }))
)
const StudentDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
)
const StudentProfilePage = lazy(() =>
  import('@/pages/student/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage }))
)
const StudentApplicationsPage = lazy(() =>
  import('@/pages/student/StudentApplicationsPage').then((m) => ({ default: m.StudentApplicationsPage }))
)
const AtsCheckerPage = lazy(() =>
  import('@/pages/student/AtsCheckerPage').then((m) => ({ default: m.AtsCheckerPage }))
)
const DrivesCalendarPage = lazy(() =>
  import('@/pages/student/DrivesCalendarPage').then((m) => ({ default: m.DrivesCalendarPage }))
)
const MissedOpportunitiesPage = lazy(() =>
  import('@/pages/student/MissedOpportunitiesPage').then((m) => ({ default: m.MissedOpportunitiesPage }))
)
const RecruiterDashboardPage = lazy(() =>
  import('@/pages/recruiter/RecruiterDashboardPage').then((m) => ({ default: m.RecruiterDashboardPage }))
)
const CompanyProfilePage = lazy(() =>
  import('@/pages/recruiter/CompanyProfilePage').then((m) => ({ default: m.CompanyProfilePage }))
)
const RecruiterPostingsPage = lazy(() =>
  import('@/pages/recruiter/RecruiterPostingsPage').then((m) => ({ default: m.RecruiterPostingsPage }))
)
const PostingFormPage = lazy(() =>
  import('@/pages/recruiter/PostingFormPage').then((m) => ({ default: m.PostingFormPage }))
)
const RecruiterApplicantsPage = lazy(() =>
  import('@/pages/recruiter/RecruiterApplicantsPage').then((m) => ({ default: m.RecruiterApplicantsPage }))
)
const RecruiterDrivesPage = lazy(() =>
  import('@/pages/recruiter/RecruiterDrivesPage').then((m) => ({ default: m.RecruiterDrivesPage }))
)
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
)
const AdminStudentsPage = lazy(() =>
  import('@/pages/admin/AdminStudentsPage').then((m) => ({ default: m.AdminStudentsPage }))
)
const AdminRecruitersPage = lazy(() =>
  import('@/pages/admin/AdminRecruitersPage').then((m) => ({ default: m.AdminRecruitersPage }))
)
const CompanyDirectoryPage = lazy(() =>
  import('@/pages/admin/CompanyDirectoryPage').then((m) => ({ default: m.CompanyDirectoryPage }))
)
const NotFoundPage = lazy(() =>
  import('@/pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
)

function RouteFallback() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <LoadingState label="Loading workspace" />
    </div>
  )
}

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: Role[]
  children: React.ReactNode
}) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <LoadingState label="Checking session" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={dashboardPathForRole(user.role)} replace />
  }

  return <>{children}</>
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/opportunities" element={<OpportunitiesPage />} />
            <Route path="/opportunities/:id" element={<OpportunityDetailPage />} />
            <Route path="/companies" element={<CompanyDirectoryPage />} />

            <Route
              path="/drives"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'RECRUITER', 'ADMIN']}>
                  <DrivesCalendarPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/missed-opportunities"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <MissedOpportunitiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/applications"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/ats-checker"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <AtsCheckerPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/recruiter/dashboard"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/company"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <CompanyProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/postings"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterPostingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/postings/new"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <PostingFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/postings/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <PostingFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/postings/:id/applicants"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterApplicantsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/drives"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterDrivesPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/recruiters"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminRecruitersPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
    </MotionConfig>
  )
}

export default App
