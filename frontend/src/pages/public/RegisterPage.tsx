import React, { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { useAuth, dashboardPathForRole } from '@/context/AuthContext'
import { ApiError } from '@/api/client'
import { AnimatedTabs } from '@/components/ui/MotionPrimitives'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { GoogleSignInButton } from '@/components/ui/GoogleSignInButton'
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
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-12">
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
              Set up your student or recruiter workspace in seconds.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-slate-300">
              {[
                'Students: unlock ATS resume scanning & 20-MCQ proctoring',
                'Recruiters: prepare postings and verify your company profile',
                'Placement officer accounts are provisioned by backend config',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.8} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="font-mono text-xs text-slate-400">
          Direct MySQL persistence · Zero mock data
        </p>
      </aside>

      <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mx-auto w-full max-w-lg">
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
            <h1 className="text-xl font-semibold tracking-tight text-ink">Create account</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Register as a student or recruiter. Placement officer accounts are provisioned separately.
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
                <label htmlFor="reg-name" className="block text-sm font-medium text-ink">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-ink">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-ink">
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
                    className="focus-ring h-10 w-full rounded-lg border hairline bg-paper pl-3 pr-10 text-sm text-ink"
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

              {role === 'RECRUITER' ? (
                <div>
                  <label htmlFor="reg-company" className="block text-sm font-medium text-ink">
                    Company name
                  </label>
                  <input
                    id="reg-company"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                  />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="reg-dept" className="block text-sm font-medium text-ink">
                      Department
                    </label>
                    <input
                      id="reg-dept"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Computer Science"
                      className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-year" className="block text-sm font-medium text-ink">
                      Graduation year
                    </label>
                    <input
                      id="reg-year"
                      type="number"
                      min={2020}
                      max={2035}
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-cgpa" className="block text-sm font-medium text-ink">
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
                      className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink tabular-nums"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="focus-ring flex h-10 w-full items-center justify-center rounded-lg bg-cobalt text-sm font-medium text-white transition-colors hover:bg-cobalt-hover disabled:opacity-50"
              >
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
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

            <p className="mt-5 text-center text-sm text-ink-secondary">
              Already registered?{' '}
              <Link to="/login" className="font-medium text-cobalt hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
