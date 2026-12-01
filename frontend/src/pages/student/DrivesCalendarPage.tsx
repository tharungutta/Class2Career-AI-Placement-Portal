import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CalendarPlus, CheckCircle2, Copy, Download, MapPin } from 'lucide-react'
import { applicationApi, driveApi } from '@/api/endpoints'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { InViewFade } from '@/components/ui/InViewFade'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { buildGoogleCalendarUrl, downloadBulkDrivesIcs, downloadDriveIcs } from '@/lib/calendar'
import { cn, formatDateTime } from '@/lib/utils'
import type { PlacementDriveDto } from '@/types/api'

export function DrivesCalendarPage() {
  const { user } = useAuth()
  const isStudent = user?.role === 'STUDENT'
  const [drives, setDrives] = useState<PlacementDriveDto[]>([])
  const [appliedPostingIds, setAppliedPostingIds] = useState<Set<number>>(new Set())
  const [filterMode, setFilterMode] = useState<'ALL' | 'APPLIED'>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [driveList, myApps] = await Promise.all([
        driveApi.listUpcoming(),
        isStudent ? applicationApi.mine().catch(() => []) : Promise.resolve([]),
      ])
      setDrives(driveList)
      setAppliedPostingIds(new Set(myApps.map((a) => a.postingId)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load placement drives')
    } finally {
      setLoading(false)
    }
  }, [isStudent])

  useEffect(() => {
    load()
  }, [load])

  const appliedDrivesCount = useMemo(
    () => drives.filter((d) => appliedPostingIds.has(d.postingId)).length,
    [drives, appliedPostingIds]
  )

  const visibleDrives = useMemo(() => {
    if (!isStudent || filterMode === 'ALL') return drives
    return drives.filter((d) => appliedPostingIds.has(d.postingId))
  }, [drives, isStudent, filterMode, appliedPostingIds])

  const copyReminderDigest = async () => {
    const lines = visibleDrives.slice(0, 8).map(
      (d) => `• ${d.companyName} — ${d.title} (${formatDateTime(d.driveDate)} @ ${d.locationOrMode})`
    )
    const message = `Class to Career Upcoming Drives:\n${lines.join('\n')}`
    await navigator.clipboard?.writeText(message).catch(() => {})
    setCopiedNotice('Copied WhatsApp/Email drive schedule digest to clipboard.')
  }

  return (
    <AppShell
      title="Placement drive calendar"
      subtitle="Upcoming campus assessments, interviews, and recruiter drive schedules."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {visibleDrives.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => downloadBulkDrivesIcs(visibleDrives)}
                className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3.5 text-xs font-medium text-teal hover:bg-teal hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Export all .ics
              </button>
              <button
                type="button"
                onClick={copyReminderDigest}
                className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border hairline bg-surface-card px-3.5 text-xs font-medium text-navy hover:bg-surface-muted"
              >
                <Copy className="h-3.5 w-3.5 text-saffron-deep" />
                Copy reminder digest
              </button>
            </>
          )}
          {isStudent && (
            <div
              role="group"
              aria-label="Filter drives"
              className="inline-flex rounded-full border hairline bg-surface-card p-1 shadow-sm"
            >
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                aria-pressed={filterMode === 'ALL'}
                className={cn(
                  'focus-ring rounded-full px-3.5 py-1 text-xs font-medium transition-colors',
                  filterMode === 'ALL'
                    ? 'bg-navy text-white'
                    : 'text-navy-secondary hover:text-navy'
                )}
              >
                All drives ({drives.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('APPLIED')}
                aria-pressed={filterMode === 'APPLIED'}
                className={cn(
                  'focus-ring rounded-full px-3.5 py-1 text-xs font-medium transition-colors',
                  filterMode === 'APPLIED'
                    ? 'bg-teal text-white'
                    : 'text-navy-secondary hover:text-navy'
                )}
              >
                My applied roles only ({appliedDrivesCount})
              </button>
            </div>
          )}
        </div>
      }
    >
      {copiedNotice && (
        <div className="mb-4">
          <SuccessBanner message={copiedNotice} />
        </div>
      )}
      {loading ? (
        <LoadingState label="Loading upcoming placement drives" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : visibleDrives.length === 0 ? (
        <EmptyState
          title={
            filterMode === 'APPLIED'
              ? 'No drives scheduled yet for your applied roles'
              : 'No placement drives scheduled'
          }
          description={
            filterMode === 'APPLIED'
              ? 'Recruiters have not posted round timings for your applied roles yet. Switch to All drives to view the full campus calendar.'
              : 'Drives scheduled by recruiters for published roles will appear here.'
          }
          action={
            filterMode === 'APPLIED' ? (
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className="focus-ring inline-flex h-9 items-center rounded-full bg-teal px-4 text-xs font-medium text-white hover:bg-teal-hover"
              >
                Show all drives
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleDrives.map((drive, idx) => {
            const driveTime = new Date(drive.driveDate)
            const now = new Date()
            const isSameDay =
              driveTime.getFullYear() === now.getFullYear() &&
              driveTime.getMonth() === now.getMonth() &&
              driveTime.getDate() === now.getDate()
            const isPast = driveTime.getTime() < now.getTime()
            const scheduleTag = isPast
              ? isSameDay
                ? 'Earlier today'
                : 'Completed'
              : isSameDay
              ? 'Today'
              : 'Upcoming'
            const isApplied = appliedPostingIds.has(drive.postingId)

            return (
              <InViewFade key={drive.id} delay={Math.min(idx, 5) * 0.04}>
                <SpotlightCard className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-medium text-navy">{drive.title}</h2>
                        <PostingTypeLabel type={drive.postingType} />
                        <span
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                            isPast
                              ? 'border-slate-200 bg-slate-100 text-slate-600'
                              : isSameDay
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-teal-border bg-teal-soft text-teal'
                          )}
                        >
                          {scheduleTag}
                        </span>
                        {isStudent && isApplied && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" strokeWidth={1.8} />
                            Applied
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-navy-secondary">
                        {drive.companyName} ·{' '}
                        <Link
                          to={`/opportunities/${drive.postingId}`}
                          className="font-medium text-teal hover:underline"
                        >
                          {drive.postingTitle}
                        </Link>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-saffron-border bg-saffron-soft px-3 py-1.5 font-mono text-xs font-medium text-saffron-deep tabular-nums">
                      <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {formatDateTime(drive.driveDate)}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-navy-secondary">
                      <MapPin className="h-3.5 w-3.5 text-navy-muted" strokeWidth={1.5} />
                      <span>{drive.locationOrMode}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={buildGoogleCalendarUrl(drive)}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3 text-xs font-medium text-teal transition-colors hover:bg-teal hover:text-white"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.7} />
                        Add to Google Calendar
                      </a>
                      <button
                        type="button"
                        onClick={() => downloadDriveIcs(drive)}
                        className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border hairline bg-surface-canvas px-3 text-xs font-medium text-navy transition-colors hover:bg-surface-muted"
                      >
                        <Download className="h-3.5 w-3.5 text-navy-secondary" strokeWidth={1.7} />
                        Download .ics
                      </button>
                    </div>
                  </div>

                  {drive.instructions && (
                    <p className="mt-3 rounded-xl border hairline bg-surface-canvas p-3 text-xs leading-relaxed text-navy-secondary">
                      {drive.instructions}
                    </p>
                  )}
                </SpotlightCard>
              </InViewFade>
            )
          })}
        </div>
      )}
    </AppShell>
  )
}
