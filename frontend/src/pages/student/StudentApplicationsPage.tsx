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
import { AppShell } from '@/components/layout/AppShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { ApplicationStatusTracker } from '@/components/ui/ApplicationStatusTracker'
import { InViewFade } from '@/components/ui/InViewFade'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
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
  { label: 'All statuses', value: 'ALL' },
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
    <AppShell
      title="Job Tracker"
      subtitle="Live vertical application status progression, scheduled drive rounds, and AI interview roadmaps."
      actions={
        applications.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-9 items-center rounded-full border border-teal-border bg-teal-soft px-3.5 font-mono text-xs font-medium text-teal tabular-nums">
              {filtered.length} of {applications.length} applications
            </span>
            <div
              role="group"
              aria-label="Job tracker layout"
              className="inline-flex rounded-full border hairline bg-surface-card p-1 shadow-sm"
            >
              <button
                type="button"
                onClick={() => setViewMode('LIST')}
                aria-pressed={viewMode === 'LIST'}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  viewMode === 'LIST'
                    ? 'bg-navy text-white'
                    : 'text-navy-secondary hover:text-navy'
                )}
              >
                <LayoutList className="h-3.5 w-3.5" strokeWidth={1.7} />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('TABLE')}
                aria-pressed={viewMode === 'TABLE'}
                className={cn(
                  'focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                  viewMode === 'TABLE'
                    ? 'bg-navy text-white'
                    : 'text-navy-secondary hover:text-navy'
                )}
              >
                <Table2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                Table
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
          description="Browse published roles, verify your >80% ATS resume score, and submit your first application."
          action={
            <Link
              to="/opportunities"
              className="focus-ring inline-flex h-10 items-center rounded-full bg-teal px-5 text-sm font-medium text-white hover:bg-teal-hover"
            >
              Browse opportunities
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Clean Tracker Filter Bar */}
          <SpotlightCard className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted"
                  strokeWidth={1.6}
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by company name, role title, or location..."
                  aria-label="Search applications"
                  className="focus-ring h-10 w-full rounded-full border hairline bg-surface-canvas pl-10 pr-4 text-sm text-navy"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'ALL')}
                  className="focus-ring h-10 rounded-full border hairline bg-surface-canvas px-4 text-xs font-medium text-navy"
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
                  className="focus-ring h-10 rounded-full border hairline bg-surface-canvas px-4 text-xs font-medium text-navy"
                >
                  <option value="ALL">All types</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="JOB">Full-time</option>
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {STATUS_FILTERS.map((pill) => {
                const active = statusFilter === pill.value
                return (
                  <button
                    key={pill.value}
                    type="button"
                    onClick={() => setStatusFilter(pill.value)}
                    className={cn(
                      'focus-ring rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      active
                        ? 'border-navy bg-navy text-white'
                        : 'hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted'
                    )}
                  >
                    {pill.label}
                  </button>
                )
              })}
            </div>
          </SpotlightCard>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching applications"
              description="Try clearing your search or status filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setStatusFilter('ALL')
                    setTypeFilter('ALL')
                  }}
                  className="focus-ring inline-flex h-9 items-center rounded-full border hairline bg-surface-card px-4 text-xs font-medium text-navy hover:bg-surface-muted"
                >
                  Reset filters
                </button>
              }
            />
          ) : viewMode === 'TABLE' ? (
            <InViewFade>
              <SpotlightCard className="overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-xs">
                    <thead className="border-b hairline bg-surface-muted/70 text-[11px] font-semibold uppercase tracking-wider text-navy-muted">
                      <tr>
                        <th className="px-5 py-3.5">Company &amp; role</th>
                        <th className="px-4 py-3.5">Type</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Applied</th>
                        <th className="px-4 py-3.5">Scheduled drive / Deadline</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y hairline">
                      {filtered.map((app) => {
                        const matchingDrives = drivesByPostingId.get(app.postingId) ?? []
                        const primaryDrive = matchingDrives[0]
                        return (
                          <tr key={app.id} className="transition-colors hover:bg-surface-canvas/70">
                            <td className="px-5 py-4">
                              <p className="font-semibold text-navy">{app.companyName}</p>
                              <Link
                                to={`/opportunities/${app.postingId}`}
                                className="mt-0.5 inline-flex items-center gap-1 font-medium text-teal hover:underline"
                              >
                                {app.postingTitle}
                                <ExternalLink className="h-3 w-3" strokeWidth={1.6} />
                              </Link>
                              <p className="text-[11px] text-navy-muted">{app.location}</p>
                            </td>
                            <td className="px-4 py-4">
                              <PostingTypeLabel type={app.postingType} />
                            </td>
                            <td className="px-4 py-4">
                              <ApplicationStatusBadge status={app.status} />
                            </td>
                            <td className="px-4 py-4 font-mono text-navy-secondary tabular-nums">
                              {formatDate(app.appliedAt)}
                            </td>
                            <td className="px-4 py-4">
                              {primaryDrive ? (
                                <div className="space-y-1">
                                  <Link
                                    to="/drives"
                                    className="inline-flex items-center gap-1 font-medium text-saffron-deep hover:underline"
                                  >
                                    <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.6} />
                                    {primaryDrive.title}
                                  </Link>
                                  <p className="font-mono text-[11px] text-navy-muted tabular-nums">
                                    {formatDateTime(primaryDrive.driveDate)}
                                  </p>
                                </div>
                              ) : app.applicationDeadline ? (
                                <span className="font-mono text-[11px] text-navy-muted tabular-nums">
                                  Deadline {formatDate(app.applicationDeadline)}
                                </span>
                              ) : (
                                <span className="text-navy-muted">—</span>
                              )}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex items-center gap-2">
                                {primaryDrive && (
                                  <button
                                    type="button"
                                    onClick={() => downloadDriveIcs(primaryDrive)}
                                    title="Download .ics invite"
                                    className="focus-ring inline-flex h-8 items-center gap-1 rounded-full border hairline bg-surface-canvas px-2.5 text-[11px] font-medium text-navy hover:bg-surface-muted"
                                  >
                                    <Download className="h-3 w-3" strokeWidth={1.6} />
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
                                  className="focus-ring inline-flex h-8 items-center gap-1 rounded-full border border-saffron-border bg-saffron-soft px-3 text-[11px] font-medium text-saffron-deep hover:bg-saffron/20"
                                >
                                  <Sparkles className="h-3 w-3" strokeWidth={1.7} />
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
              </SpotlightCard>
            </InViewFade>
          ) : (
            <div className="space-y-4">
              {filtered.map((app, idx) => {
                const matchingDrives = drivesByPostingId.get(app.postingId) ?? []
                return (
                  <InViewFade key={app.id} delay={Math.min(idx, 5) * 0.04}>
                    <SpotlightCard className="p-6">
                      <ApplicationStatusTracker application={app} />

                      {matchingDrives.length > 0 && (
                        <div className="mt-4 space-y-2 rounded-2xl border border-saffron-border bg-saffron-soft/60 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-saffron-deep">
                              <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.7} />
                              Scheduled placement drive ({matchingDrives.length})
                            </span>
                            <Link
                              to="/drives"
                              className="focus-ring text-xs font-medium text-teal hover:underline"
                            >
                              Open drive calendar →
                            </Link>
                          </div>
                          {matchingDrives.map((drv) => (
                            <div
                              key={drv.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border hairline bg-surface-card px-3 py-2 text-xs"
                            >
                              <div>
                                <p className="font-medium text-navy">{drv.title}</p>
                                <p className="font-mono text-[11px] text-navy-muted tabular-nums">
                                  {formatDateTime(drv.driveDate)} · {drv.locationOrMode}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => downloadDriveIcs(drv)}
                                className="focus-ring inline-flex h-7 items-center gap-1 rounded-full border hairline bg-surface-canvas px-2.5 text-[11px] font-medium text-navy hover:bg-surface-muted"
                              >
                                <Download className="h-3 w-3" strokeWidth={1.6} />
                                .ics
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {app.applicationDeadline && (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                                (app.daysRemaining ?? 99) <= 7
                                  ? 'border-saffron-border bg-saffron-soft text-saffron-deep'
                                  : 'border-teal-border bg-teal-soft text-teal'
                              )}
                            >
                              <CalendarClock className="h-3 w-3" strokeWidth={1.6} />
                              Deadline {formatDate(app.applicationDeadline)}
                              {app.daysRemaining ? ` · ${app.daysRemaining}d left` : ''}
                            </span>
                          )}
                        </div>

                        <ShimmerButton
                          type="button"
                          onClick={() =>
                            setRoadmapTarget({
                              postingId: app.postingId,
                              postingTitle: app.postingTitle,
                              companyName: app.companyName,
                            })
                          }
                          className="h-9 rounded-full px-4 text-xs"
                        >
                          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
                          AI Prep Roadmap
                        </ShimmerButton>
                      </div>
                    </SpotlightCard>
                  </InViewFade>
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
    </AppShell>
  )
}
