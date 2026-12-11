import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BellRing, CalendarDays, CheckCheck, ClockAlert, FileCheck2 } from 'lucide-react'
import { driveApi, notificationApi, postingApi } from '@/api/endpoints'
import { useAuth } from '@/context/AuthContext'
import { cn, formatDateTime } from '@/lib/utils'
import type { NotificationDto } from '@/types/api'

interface UrgentReminder {
  key: string
  title: string
  subtitle: string
  linkUrl: string
}

export function NotificationBell({ inverted = false }: { inverted?: boolean }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [items, setItems] = useState<NotificationDto[]>([])
  const [reminders, setReminders] = useState<UrgentReminder[]>([])
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  )
  const [busy, setBusy] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const loadNotifications = useCallback(async () => {
    try {
      const data = await notificationApi.list()
      setUnreadCount(data.unreadCount)
      setItems(data.items)

      if (user?.role === 'STUDENT') {
        const [drives, postings] = await Promise.all([
          driveApi.listUpcoming().catch(() => []),
          postingApi.list({}).catch(() => []),
        ])
        const nowMs = Date.now()
        const nextReminders: UrgentReminder[] = []

        drives.forEach((d) => {
          const diffMs = new Date(d.driveDate).getTime() - nowMs
          if (diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000) {
            const hrs = Math.max(1, Math.round(diffMs / 3_600_000))
            nextReminders.push({
              key: `drive-${d.id}`,
              title: `${d.title} (${d.companyName})`,
              subtitle: `Assessment drive in ~${hrs}h · ${d.locationOrMode}`,
              linkUrl: '/drives',
            })
          }
        })

        postings.forEach((p) => {
          if (p.daysRemaining !== null && p.daysRemaining >= 0 && p.daysRemaining <= 1) {
            nextReminders.push({
              key: `posting-${p.id}`,
              title: `${p.title} (${p.companyName})`,
              subtitle: 'Application deadline closes within 24 hours',
              linkUrl: `/opportunities/${p.id}`,
            })
          }
        })

        setReminders(nextReminders)

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted' &&
          nextReminders.length > 0
        ) {
          try {
            const seenRaw = localStorage.getItem('pp_notified_24h') || '{}'
            const seen = JSON.parse(seenRaw) as Record<string, number>
            let changed = false
            nextReminders.forEach((r) => {
              if (!seen[r.key] || nowMs - seen[r.key] > 12 * 3_600_000) {
                new Notification(`Class to Career · ${r.title}`, { body: r.subtitle })
                seen[r.key] = nowMs
                changed = true
              }
            })
            if (changed) {
              localStorage.setItem('pp_notified_24h', JSON.stringify(seen))
            }
          } catch {
            // Ignore browser notification storage failures
          }
        }
      }
    } catch {
      // Ignore silent polling errors
    }
  }, [user?.role])

  useEffect(() => {
    loadNotifications()
    const timer = window.setInterval(loadNotifications, 20000)
    const onRefresh = () => loadNotifications()
    window.addEventListener('pp-notifications-updated', onRefresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pp-notifications-updated', onRefresh)
    }
  }, [loadNotifications])

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const handleOpenItem = async (item: NotificationDto) => {
    if (!item.read) {
      try {
        const next = await notificationApi.markRead(item.id)
        setUnreadCount(next.unreadCount)
        setItems(next.items)
      } catch {
        // Navigate even if read toggle fails
      }
    }
    setOpen(false)
    if (item.linkUrl) {
      navigate(item.linkUrl)
    }
  }

  const handleMarkAllRead = async () => {
    if (busy || unreadCount === 0) return
    setBusy(true)
    try {
      const next = await notificationApi.markAllRead()
      setUnreadCount(next.unreadCount)
      setItems(next.items)
    } finally {
      setBusy(false)
    }
  }

  const totalBadge = unreadCount + reminders.length

  const enableDesktopAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    const result = await Notification.requestPermission()
    setNotifPermission(result)
    if (result === 'granted') {
      loadNotifications()
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const nextOpen = !open
          setOpen(nextOpen)
          if (nextOpen) loadNotifications()
        }}
        aria-label={`Notifications${totalBadge > 0 ? ` (${totalBadge} updates)` : ''}`}
        aria-expanded={open}
        className={cn(
          'focus-ring relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
          inverted
            ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            : 'hairline bg-paper-card text-ink-secondary hover:bg-paper-muted hover:text-ink'
        )}
      >
        <Bell className="h-4 w-4" strokeWidth={1.6} />
        {totalBadge > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cobalt px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
            {totalBadge > 9 ? '9+' : totalBadge}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border hairline bg-paper-card text-ink shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b hairline bg-paper-muted px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-ink">Notifications &amp; reminders</p>
              <p className="text-[11px] text-ink-muted">
                {totalBadge > 0
                  ? `${unreadCount} unread · ${reminders.length} due <24h`
                  : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {user?.role === 'STUDENT' && notifPermission === 'default' && (
                <button
                  type="button"
                  onClick={enableDesktopAlerts}
                  className="focus-ring inline-flex items-center gap-1 rounded-md border border-signal-ochre-border bg-signal-ochre-soft px-2 py-1 text-[11px] font-medium text-signal-ochre hover:opacity-90"
                >
                  <BellRing className="h-3 w-3" strokeWidth={1.6} />
                  Enable alerts
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMarkAllRead}
                  className="focus-ring inline-flex items-center gap-1 rounded-md border hairline bg-paper-card px-2 py-1 text-[11px] font-medium text-cobalt hover:bg-cobalt-soft disabled:opacity-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Mark read
                </button>
              )}
            </div>
          </div>

          {reminders.length > 0 && (
            <div className="border-b hairline bg-signal-ochre-soft/60 px-4 py-2.5">
              <p className="mb-1.5 text-[11px] font-semibold text-signal-ochre">
                Urgent — within 24 hours
              </p>
              <div className="space-y-1.5">
                {reminders.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      navigate(r.linkUrl)
                    }}
                    className="focus-ring flex w-full items-start gap-2 rounded-lg border border-signal-ochre-border bg-paper-card px-2.5 py-2 text-left transition-colors hover:bg-paper-muted"
                  >
                    <ClockAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-ochre" strokeWidth={1.6} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-ink">{r.title}</p>
                      <p className="text-[11px] text-ink-secondary">{r.subtitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="max-h-80 divide-y hairline overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-ink-muted">
                No notifications yet. Recruiter updates and scheduled drives appear here.
              </div>
            ) : (
              items.map((item) => {
                const isDrive = item.type === 'DRIVE_SCHEDULED'
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className={cn(
                      'focus-ring flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-paper-muted',
                      !item.read && 'bg-cobalt-soft/45'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                        isDrive
                          ? 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                          : 'border-cobalt-border bg-cobalt-soft text-cobalt'
                      )}
                    >
                      {isDrive ? (
                        <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.6} />
                      ) : (
                        <FileCheck2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn('text-xs text-ink', !item.read ? 'font-semibold' : 'font-medium')}>
                          {item.title}
                        </p>
                        {!item.read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cobalt" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                        {item.message}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-ink-muted tabular-nums">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
