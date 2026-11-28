import React from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, dashboardPathForRole, useAuth } from '@/context/AuthContext'
import type { Role } from '@/types/api'
import { LandingPage } from '@/pages/public/LandingPage'
import { LoginPage } from '@/pages/public/LoginPage'
import { RegisterPage } from '@/pages/public/RegisterPage'
import { OpportunitiesPage } from '@/pages/public/OpportunitiesPage'
import { OpportunityDetailPage } from '@/pages/public/OpportunityDetailPage'
import { StudentDashboardPage } from '@/pages/student/StudentDashboardPage'
import { StudentProfilePage } from '@/pages/student/StudentProfilePage'
import { StudentApplicationsPage } from '@/pages/student/StudentApplicationsPage'
import { AtsCheckerPage } from '@/pages/student/AtsCheckerPage'
import { DrivesCalendarPage } from '@/pages/student/DrivesCalendarPage'
import { RecruiterDashboardPage } from '@/pages/recruiter/RecruiterDashboardPage'
import { CompanyProfilePage } from '@/pages/recruiter/CompanyProfilePage'
import { RecruiterPostingsPage } from '@/pages/recruiter/RecruiterPostingsPage'
import { PostingFormPage } from '@/pages/recruiter/PostingFormPage'
import { RecruiterApplicantsPage } from '@/pages/recruiter/RecruiterApplicantsPage'
import { RecruiterDrivesPage } from '@/pages/recruiter/RecruiterDrivesPage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { CompanyDirectoryPage } from '@/pages/admin/CompanyDirectoryPage'
import { LoadingState } from '@/components/ui/States'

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
    <AuthProvider>
      <BrowserRouter>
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

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
