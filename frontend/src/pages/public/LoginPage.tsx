import React, { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { useAuth, dashboardPathForRole } from '@/context/AuthContext'
import { ApiError } from '@/api/client'
import { AnimatedTabs } from '@/components/ui/MotionPrimitives'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { GoogleSignInButton } from '@/components/ui/GoogleSignInButton'
import { ErrorBanner } from '@/components/ui/States'
import { IsometricResumeShieldIcon } from '@/assets/illustrations/Illustrations'

type PortalRole = 'STUDENT' | 'RECRUITER' | 'ADMIN'

const PORTAL_TABS: { label: string; value: PortalRole }[] = [
  { label: 'Student', value: 'STUDENT' },
  { label: 'Recruiter', value: 'RECRUITER' },
  { label: 'Placement officer', value: 'ADMIN' },
]

const PORTAL_COPY: Record<PortalRole, { heading: string; description: string; placeholder: string }> = {
  STUDENT: {
    heading: 'Student sign in',
    description: 'Access your skill roadmap, >80% ATS resume audit, 20-MCQ proctored tests, and job tracker.',
    placeholder: 'student@university.edu',
  },
  RECRUITER: {
    heading: 'Recruiter sign in',
    description: 'Publish openings, inspect candidate resumes and match scores, and manage shortlists.',
    placeholder: 'recruiter@company.com',
  },
  ADMIN: {
    heading: 'Placement officer sign in',
    description: 'Monitor campus placement telemetry, department reports, proctoring logs, and policies.',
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
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-12">
      {/* Left Architectural Slate-Indigo Brand Panel */}
      <aside className="hidden bg-gradient-to-br from-slate-900 via-[#1E293B] to-slate-800 p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div>
          <Link to="/" className="focus-ring inline-flex rounded-lg">
            <BrandLogo size="lg" inverted />
          </Link>

          <div className="mt-12 max-w-md">
            <h2 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white">
              Class <span className="font-serif font-normal italic text-slate-300">to</span>{' '}
              <span className="text-cobalt">Career</span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              Structured placement intelligence for students, recruiters, and placement cells.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-slate-300">
              {[
                'Verified 20-MCQ proctored technical credentials',
                'Automated >80% ATS resume gatekeeper',
                'Live hiring rounds, drives, and offer tracking',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.8} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex items-center gap-4 rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm">
              <IsometricResumeShieldIcon className="h-12 w-12 shrink-0" />
              <div className="text-xs leading-relaxed text-slate-300">
                Single sign-on or campus credentials verify role capabilities directly against Spring Security policies.
              </div>
            </div>
          </div>
        </div>

        <p className="font-mono text-xs text-slate-400">
          HttpOnly cookie authentication · Sliding inactivity guard
        </p>
      </aside>

      {/* Right Auth Form Column */}
      <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="focus-ring rounded-lg lg:hidden">
              <BrandLogo size="sm" />
            </Link>
            <Link
              to="/"
              className="focus-ring ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink-secondary hover:bg-paper-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
              Home
            </Link>
          </div>

          <div className="panel-elevated mt-6 rounded-2xl p-6 sm:p-8">
            <AnimatedTabs
              tabs={PORTAL_TABS}
              value={selectedPortal}
              onChange={setSelectedPortal}
              layoutGroupId="login-portal-tabs"
              className="w-full"
            />

            <div className="mt-5">
              <h1 className="text-xl font-semibold tracking-tight text-ink">{copy.heading}</h1>
              <p className="mt-1 text-sm text-ink-secondary">{copy.description}</p>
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
                <label htmlFor="login-email" className="block text-sm font-medium text-ink">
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
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3.5 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-ink">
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
                    className="focus-ring h-10 w-full rounded-lg border hairline bg-paper pl-3.5 pr-10 text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="focus-ring absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:bg-paper-muted hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="focus-ring flex h-10 w-full items-center justify-center rounded-lg bg-cobalt text-sm font-medium text-white transition-colors hover:bg-cobalt-hover disabled:opacity-50"
              >
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <GoogleSignInButton onCredential={handleGoogleCredential} disabled={submitting} />

            <p className="mt-5 text-center text-sm text-ink-secondary">
              New to Class to Career?{' '}
              <Link to="/register" className="font-medium text-cobalt hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
