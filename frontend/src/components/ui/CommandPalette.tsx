import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  ClockAlert,
  FileCheck2,
  FileSearch,
  LayoutDashboard,
  PlusCircle,
  Search,
  UserCheck,
  UserCircle2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

interface CommandEntry {
  label: string
  hint: string
  to: string
  icon: LucideIcon
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)

  const entries = useMemo<CommandEntry[]>(() => {
    if (!user) {
      return [
        { label: 'Browse open roles', hint: 'Opportunities', to: '/opportunities', icon: Briefcase },
        { label: 'Company directory & alumni', hint: 'Companies', to: '/companies', icon: Building2 },
        { label: 'Sign in', hint: 'Auth', to: '/login', icon: UserCircle2 },
        { label: 'Create account', hint: 'Register', to: '/register', icon: PlusCircle },
      ]
    }
    if (user.role === 'STUDENT') {
      return [
        { label: 'Student workbench', hint: 'Overview', to: '/student/dashboard', icon: LayoutDashboard },
        { label: 'Browse opportunities', hint: 'Open roles', to: '/opportunities', icon: Briefcase },
        { label: 'ATS resume audit', hint: '> 80% gate', to: '/student/ats-checker', icon: FileSearch },
        { label: 'Job tracker', hint: 'Applications', to: '/student/applications', icon: FileCheck2 },
        { label: 'Profile & 20-MCQ skills', hint: 'Verification', to: '/student/profile', icon: UserCircle2 },
        { label: 'Drive calendar', hint: 'Schedule', to: '/drives', icon: CalendarDays },
        { label: 'Missed opportunities', hint: 'Closed deadlines', to: '/student/missed-opportunities', icon: ClockAlert },
        { label: 'Companies & alumni insights', hint: 'Directory', to: '/companies', icon: Building2 },
      ]
    }
    if (user.role === 'RECRUITER') {
      return [
        { label: 'Recruiter command', hint: 'Overview', to: '/recruiter/dashboard', icon: LayoutDashboard },
        { label: 'Job postings', hint: 'Manage roles', to: '/recruiter/postings', icon: Briefcase },
        { label: 'New job or internship', hint: 'Create', to: '/recruiter/postings/new', icon: PlusCircle },
        { label: 'Drive calendar', hint: 'Schedule', to: '/recruiter/drives', icon: CalendarDays },
        { label: 'Company profile', hint: 'Organization', to: '/recruiter/company', icon: Building2 },
      ]
    }
    return [
      { label: 'Placement intelligence', hint: 'Overview', to: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Registered students', hint: 'Directory', to: '/admin/students', icon: Users },
      { label: 'Recruiter partners', hint: 'Verification', to: '/admin/recruiters', icon: UserCheck },
      { label: 'Company directory', hint: 'Directory', to: '/companies', icon: Building2 },
      { label: 'Drive calendar', hint: 'Schedule', to: '/drives', icon: CalendarDays },
      { label: 'Published openings', hint: 'Roles', to: '/opportunities', icon: Briefcase },
    ]
  }, [user])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter(
      (e) => e.label.toLowerCase().includes(q) || e.hint.toLowerCase().includes(q)
    )
  }, [entries, query])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIdx(0)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0))
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault()
        navigate(filtered[activeIdx].to)
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, filtered, activeIdx, navigate, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]">
      <div
        className="fixed inset-0 bg-obsidian/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Workspace command palette"
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border hairline bg-paper-card shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b hairline px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted" strokeWidth={1.6} />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIdx(0)
            }}
            placeholder="Jump to page or action"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <kbd className="rounded border hairline bg-paper-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-ink-muted">No matching workspace route</p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon
              const active = idx === activeIdx
              return (
                <button
                  key={item.to}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    navigate(item.to)
                    onClose()
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors',
                    active ? 'bg-cobalt-soft text-ink' : 'text-ink-secondary hover:bg-paper-muted'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={cn('h-4 w-4', active ? 'text-cobalt' : 'text-ink-muted')}
                      strokeWidth={1.6}
                    />
                    <span className="text-sm font-medium">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-ink-muted">{item.hint}</span>
                    {active && <ArrowRight className="h-3.5 w-3.5 text-cobalt" strokeWidth={1.6} />}
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
