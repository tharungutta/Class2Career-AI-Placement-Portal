import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarX2, ClockAlert, MapPin, Sparkles } from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { EligibilityBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { formatDate } from '@/lib/utils'
import type { PostingSummaryDto } from '@/types/api'

export function MissedOpportunitiesPage() {
  const [postings, setPostings] = useState<PostingSummaryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aiRoadmapTarget, setAiRoadmapTarget] = useState<{
    id: number
    title: string
    companyName: string
  } | null>(null)

  const loadMissed = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await studentApi.missedOpportunities()
      setPostings(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load missed opportunities')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMissed()
  }, [loadMissed])

  return (
    <WorkspaceShell
      title="Missed opportunities"
      subtitle="Closed-deadline postings archived separately so you can inspect required skills and prepare early."
      actions={
        <Link
          to="/opportunities"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3.5 text-xs font-medium text-ink hover:bg-paper-muted"
        >
          Open opportunities
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-signal-ochre-border bg-signal-ochre-soft px-4 py-3.5 text-xs">
          <ClockAlert className="mt-0.5 h-4 w-4 shrink-0 text-signal-ochre" strokeWidth={1.7} />
          <div>
            <p className="font-semibold text-ink">
              Archived deadlines ({postings.length} closed role{postings.length === 1 ? '' : 's'})
            </p>
            <p className="mt-0.5 text-ink-secondary">
              Use AI Prep or inspect skill gaps on these roles so you are verified ahead of similar upcoming drives.
            </p>
          </div>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadMissed} />}

        {loading ? (
          <LoadingState label="Loading closed-deadline roles" />
        ) : postings.length === 0 ? (
          <EmptyState
            title="No missed opportunities"
            description="No published opportunities have closed without your application."
            action={
              <Link
                to="/opportunities"
                className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
              >
                Explore open roles
              </Link>
            }
          />
        ) : (
          <div className="panel-surface divide-y hairline overflow-hidden rounded-xl">
            {postings.map((posting) => {
              const daysAgo = Math.abs(posting.daysRemaining ?? 1)
              return (
                <div
                  key={posting.id}
                  className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-ink-secondary">
                        {posting.companyName}
                      </span>
                      <PostingTypeLabel type={posting.postingType} />
                      <span className="inline-flex items-center gap-1 rounded-md border border-signal-crimson-border bg-signal-crimson-soft px-2 py-0.5 font-mono text-[11px] font-medium text-signal-crimson tabular-nums">
                        <CalendarX2 className="h-3 w-3" />
                        Closed {daysAgo}d ago
                      </span>
                    </div>

                    <h2 className="text-base font-semibold text-ink">{posting.title}</h2>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                        {posting.location}
                      </span>
                      {posting.compensation && (
                        <span className="font-mono text-ink tabular-nums">{posting.compensation}</span>
                      )}
                      {posting.applicationDeadline && (
                        <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                          Deadline {formatDate(posting.applicationDeadline)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {posting.requiredSkills.map((skill) => (
                        <span
                          key={skill.id}
                          className="rounded-md border hairline bg-paper px-2 py-0.5 text-xs text-ink-secondary"
                        >
                          {skill.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    {posting.skillMatch && (
                      <span className="rounded-md border border-cobalt-border bg-cobalt-soft px-2.5 py-1 font-mono text-xs font-medium text-cobalt tabular-nums">
                        {posting.skillMatch.matchPercentage === null
                          ? 'Open skills'
                          : `${posting.skillMatch.matchPercentage}% match`}
                      </span>
                    )}
                    {posting.eligibility && posting.eligibility.hasCriteria && (
                      <EligibilityBadge eligible={posting.eligibility.eligible} />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setAiRoadmapTarget({
                          id: posting.id,
                          title: posting.title,
                          companyName: posting.companyName,
                        })
                      }
                      className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-cobalt" />
                      AI Prep
                    </button>
                    <Link
                      to={`/opportunities/${posting.id}`}
                      className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg bg-obsidian px-3 text-xs font-medium text-white hover:bg-obsidian-muted"
                    >
                      Skill gap
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <AiPrepRoadmapModal
          postingId={aiRoadmapTarget?.id ?? null}
          postingTitle={aiRoadmapTarget?.title}
          companyName={aiRoadmapTarget?.companyName}
          onClose={() => setAiRoadmapTarget(null)}
        />
      </div>
    </WorkspaceShell>
  )
}
