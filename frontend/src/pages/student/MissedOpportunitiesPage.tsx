import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarX2, ClockAlert, MapPin, Sparkles } from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { InViewFade } from '@/components/ui/InViewFade'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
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
    <AppShell
      title="Missed opportunities"
      subtitle="Published roles whose application deadline passed before you applied. Review required skills and prepare early for upcoming drives."
      actions={
        <Link
          to="/opportunities"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border hairline bg-surface-card px-4 text-xs font-medium text-navy transition-colors hover:border-teal/40 hover:bg-teal-soft/50 hover:text-teal"
        >
          Browse open opportunities
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50/75 px-5 py-4 text-xs text-amber-900">
          <div className="flex items-start gap-3">
            <ClockAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.75} />
            <div>
              <p className="font-medium text-navy">
                Deadlines completed ({postings.length} closed role{postings.length === 1 ? '' : 's'})
              </p>
              <p className="mt-0.5 text-navy-secondary">
                Applications are closed for these roles. Use AI Prep or inspect skill gaps so you are ready when similar cohorts open next.
              </p>
            </div>
          </div>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadMissed} />}

        {loading ? (
          <LoadingState label="Loading closed-deadline roles" />
        ) : postings.length === 0 ? (
          <EmptyState
            title="No missed opportunities"
            description="Every published opportunity with a past deadline is either applied to or none have closed yet."
            action={
              <Link
                to="/opportunities"
                className="focus-ring inline-flex h-9 items-center rounded-xl bg-teal px-4 text-xs font-medium text-white hover:bg-teal-hover"
              >
                Explore open roles
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {postings.map((posting, idx) => {
              const daysAgo = Math.abs(posting.daysRemaining ?? 1)
              return (
                <InViewFade key={posting.id} delay={Math.min(idx * 0.04, 0.2)}>
                  <SpotlightCard className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-medium text-navy">{posting.title}</h2>
                            <PostingTypeLabel type={posting.postingType} />
                          </div>
                          <p className="mt-0.5 text-sm text-navy-secondary">{posting.companyName}</p>
                        </div>

                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-rose-700 tabular-nums">
                          <CalendarX2 className="h-3 w-3" strokeWidth={1.6} />
                          Closed · {daysAgo}d ago
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-navy-secondary">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-navy-muted" strokeWidth={1.5} />
                          {posting.location}
                        </span>
                        {posting.compensation && (
                          <span className="font-mono text-navy-muted tabular-nums">
                            {posting.compensation}
                          </span>
                        )}
                        {posting.applicationDeadline && (
                          <span className="font-mono text-[11px] text-navy-muted tabular-nums">
                            Deadline {formatDate(posting.applicationDeadline)}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {posting.requiredSkills.length === 0 ? (
                          <span className="text-xs text-navy-muted">No required skills specified.</span>
                        ) : (
                          posting.requiredSkills.map((skill) => (
                            <span
                              key={skill.id}
                              className="rounded-lg border hairline bg-surface-canvas px-2 py-0.5 text-xs text-navy-secondary"
                            >
                              {skill.name}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {posting.skillMatch && (
                          <span className="rounded-lg border border-teal-border bg-teal-soft px-2 py-0.5 font-mono font-medium text-teal tabular-nums">
                            {posting.skillMatch.matchPercentage === null
                              ? 'No skills specified'
                              : `${posting.skillMatch.matchPercentage}% match`}
                          </span>
                        )}
                        {posting.eligibility && posting.eligibility.hasCriteria && (
                          <EligibilityBadge eligible={posting.eligibility.eligible} />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setAiRoadmapTarget({
                              id: posting.id,
                              title: posting.title,
                              companyName: posting.companyName,
                            })
                          }
                          className="focus-ring inline-flex items-center gap-1 rounded-full border border-saffron-border bg-saffron-soft px-3 py-1 text-xs font-medium text-saffron-deep hover:bg-saffron/20"
                        >
                          <Sparkles className="h-3 w-3" strokeWidth={1.7} />
                          AI Prep
                        </button>
                        <Link
                          to={`/opportunities/${posting.id}`}
                          className="focus-ring inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-teal hover:bg-teal-soft/60"
                        >
                          Inspect skill gap
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Link>
                      </div>
                    </div>
                  </SpotlightCard>
                </InViewFade>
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
    </AppShell>
  )
}
