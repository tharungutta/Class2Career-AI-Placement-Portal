import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarClock,
  CalendarDays,
  Download,
  ExternalLink,
  LayoutList,
  Search,
  Sparkles,
  Table2,
} from 'lucide-react'
import { applicationApi, driveApi } from '@/api/endpoints'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { ApplicationStatusTracker } from '@/components/ui/ApplicationStatusTracker'
import { ApplicationStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { downloadDriveIcs } from '@/lib/calendar'
import { cn, formatDate, formatDateTime } from '@/lib/utils'
import type {
  ApplicationStatus,
  PlacementDriveDto,
  PostingType,
  StudentApplicationDto,
} from '@/types/api'

const STATUS_FILTERS: { label: string; value: ApplicationStatus | 'ALL' }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Applied', value: 'APPLIED' },
  { label: 'Shortlisted', value: 'SHORTLISTED' },
  { label: 'Selected', value: 'SELECTED' },
  { label: 'Rejected', value: 'REJECTED' },
]

export function StudentApplicationsPage() {
  const [applications, setApplications] = useState<StudentApplicationDto[]>([])
  const [drives, setDrives] = useState<PlacementDriveDto[]>([])
  const [viewMode, setViewMode] = useState<'LIST' | 'TABLE'>('LIST')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>('ALL')
  const [typeFilter, setTypeFilter] = useState<PostingType | 'ALL'>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [roadmapTarget, setRoadmapTarget] = useState<{
    postingId: number
    postingTitle: string
    companyName: string
  } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [appsData, drivesData] = await Promise.all([
        applicationApi.mine(),
        driveApi.listUpcoming().catch(() => []),
      ])
      setApplications(appsData)
      setDrives(drivesData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load applications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const drivesByPostingId = useMemo(() => {
    const map = new Map<number, PlacementDriveDto[]>()
    for (const d of drives) {
      const list = map.get(d.postingId) ?? []
      list.push(d)
      map.set(d.postingId, list)
    }
    return map
  }, [drives])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return applications.filter((app) => {
      if (statusFilter !== 'ALL' && app.status !== statusFilter) return false
      if (typeFilter !== 'ALL' && app.postingType !== typeFilter) return false
      if (
        q &&
        !app.companyName.toLowerCase().includes(q) &&
        !app.postingTitle.toLowerCase().includes(q) &&
        !app.location.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [applications, search, statusFilter, typeFilter])

  return (
    <WorkspaceShell
      title="Job tracker"
      subtitle="Round-by-round application progression, scheduled drives, and AI preparation timelines."
      actions={
        applications.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {filtered.length} of {applications.length}
            </span>
            <div
              role="group"
              aria-label="Tracker layout"
              className="inline-flex rounded-lg border hairline bg-paper-card p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode('LIST')}
                aria-pressed={viewMode === 'LIST'}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium',
                  viewMode === 'LIST' ? 'bg-obsidian text-white' : 'text-ink-secondary hover:text-ink'
                )}
              >
                <LayoutList className="h-3.5 w-3.5" />
                Timeline
              </button>
              <button
                type="button"
                onClick={() => setViewMode('TABLE')}
                aria-pressed={viewMode === 'TABLE'}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium',
                  viewMode === 'TABLE' ? 'bg-obsidian text-white' : 'text-ink-secondary hover:text-ink'
                )}
              >
                <Table2 className="h-3.5 w-3.5" />
                Ledger
              </button>
            </div>
          </div>
        ) : undefined
      }
    >
      {loading ? (
        <LoadingState label="Loading your application tracker" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No applications submitted yet"
          description="Verify your >80% ATS resume score and apply to published openings."
          action={
            <Link
              to="/opportunities"
              className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
            >
              Browse opportunities
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="panel-surface rounded-xl p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by company, role, or location"
                  aria-label="Search applications"
                  className="focus-ring h-9 w-full rounded-lg border hairline bg-paper pl-9 pr-3 text-sm text-ink"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'ALL')}
                  className="focus-ring h-9 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink"
                >
                  {STATUS_FILTERS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by job type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as PostingType | 'ALL')}
                  className="focus-ring h-9 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink"
                >
                  <option value="ALL">All types</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="JOB">Full-time</option>
                </select>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching applications"
              description="Clear your search or status filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setStatusFilter('ALL')
                    setTypeFilter('ALL')
                  }}
                  className="focus-ring h-9 rounded-lg border hairline bg-paper-card px-4 text-xs font-medium text-ink hover:bg-paper-muted"
                >
                  Reset filters
                </button>
              }
            />
          ) : viewMode === 'TABLE' ? (
            <div className="panel-surface overflow-hidden rounded-xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b hairline bg-paper-muted text-ink-secondary">
                    <tr>
                      <th className="px-5 py-3 font-medium">Company &amp; role</th>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Applied</th>
                      <th className="px-4 py-3 font-medium">Scheduled drive / Deadline</th>
                      <th className="px-5 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y hairline">
                    {filtered.map((app) => {
                      const matchingDrives = drivesByPostingId.get(app.postingId) ?? []
                      const primaryDrive = matchingDrives[0]
                      return (
                        <tr key={app.id} className="hover:bg-paper/70">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-ink">{app.companyName}</p>
                            <Link
                              to={`/opportunities/${app.postingId}`}
                              className="mt-0.5 inline-flex items-center gap-1 font-medium text-cobalt hover:underline"
                            >
                              {app.postingTitle}
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                            <p className="text-[11px] text-ink-muted">{app.location}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <PostingTypeLabel type={app.postingType} />
                          </td>
                          <td className="px-4 py-3.5">
                            <ApplicationStatusBadge status={app.status} />
                          </td>
                          <td className="px-4 py-3.5 font-mono text-ink-secondary tabular-nums">
                            {formatDate(app.appliedAt)}
                          </td>
                          <td className="px-4 py-3.5">
                            {primaryDrive ? (
                              <div>
                                <Link
                                  to="/drives"
                                  className="inline-flex items-center gap-1 font-medium text-cobalt hover:underline"
                                >
                                  <CalendarDays className="h-3.5 w-3.5" />
                                  {primaryDrive.title}
                                </Link>
                                <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                                  {formatDateTime(primaryDrive.driveDate)}
                                </p>
                              </div>
                            ) : app.applicationDeadline ? (
                              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                Deadline {formatDate(app.applicationDeadline)}
                              </span>
                            ) : (
                              <span className="text-ink-muted">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              {primaryDrive && (
                                <button
                                  type="button"
                                  onClick={() => downloadDriveIcs(primaryDrive)}
                                  className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-2.5 text-[11px] font-medium text-ink hover:bg-paper-muted"
                                >
                                  <Download className="h-3 w-3" />
                                  .ics
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setRoadmapTarget({
                                    postingId: app.postingId,
                                    postingTitle: app.postingTitle,
                                    companyName: app.companyName,
                                  })
                                }
                                className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg bg-cobalt-soft px-2.5 text-[11px] font-medium text-cobalt hover:bg-cobalt hover:text-white"
                              >
                                <Sparkles className="h-3 w-3" />
                                AI Prep
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((app) => {
                const matchingDrives = drivesByPostingId.get(app.postingId) ?? []
                return (
                  <div key={app.id} className="panel-surface rounded-xl p-6">
                    <ApplicationStatusTracker application={app} />

                    {matchingDrives.length > 0 && (
                      <div className="mt-4 space-y-2 rounded-xl border border-cobalt-border bg-cobalt-soft/50 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt">
                            <CalendarDays className="h-3.5 w-3.5" />
                            Scheduled placement drive ({matchingDrives.length})
                          </span>
                          <Link
                            to="/drives"
                            className="focus-ring text-xs font-medium text-cobalt hover:underline"
                          >
                            Drive calendar →
                          </Link>
                        </div>
                        {matchingDrives.map((drv) => (
                          <div
                            key={drv.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border hairline bg-paper-card px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-medium text-ink">{drv.title}</p>
                              <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                                {formatDateTime(drv.driveDate)} · {drv.locationOrMode}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => downloadDriveIcs(drv)}
                              className="focus-ring inline-flex h-7 items-center gap-1 rounded-md border hairline bg-paper px-2.5 text-[11px] font-medium text-ink hover:bg-paper-muted"
                            >
                              <Download className="h-3 w-3" />
                              .ics
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
                      <div>
                        {app.applicationDeadline && (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                              (app.daysRemaining ?? 99) <= 7
                                ? 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                                : 'hairline bg-paper text-ink-secondary'
                            )}
                          >
                            <CalendarClock className="h-3 w-3" />
                            Deadline {formatDate(app.applicationDeadline)}
                            {app.daysRemaining !== null && app.daysRemaining >= 0
                              ? ` · ${app.daysRemaining}d left`
                              : ''}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setRoadmapTarget({
                            postingId: app.postingId,
                            postingTitle: app.postingTitle,
                            companyName: app.companyName,
                          })
                        }
                        className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg bg-cobalt px-3.5 text-xs font-medium text-white hover:bg-cobalt-hover"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        AI Prep Roadmap
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <AiPrepRoadmapModal
            postingId={roadmapTarget?.postingId ?? null}
            postingTitle={roadmapTarget?.postingTitle}
            companyName={roadmapTarget?.companyName}
            onClose={() => setRoadmapTarget(null)}
          />
        </div>
      )}
    </WorkspaceShell>
  )
}
