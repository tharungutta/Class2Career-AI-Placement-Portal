import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPin } from 'lucide-react'
import { driveApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { InViewFade } from '@/components/ui/InViewFade'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { formatDateTime } from '@/lib/utils'
import type { PlacementDriveDto } from '@/types/api'

export function DrivesCalendarPage() {
  const [drives, setDrives] = useState<PlacementDriveDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await driveApi.listUpcoming()
      setDrives(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load placement drives')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <AppShell
      title="Placement drive calendar"
      subtitle="Upcoming campus assessments, interviews, and recruiter drive schedules."
    >
      {loading ? (
        <LoadingState label="Loading upcoming placement drives" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : drives.length === 0 ? (
        <EmptyState
          title="No upcoming placement drives"
          description="Drives scheduled by recruiters for published roles will appear here."
        />
      ) : (
        <div className="space-y-4">
          {drives.map((drive, idx) => (
            <InViewFade key={drive.id} delay={Math.min(idx, 5) * 0.04}>
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-medium text-navy">{drive.title}</h2>
                      <PostingTypeLabel type={drive.postingType} />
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

                <div className="mt-3 flex items-center gap-2 text-xs text-navy-secondary">
                  <MapPin className="h-3.5 w-3.5 text-navy-muted" strokeWidth={1.5} />
                  <span>{drive.locationOrMode}</span>
                </div>

                {drive.instructions && (
                  <p className="mt-3 rounded-xl border hairline bg-surface-canvas p-3 text-xs leading-relaxed text-navy-secondary">
                    {drive.instructions}
                  </p>
                )}
              </SpotlightCard>
            </InViewFade>
          ))}
        </div>
      )}
    </AppShell>
  )
}
