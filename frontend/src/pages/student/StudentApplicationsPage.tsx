import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { applicationApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { InViewFade } from '@/components/ui/InViewFade'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ApplicationStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { formatDateTime } from '@/lib/utils'
import type { StudentApplicationDto } from '@/types/api'

export function StudentApplicationsPage() {
  const [applications, setApplications] = useState<StudentApplicationDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await applicationApi.mine()
      setApplications(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load applications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <AppShell
      title="Applications"
      subtitle="Current application statuses and timestamped audit timelines recorded by recruiters."
    >
      {loading ? (
        <LoadingState label="Loading your applications" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No applications submitted yet"
          description="Browse published roles, review your skill match, and submit your first application."
          action={
            <Link
              to="/opportunities"
              className="focus-ring inline-flex h-9 items-center rounded-xl bg-teal px-4 text-sm font-medium text-white hover:bg-teal-hover"
            >
              Browse opportunities
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app, idx) => (
            <InViewFade key={app.id} delay={Math.min(idx, 5) * 0.04}>
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b hairline pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/opportunities/${app.postingId}`}
                        className="focus-ring rounded text-lg font-medium text-navy hover:text-teal"
                      >
                        {app.postingTitle}
                      </Link>
                      <PostingTypeLabel type={app.postingType} />
                    </div>
                    <p className="mt-1 text-xs text-navy-secondary">
                      {app.companyName} · {app.location}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <ApplicationStatusBadge status={app.status} />
                    <span className="font-mono text-xs text-navy-muted tabular-nums">
                      Updated {formatDateTime(app.updatedAt)}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <h2 className="text-xs font-medium text-navy-secondary">Status timeline</h2>
                  <ol className="mt-3 space-y-2.5">
                    {app.history.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border hairline bg-surface-canvas px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-saffron-deep" strokeWidth={1.5} />
                          <span className="font-medium text-navy">
                            {entry.fromStatus
                              ? `${entry.fromStatus} -> ${entry.toStatus}`
                              : entry.toStatus}
                          </span>
                          <span className="text-navy-secondary">
                            by {entry.changedByName}
                          </span>
                          {entry.note && (
                            <span className="text-navy-muted">· {entry.note}</span>
                          )}
                        </div>
                        <span className="font-mono text-navy-muted tabular-nums">
                          {formatDateTime(entry.changedAt)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </SpotlightCard>
            </InViewFade>
          ))}
        </div>
      )}
    </AppShell>
  )
}
