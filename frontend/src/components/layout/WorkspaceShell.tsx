import React, { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Briefcase,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClockAlert,
  FileCheck2,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  UserCheck,
  UserCircle2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { studentApi } from '@/api/endpoints'
import { CursorAmbientBackdrop } from '@/components/ui/AceternityPrimitives'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { CommandPalette } from '@/components/ui/CommandPalette'
import { FloatingDock } from '@/components/ui/MagicPrimitives'
import { NotificationBell } from '@/components/ui/NotificationBell'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  shortLabel?: string
  icon: LucideIcon
}

export function WorkspaceShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: React.ReactNode
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [adminRailExpanded, setAdminRailExpanded] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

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

  const studentNav: NavItem[] = [
    { to: '/student/dashboard', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
    { to: '/opportunities', label: 'Opportunities', shortLabel: 'Roles', icon: Briefcase },
    { to: '/student/ats-checker', label: 'ATS audit', shortLabel: 'ATS', icon: FileSearch },
    { to: '/student/applications', label: 'Job tracker', shortLabel: 'Tracker', icon: FileCheck2 },
    { to: '/drives', label: 'Drive calendar', icon: CalendarDays },
    { to: '/student/missed-opportunities', label: 'Missed', icon: ClockAlert },
    { to: '/companies', label: 'Companies', icon: Building2 },
    { to: '/student/profile', label: 'Profile & skills', icon: UserCircle2 },
  ]

  const recruiterNav: NavItem[] = [
    { to: '/recruiter/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/recruiter/postings', label: 'Postings', icon: Briefcase },
    { to: '/recruiter/drives', label: 'Drives', icon: CalendarDays },
    { to: '/recruiter/company', label: 'Company', icon: Building2 },
  ]

  const adminNav: NavItem[] = [
    { to: '/admin/dashboard', label: 'Intelligence', icon: LayoutDashboard },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/recruiters', label: 'Recruiters', icon: UserCheck },
    { to: '/companies', label: 'Companies', icon: Building2 },
    { to: '/drives', label: 'Drives', icon: CalendarDays },
    { to: '/opportunities', label: 'Openings', icon: Briefcase },
  ]

  const publicNav: NavItem[] = [
    { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
    { to: '/companies', label: 'Companies', icon: Building2 },
  ]

  const skipLink = (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-obsidian focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
    >
      Skip to main content
    </a>
  )

  const commandButton = (inverted = false) => (
    <button
      type="button"
      onClick={() => setCommandOpen(true)}
      aria-label="Open quick jump command palette"
      className={cn(
        'focus-ring hidden h-8 items-center gap-2 rounded-lg border px-2.5 text-xs transition-colors sm:inline-flex',
        inverted
          ? 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
          : 'hairline bg-paper text-ink-secondary hover:bg-paper-muted hover:text-ink'
      )}
    >
      <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
      <span>Jump</span>
      <kbd
        className={cn(
          'rounded border px-1 py-0.5 font-mono text-[10px]',
          inverted ? 'border-white/15 bg-white/5 text-slate-300' : 'hairline bg-paper-card text-ink-muted'
        )}
      >
        Ctrl K
      </kbd>
    </button>
  )

  /* =========================================================
   * LAYOUT 1: ADMIN — Collapsible Icon-First Institutional Rail
   * ========================================================= */
  if (user?.role === 'ADMIN') {
    return (
      <div className="relative min-h-screen bg-paper text-ink lg:flex">
        <CursorAmbientBackdrop />
        {skipLink}

        {/* Collapsible Icon-First Rail (Desktop) */}
        <aside
          aria-label="Placement officer navigation"
          className={cn(
            'hidden shrink-0 border-r hairline bg-paper-card transition-[width] duration-200 lg:flex lg:flex-col',
            adminRailExpanded ? 'w-56' : 'w-16'
          )}
        >
          <div className="sticky top-0 flex h-screen flex-col justify-between p-2.5">
            <div>
              <div className="flex items-center justify-between px-1 py-1.5">
                <Link to="/admin/dashboard" className="focus-ring flex items-center gap-2 overflow-hidden rounded-lg p-1">
                  <svg viewBox="0 0 32 32" fill="none" className="h-7 w-7 shrink-0" aria-hidden="true">
                    <rect x="2" y="2" width="28" height="28" rx="7" fill="#1E293B" />
                    <path d="M9 21V11L16 8L23 11V21" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M12 16.5L15 19.5L21 13.5" stroke="#DC3E26" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {adminRailExpanded && (
                    <span className="truncate font-display text-sm font-bold tracking-tight text-ink">
                      Class to Career
                    </span>
                  )}
                </Link>
              </div>

              <button
                type="button"
                onClick={() => setAdminRailExpanded((prev) => !prev)}
                aria-label={adminRailExpanded ? 'Collapse navigation rail' : 'Expand navigation rail'}
                className="focus-ring mt-2 flex h-7 w-full items-center justify-center rounded-md border hairline bg-paper text-ink-muted hover:bg-paper-muted hover:text-ink"
              >
                {adminRailExpanded ? (
                  <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
              </button>

              <nav aria-label="Institutional sections" className="mt-4 space-y-1">
                {adminNav.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={item.label}
                      className={({ isActive }) =>
                        cn(
                          'focus-ring flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors',
                          isActive
                            ? 'bg-cobalt-soft font-medium text-cobalt'
                            : 'text-ink-secondary hover:bg-paper-muted hover:text-ink',
                          !adminRailExpanded && 'justify-center px-0'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                      {adminRailExpanded && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  )
                })}
              </nav>
            </div>

            <div className="space-y-2 border-t hairline pt-3">
              {adminRailExpanded && (
                <div className="px-2">
                  <p className="truncate text-xs font-medium text-ink">{user.fullName}</p>
                  <p className="truncate text-[11px] text-ink-muted">Placement officer</p>
                </div>
              )}
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                title="Sign out"
                className={cn(
                  'focus-ring flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-ink-secondary hover:bg-paper-muted hover:text-ink disabled:opacity-50',
                  !adminRailExpanded && 'justify-center px-0'
                )}
              >
                <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                {adminRailExpanded && <span>{loggingOut ? 'Signing out...' : 'Sign out'}</span>}
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Admin Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b hairline bg-paper-card px-4 lg:hidden">
          <Link to="/admin/dashboard" className="focus-ring rounded-lg">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="focus-ring rounded-lg border hairline bg-paper p-2 text-ink"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="border-b hairline bg-paper-card px-4 py-3 lg:hidden">
            <nav className="grid grid-cols-2 gap-1.5">
              {adminNav.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium',
                        isActive ? 'bg-cobalt-soft text-cobalt' : 'text-ink-secondary hover:bg-paper-muted'
                      )
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border hairline py-2 text-xs font-medium text-ink-secondary"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-20 hidden h-14 items-center justify-between border-b hairline bg-paper-card/95 px-6 backdrop-blur-sm lg:flex">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="rounded-md border border-cobalt-border bg-cobalt-soft px-2 py-0.5 font-mono font-medium text-cobalt">
                Placement Cell
              </span>
              <span className="text-ink-muted">/</span>
              <span className="font-medium text-ink">{title}</span>
            </div>
            <div className="flex items-center gap-2.5">
              {commandButton(false)}
              <NotificationBell />
            </div>
          </div>

          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
            <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b hairline pb-4">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[30px]">
                  {title}
                </h1>
                {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </header>
            <main id="main-content" tabIndex={-1} className="focus:outline-none">
              {children}
            </main>
          </div>
        </div>

        <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      </div>
    )
  }

  /* =========================================================
   * LAYOUT 2: RECRUITER — Obsidian Pipeline Command Header
   * ========================================================= */
  if (user?.role === 'RECRUITER') {
    return (
      <div className="relative min-h-screen bg-paper text-ink">
        <CursorAmbientBackdrop />
        {skipLink}

        <header className="sticky top-0 z-30 border-b border-white/10 bg-gradient-to-r from-slate-900 via-[#1E293B] to-indigo-950 text-white">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8">
            <div className="flex items-center gap-6">
              <Link to="/recruiter/dashboard" className="focus-ring flex items-center gap-2.5 rounded-lg">
                <BrandLogo size="sm" inverted />
                <span className="hidden rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-slate-300 md:inline-block">
                  Recruiter
                </span>
              </Link>

              <nav aria-label="Recruiter navigation" className="hidden items-center gap-1 md:flex">
                {recruiterNav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'focus-ring rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                        isActive
                          ? 'bg-white/10 text-white'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              {commandButton(true)}
              <Link
                to="/recruiter/postings/new"
                className="focus-ring hidden h-8 items-center gap-1.5 rounded-lg bg-cobalt px-3 text-xs font-medium text-white transition-colors hover:bg-cobalt-hover sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
                New posting
              </Link>
              <NotificationBell inverted />
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="focus-ring hidden h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs text-slate-300 hover:bg-white/10 hover:text-white md:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Sign out</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="focus-ring rounded-lg border border-white/15 p-1.5 text-slate-200 md:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-white/10 bg-obsidian-raised px-4 py-3 md:hidden">
              <div className="flex flex-col gap-1">
                {recruiterNav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'rounded-lg px-3 py-2 text-xs font-medium',
                        isActive ? 'bg-white/10 text-white' : 'text-slate-300'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <Link
                  to="/recruiter/postings/new"
                  className="mt-1 rounded-lg bg-cobalt px-3 py-2 text-center text-xs font-medium text-white"
                >
                  New posting
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}
        </header>

        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b hairline pb-4">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[30px]">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </header>
          <main id="main-content" tabIndex={-1} className="focus:outline-none">
            {children}
          </main>
        </div>

        <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      </div>
    )
  }

  /* =========================================================
   * LAYOUT 3: STUDENT — Spatial Studio Top Bar + Magic UI FloatingDock
   * ========================================================= */
  if (user?.role === 'STUDENT') {
    const mobileDockItems = studentNav.slice(0, 4)
    const activeSection =
      studentNav.find(
        (item) =>
          location.pathname === item.to ||
          (item.to === '/opportunities' && location.pathname.startsWith('/opportunities/'))
      ) ?? studentNav[0]

    return (
      <div className="relative min-h-screen bg-paper pb-24 text-ink lg:pb-28">
        <CursorAmbientBackdrop />
        {skipLink}

        <header className="sticky top-0 z-30 border-b hairline bg-paper-card/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8">
            <div className="flex items-center gap-3">
              <Link to="/student/dashboard" className="focus-ring rounded-lg">
                <BrandLogo size="sm" />
              </Link>
              <span className="hidden rounded-md border hairline bg-paper-muted px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary sm:inline-block">
                Student Studio
              </span>
              <span className="hidden text-xs text-ink-muted md:inline-block">/</span>
              <span className="hidden text-xs font-medium text-ink md:inline-block">
                {activeSection?.label}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {commandButton(false)}
              <NotificationBell />
              <Link
                to="/student/profile"
                className="focus-ring hidden items-center gap-2 rounded-lg border hairline bg-paper px-2 py-1 text-xs hover:bg-paper-muted sm:inline-flex"
              >
                <ProfileAvatar
                  name={user.fullName}
                  hasPhoto={hasStudentPhoto}
                  photoUrl={studentPhotoUrl}
                  size="sm"
                  className="h-6 w-6 rounded-md"
                />
                <span className="max-w-[120px] truncate font-medium text-ink">
                  {user.fullName.split(' ')[0]}
                </span>
              </Link>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="focus-ring hidden h-8 items-center gap-1 rounded-lg border hairline px-2.5 text-xs text-ink-secondary hover:bg-paper-muted hover:text-ink lg:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>Sign out</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="More navigation links"
                className="focus-ring rounded-lg border hairline bg-paper p-2 text-ink lg:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="border-t hairline bg-paper-card px-4 py-3 lg:hidden">
              <div className="grid grid-cols-2 gap-1.5">
                {studentNav.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium',
                          isActive ? 'bg-cobalt-soft text-cobalt' : 'text-ink-secondary hover:bg-paper-muted'
                        )
                      }
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border hairline py-2 text-xs font-medium text-ink-secondary"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </header>

        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b hairline pb-4">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[30px]">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </header>
          <main id="main-content" tabIndex={-1} className="focus:outline-none">
            {children}
          </main>
        </div>

        {/* Desktop Magic UI Floating Dock */}
        <FloatingDock
          items={studentNav.map((item) => ({
            to: item.to,
            label: item.label,
            icon: item.icon,
          }))}
        />

        {/* Mobile Bottom Dock */}
        <nav
          aria-label="Quick student dock"
          className="fixed bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-2xl border hairline bg-paper-card/95 px-2 py-1.5 shadow-xl backdrop-blur-md lg:hidden"
        >
          {mobileDockItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'focus-ring flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors',
                  active ? 'bg-cobalt text-white' : 'text-ink-secondary hover:bg-paper-muted hover:text-ink'
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{item.shortLabel ?? item.label}</span>
              </Link>
            )
          })}
        </nav>

        <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      </div>
    )
  }

  /* =========================================================
   * LAYOUT 4: PUBLIC VISITOR — Floating Editorial Header
   * ========================================================= */
  return (
    <div className="relative min-h-screen bg-paper text-ink">
      <CursorAmbientBackdrop />
      {skipLink}

      <header className="sticky top-0 z-30 border-b hairline bg-paper-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-6">
            <Link to="/" className="focus-ring rounded-lg">
              <BrandLogo size="sm" />
            </Link>
            <nav aria-label="Public navigation" className="hidden items-center gap-1 sm:flex">
              {publicNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'focus-ring rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      isActive ? 'bg-cobalt-soft text-cobalt' : 'text-ink-secondary hover:bg-paper-muted hover:text-ink'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {commandButton(false)}
            <Link
              to="/login"
              className="focus-ring rounded-lg px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-paper-muted hover:text-ink"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="focus-ring inline-flex h-8 items-center rounded-lg bg-obsidian px-3.5 text-xs font-medium text-white hover:bg-obsidian-muted"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b hairline pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  )
}
