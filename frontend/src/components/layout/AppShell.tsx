import React, { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  Building2,
  CalendarDays,
  ClockAlert,
  FileCheck2,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  UserCheck,
  UserCircle2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { studentApi } from '@/api/endpoints'
import { BlurText } from '@/components/ui/BlurText'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { NotificationBell } from '@/components/ui/NotificationBell'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [studentPhotoUrl, setStudentPhotoUrl] = useState<string | null>(null)
  const [hasStudentPhoto, setHasStudentPhoto] = useState(false)

  useEffect(() => {
    let active = true
    const loadAvatar = () => {
      if (user?.role === 'STUDENT') {
        studentApi
          .getProfile()
          .then((profile) => {
            if (!active) return
            setHasStudentPhoto(profile.hasPhoto)
            setStudentPhotoUrl(profile.photoUrl)
          })
          .catch(() => {})
      } else {
        setHasStudentPhoto(false)
        setStudentPhotoUrl(null)
      }
    }
    loadAvatar()
    window.addEventListener('pp-profile-updated', loadAvatar)
    return () => {
      active = false
      window.removeEventListener('pp-profile-updated', loadAvatar)
    }
  }, [user])

  const navItems: NavItem[] = (() => {
    if (!user) {
      return [
        { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
        { to: '/companies', label: 'Companies', icon: Building2 },
      ]
    }
    if (user.role === 'STUDENT') {
      return [
        { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
        { to: '/student/missed-opportunities', label: 'Missed opportunities', icon: ClockAlert },
        { to: '/student/ats-checker', label: 'ATS checker', icon: FileSearch },
        { to: '/student/applications', label: 'Applications', icon: FileCheck2 },
        { to: '/companies', label: 'Companies', icon: Building2 },
        { to: '/drives', label: 'Drive calendar', icon: CalendarDays },
        { to: '/student/profile', label: 'Profile & skills', icon: UserCircle2 },
      ]
    }
    if (user.role === 'RECRUITER') {
      return [
        { to: '/recruiter/dashboard', label: 'Overview', icon: LayoutDashboard },
        { to: '/recruiter/postings', label: 'Job postings', icon: Briefcase },
        { to: '/recruiter/postings/new', label: 'New posting', icon: PlusCircle },
        { to: '/recruiter/company', label: 'Company profile', icon: Building2 },
        { to: '/recruiter/drives', label: 'Drive calendar', icon: CalendarDays },
      ]
    }
    return [
      { to: '/admin/dashboard', label: 'Placement overview', icon: LayoutDashboard },
      { to: '/admin/students', label: 'Students', icon: Users },
      { to: '/admin/recruiters', label: 'Recruiters', icon: UserCheck },
      { to: '/companies', label: 'Company directory', icon: Building2 },
      { to: '/drives', label: 'Drive calendar', icon: CalendarDays },
      { to: '/opportunities', label: 'Published openings', icon: Briefcase },
    ]
  })()

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logout()
      navigate('/login')
    } finally {
      setLoggingOut(false)
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          to="/"
          className="focus-ring inline-flex items-center rounded-2xl px-2 py-2"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo size="md" />
        </Link>

        <nav aria-label="Workspace navigation" className="mt-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'focus-ring flex h-9 items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-surface-card font-medium text-navy shadow-sm ring-1 ring-inset ring-saffron/30'
                      : 'text-navy-secondary hover:bg-surface-subtle/70 hover:text-navy'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex w-5 shrink-0 items-center justify-center',
                        isActive ? 'text-teal' : 'text-navy-muted'
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>

      {user ? (
        <div className="border-t hairline pt-4">
          <div className="flex items-center gap-2.5 rounded-xl border hairline bg-surface-card/85 p-2.5">
            <ProfileAvatar
              name={user.fullName}
              hasPhoto={hasStudentPhoto}
              photoUrl={studentPhotoUrl}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-navy">{user.fullName}</p>
              <p className="truncate text-[11px] text-navy-muted">{user.email}</p>
              <p className="mt-1 inline-block rounded-full border border-saffron-border bg-saffron-soft px-2 py-0.5 text-[10px] font-medium text-saffron-deep">
                {user.role === 'ADMIN'
                  ? 'Placement officer'
                  : user.role === 'RECRUITER'
                  ? 'Recruiter'
                  : 'Student'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="focus-ring mt-2.5 flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-sm text-navy-secondary transition-colors hover:bg-surface-subtle/70 hover:text-navy disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      ) : (
        <div className="border-t hairline pt-4 space-y-2">
          <Link
            to="/login"
            className="focus-ring flex h-9 w-full items-center justify-center rounded-xl bg-teal px-3 text-sm font-medium text-white transition-colors hover:bg-teal-hover"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="focus-ring flex h-9 w-full items-center justify-center rounded-xl border hairline bg-surface-card px-3 text-sm font-medium text-navy transition-colors hover:bg-surface-muted"
          >
            Create account
          </Link>
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen text-navy lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside
        aria-label="Workspace navigation sidebar"
        className="hidden w-64 shrink-0 border-r hairline bg-surface-muted/75 lg:block"
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b hairline bg-surface-canvas/95 px-4 backdrop-blur-sm lg:hidden">
        <Link to="/" className="focus-ring inline-flex items-center rounded-xl px-1 py-1">
          <BrandLogo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          {user && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="focus-ring rounded-lg border hairline bg-surface-card p-2 text-navy"
          >
            {mobileOpen ? <X className="h-4 w-4" strokeWidth={1.5} /> : <Menu className="h-4 w-4" strokeWidth={1.5} />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-navy/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation sidebar"
            className="relative z-10 h-full w-72 max-w-[85vw] border-r hairline bg-surface-canvas"
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">
          <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b hairline pb-5">
            <div>
              <BlurText
                as="h1"
                text={title}
                className="text-2xl font-medium tracking-tight text-navy sm:text-3xl"
              />
              {subtitle && <p className="mt-1.5 text-sm text-navy-secondary">{subtitle}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {actions}
              {user && <div className="hidden lg:block"><NotificationBell /></div>}
            </div>
          </header>
          <main id="main-content" tabIndex={-1} className="focus:outline-none">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
