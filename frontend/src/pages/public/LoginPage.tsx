import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useAuth, dashboardPathForRole } from '@/context/AuthContext'
import { ApiError } from '@/api/client'
import { BlurText } from '@/components/ui/BlurText'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { SubtleHeroGrid } from '@/components/ui/SubtleHeroGrid'
import { ErrorBanner } from '@/components/ui/States'

export function LoginPage() {
  const { login, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = (location.state as { from?: string } | null)?.from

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

  return (
    <SubtleHeroGrid>
      <div className="flex min-h-screen flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="focus-ring inline-flex items-center gap-2.5 rounded-lg text-base font-medium text-navy">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-navy via-navy to-teal text-white shadow-sm ring-1 ring-saffron/30">
              <Compass className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <span>PlacementPath</span>
          </Link>

          <SpotlightCard className="relative mt-6 p-7">
            <BorderBeam duration={11} />
            <BlurText text="Sign in" className="text-2xl font-medium tracking-tight text-navy" />
            <p className="mt-1 text-sm text-navy-secondary">
              Access your student, recruiter, or placement officer workspace.
            </p>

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
                  placeholder="name@university.edu"
                  className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-navy">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <ShimmerButton type="submit" disabled={submitting} className="w-full">
                {submitting ? 'Signing in...' : 'Sign in'}
              </ShimmerButton>
            </form>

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
