import React, { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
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

const ROLE_TABS = [
  { label: 'Student', value: 'STUDENT' },
  { label: 'Recruiter', value: 'RECRUITER' },
] as const

export function RegisterPage() {
  const { user, register, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState<'STUDENT' | 'RECRUITER'>('STUDENT')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [department, setDepartment] = useState('')
  const [graduationYear, setGraduationYear] = useState('2026')
  const [cgpa, setCgpa] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate to={dashboardPathForRole(user.role)} replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const created = await register({
        fullName,
        email,
        password,
        role,
        companyName: role === 'RECRUITER' ? companyName : undefined,
        department: role === 'STUDENT' && department.trim() ? department.trim() : undefined,
        graduationYear: role === 'STUDENT' && graduationYear ? Number(graduationYear) : undefined,
        cgpa: role === 'STUDENT' && cgpa ? Number(cgpa) : undefined,
      })
      navigate(dashboardPathForRole(created.role), { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = err.fieldErrors ? Object.values(err.fieldErrors)[0] : null
        setError(firstField || err.message)
      } else {
        setError('Unable to create account right now')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SubtleHeroGrid>
      <div className="flex min-h-screen flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-lg">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="focus-ring inline-flex items-center rounded-full px-1 py-1">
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
            <BlurText text="Create account" className="text-2xl font-medium tracking-tight text-navy" />
            <p className="mt-1 text-sm text-navy-secondary">
              Register as a student or recruiter. Placement officer accounts are provisioned by backend configuration.
            </p>

            {error && (
              <div className="mt-4">
                <ErrorBanner message={error} />
              </div>
            )}

            <div className="mt-5">
              <AnimatedTabs
                tabs={ROLE_TABS}
                value={role}
                onChange={setRole}
                layoutGroupId="register-role-tabs"
                className="w-full"
              />
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-navy">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-navy">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-navy">
                  Password (minimum 8 characters)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="focus-ring h-10 w-full rounded-2xl border hairline bg-surface-canvas pl-3 pr-10 text-sm text-navy"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="focus-ring absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-navy-muted hover:bg-surface-muted hover:text-navy"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.7} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.7} />
                    )}
                  </button>
                </div>
              </div>

              {role === 'RECRUITER' ? (
                <div>
                  <label htmlFor="reg-company" className="block text-sm font-medium text-navy">
                    Company name
                  </label>
                  <input
                    id="reg-company"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
                  />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-1">
                    <label htmlFor="reg-dept" className="block text-sm font-medium text-navy">
                      Department
                    </label>
                    <input
                      id="reg-dept"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Computer Science"
                      className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-year" className="block text-sm font-medium text-navy">
                      Graduation year
                    </label>
                    <input
                      id="reg-year"
                      type="number"
                      min={2020}
                      max={2035}
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-cgpa" className="block text-sm font-medium text-navy">
                      CGPA
                    </label>
                    <input
                      id="reg-cgpa"
                      type="number"
                      step="0.01"
                      min={0}
                      max={10}
                      value={cgpa}
                      onChange={(e) => setCgpa(e.target.value)}
                      placeholder="8.20"
                      className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
                    />
                  </div>
                </div>
              )}

              <ShimmerButton type="submit" disabled={submitting} className="w-full">
                {submitting ? 'Creating account...' : 'Create account'}
              </ShimmerButton>
            </form>

            <GoogleSignInButton
              disabled={submitting}
              onCredential={async (credential) => {
                setError(null)
                setSubmitting(true)
                try {
                  const created = await loginWithGoogle(
                    credential,
                    role,
                    role === 'RECRUITER' ? companyName : undefined
                  )
                  navigate(dashboardPathForRole(created.role), { replace: true })
                } catch (err) {
                  setError(err instanceof ApiError ? err.message : 'Google Sign-Up failed')
                } finally {
                  setSubmitting(false)
                }
              }}
            />

            <p className="mt-5 text-center text-sm text-navy-secondary">
              Already registered?{' '}
              <Link to="/login" className="font-medium text-teal hover:underline">
                Sign in
              </Link>
            </p>
          </SpotlightCard>
        </div>
      </div>
    </SubtleHeroGrid>
  )
}
