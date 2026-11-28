import React, { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { useAuth, dashboardPathForRole } from '@/context/AuthContext'
import { ApiError } from '@/api/client'
import { AnimatedTabs } from '@/components/ui/AnimatedTabs'
import { BlurText } from '@/components/ui/BlurText'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { GoogleSignInButton } from '@/components/ui/GoogleSignInButton'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { SubtleHeroGrid } from '@/components/ui/SubtleHeroGrid'
import { ErrorBanner } from '@/components/ui/States'

type PortalRole = 'STUDENT' | 'RECRUITER' | 'ADMIN'

const PORTAL_TABS: { label: string; value: PortalRole }[] = [
  { label: 'Student Login', value: 'STUDENT' },
  { label: 'Recruiter Login', value: 'RECRUITER' },
  { label: 'Admin Login', value: 'ADMIN' },
]

const PORTAL_COPY: Record<PortalRole, { heading: string; description: string; placeholder: string }> = {
  STUDENT: {
    heading: 'Student Sign in',
    description: 'Access your skill roadmap, ATS resume checker, 20-MCQ proctored verifications, and job applications.',
    placeholder: 'student@university.edu',
  },
  RECRUITER: {
    heading: 'Recruiter Sign in',
    description: 'Manage company openings, inspect matched student resumes, and update shortlisting timelines.',
    placeholder: 'recruiter@company.com',
  },
  ADMIN: {
    heading: 'Admin Sign in',
    description: 'Monitor campus placement metrics, hiring funnels, and skill-gap analytics.',
    placeholder: 'officer@university.edu',
  },
}

export function LoginPage() {
  const { user, login, loginWithGoogle, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [selectedPortal, setSelectedPortal] = useState<PortalRole>('STUDENT')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = (location.state as { from?: string } | null)?.from
  const copy = PORTAL_COPY[selectedPortal]

  if (user) {
    return <Navigate to={redirectTo || dashboardPathForRole(user.role)} replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    clearSessionExpiredMessage()
    setSubmitting(true)
    try {
      const loggedIn = await login(email, password)
      navigate(redirectTo || dashboardPathForRole(loggedIn.role), { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in right now')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleCredential = async (credential: string) => {
    setError(null)
    clearSessionExpiredMessage()
    setSubmitting(true)
    try {
      const loggedIn = await loginWithGoogle(credential, selectedPortal)
      navigate(redirectTo || dashboardPathForRole(loggedIn.role), { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Google Sign-In failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SubtleHeroGrid>
      <div className="flex min-h-screen flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              className="focus-ring inline-flex items-center rounded-full px-1 py-1"
            >
              <BrandLogo size="md" />
            </Link>

            <Link
              to="/"
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border hairline bg-surface-card px-3.5 text-xs font-medium text-navy shadow-sm transition-colors hover:border-teal/40 hover:bg-surface-muted"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-teal" strokeWidth={1.75} />
              Back to home
            </Link>
          </div>

          <SpotlightCard className="mt-6 rounded-3xl p-7">
            <AnimatedTabs
              tabs={PORTAL_TABS}
              value={selectedPortal}
              onChange={setSelectedPortal}
              layoutGroupId="login-portal-tabs"
              className="w-full"
            />

            <div className="mt-5">
              <BlurText
                key={selectedPortal}
                text={copy.heading}
                className="text-2xl font-medium tracking-tight text-navy"
              />
              <p className="mt-1.5 text-sm leading-relaxed text-navy-secondary">
                {copy.description}
              </p>
            </div>

            {sessionExpiredMessage && (
              <div className="mt-4">
                <ErrorBanner message={sessionExpiredMessage} />
              </div>
            )}

            {error && (
              <div className="mt-4">
                <ErrorBanner message={error} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-navy">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={copy.placeholder}
                  className="focus-ring mt-1.5 h-11 w-full rounded-2xl border hairline bg-surface-canvas px-4 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-navy">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="focus-ring h-11 w-full rounded-2xl border hairline bg-surface-canvas pl-4 pr-11 text-sm text-navy"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="focus-ring absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-navy-muted transition-colors hover:bg-surface-muted hover:text-navy"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.7} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.7} />
                    )}
                  </button>
                </div>
              </div>

              <ShimmerButton type="submit" disabled={submitting} className="h-11 w-full rounded-2xl">
                {submitting ? 'Signing in...' : `Sign in`}
              </ShimmerButton>
            </form>

            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              disabled={submitting}
            />

            <p className="mt-5 text-center text-sm text-navy-secondary">
              New to PlacementPath?{' '}
              <Link to="/register" className="font-medium text-teal hover:underline">
                Create a student or recruiter account
              </Link>
            </p>
          </SpotlightCard>
        </div>
      </div>
    </SubtleHeroGrid>
  )
}
