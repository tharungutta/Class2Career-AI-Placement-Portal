import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CalendarPlus, CheckCircle2, Copy, Download, MapPin } from 'lucide-react'
import { applicationApi, driveApi } from '@/api/endpoints'
import { useAuth } from '@/context/AuthContext'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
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
    setCopiedNotice('Copied drive schedule digest to clipboard.')
  }

  return (
    <WorkspaceShell
      title="Placement drive calendar"
      subtitle="Upcoming campus assessments, interviews, and recruiter drive schedules."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {visibleDrives.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => downloadBulkDrivesIcs(visibleDrives)}
                className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
              >
                <Download className="h-3.5 w-3.5 text-cobalt" />
                Export all .ics
              </button>
              <button
                type="button"
                onClick={copyReminderDigest}
                className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
              >
                <Copy className="h-3.5 w-3.5 text-ink-muted" />
                Copy digest
              </button>
            </>
          )}
          {isStudent && (
            <div
              role="group"
              aria-label="Filter drives"
              className="inline-flex rounded-lg border hairline bg-paper-card p-0.5"
            >
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                aria-pressed={filterMode === 'ALL'}
                className={cn(
                  'focus-ring rounded-md px-3 py-1 text-xs font-medium transition-colors',
                  filterMode === 'ALL'
                    ? 'bg-obsidian text-white'
                    : 'text-ink-secondary hover:text-ink'
                )}
              >
                All ({drives.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('APPLIED')}
                aria-pressed={filterMode === 'APPLIED'}
                className={cn(
                  'focus-ring rounded-md px-3 py-1 text-xs font-medium transition-colors',
                  filterMode === 'APPLIED'
                    ? 'bg-cobalt text-white'
                    : 'text-ink-secondary hover:text-ink'
                )}
              >
                My applied ({appliedDrivesCount})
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
              ? 'Switch to All drives to inspect the full campus schedule.'
              : 'Drives scheduled by recruiters for published roles appear here.'
          }
          action={
            filterMode === 'APPLIED' ? (
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
              >
                Show all drives
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="panel-surface divide-y hairline overflow-hidden rounded-xl">
          {visibleDrives.map((drive) => {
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
              <article key={drive.id} className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-ink">{drive.title}</h2>
                      <PostingTypeLabel type={drive.postingType} />
                      <span
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                          isPast
                            ? 'hairline bg-paper-muted text-ink-muted'
                            : isSameDay
                            ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                            : 'border-cobalt-border bg-cobalt-soft text-cobalt'
                        )}
                      >
                        {scheduleTag}
                      </span>
                      {isStudent && isApplied && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 text-[11px] font-medium text-signal-emerald">
                          <CheckCircle2 className="h-3 w-3" />
                          Applied
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {drive.companyName} ·{' '}
                      <Link
                        to={`/opportunities/${drive.postingId}`}
                        className="font-medium text-cobalt hover:underline"
                      >
                        {drive.postingTitle}
                      </Link>
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-lg border hairline bg-paper px-3 py-1.5 font-mono text-xs font-medium text-ink tabular-nums">
                    <CalendarDays className="h-3.5 w-3.5 text-cobalt" />
                    {formatDateTime(drive.driveDate)}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                    <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                    {drive.locationOrMode}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={buildGoogleCalendarUrl(drive)}
                      target="_blank"
                      rel="noreferrer"
                      className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-soft px-3 text-xs font-medium text-cobalt hover:bg-cobalt hover:text-white"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Google Calendar
                    </a>
                    <button
                      type="button"
                      onClick={() => downloadDriveIcs(drive)}
                      className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
                    >
                      <Download className="h-3.5 w-3.5 text-ink-secondary" />
                      Download .ics
                    </button>
                  </div>
                </div>

                {drive.instructions && (
                  <p className="mt-3 rounded-lg border hairline bg-paper p-3 text-xs leading-relaxed text-ink-secondary">
                    {drive.instructions}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}
    </WorkspaceShell>
  )
}
