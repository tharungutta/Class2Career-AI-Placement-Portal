import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarClock, MapPin, Sparkles } from 'lucide-react'
import { postingApi, skillApi } from '@/api/endpoints'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { InViewFade } from '@/components/ui/InViewFade'
import { OpportunityFilterBar } from '@/components/ui/OpportunityFilterBar'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { EligibilityBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { cn, formatDate } from '@/lib/utils'
import type { PostingSummaryDto, PostingType, SkillDto } from '@/types/api'

export function OpportunitiesPage() {
  const { user } = useAuth()
  const [keyword, setKeyword] = useState('')
  const [postingType, setPostingType] = useState<PostingType | ''>('')
  const [location, setLocation] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])
  const [skills, setSkills] = useState<SkillDto[]>([])
  const [postings, setPostings] = useState<PostingSummaryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aiRoadmapTarget, setAiRoadmapTarget] = useState<{
    id: number
    title: string
    companyName: string
  } | null>(null)

  useEffect(() => {
    skillApi
      .list()
      .then(setSkills)
      .catch(() => {})
  }, [])

  const loadPostings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await postingApi.list({
        keyword,
        type: postingType,
        location,
        skillIds: selectedSkillIds,
      })
      setPostings(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load opportunities')
    } finally {
      setLoading(false)
    }
  }, [keyword, postingType, location, selectedSkillIds])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPostings()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [loadPostings])

  const handleToggleSkill = (skillId: number) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    )
  }

  const handleReset = () => {
    setKeyword('')
    setPostingType('')
    setLocation('')
    setSelectedSkillIds([])
  }

  return (
    <AppShell
      title="Opportunities"
      subtitle="Published internships and full-time roles with skill requirements and academic eligibility criteria."
    >
      <div className="space-y-6">
        <OpportunityFilterBar
          keyword={keyword}
          onKeywordChange={setKeyword}
          postingType={postingType}
          onPostingTypeChange={setPostingType}
          location={location}
          onLocationChange={setLocation}
          selectedSkillIds={selectedSkillIds}
          onToggleSkill={handleToggleSkill}
          skills={skills}
          onReset={handleReset}
          totalResults={postings.length}
        />

        {error && <ErrorBanner message={error} onRetry={loadPostings} />}

        {loading ? (
          <LoadingState label="Fetching published opportunities" />
        ) : postings.length === 0 ? (
          <EmptyState
            title="No matching unapplied openings"
            description={
              user?.role === 'STUDENT' &&
              !keyword &&
              !postingType &&
              !location &&
              selectedSkillIds.length === 0
                ? 'You have already applied to all currently published roles. View your submitted roles in Job Tracker.'
                : 'Adjust your search terms, location filter, or required skill chips to see more opportunities.'
            }
            action={
              user?.role === 'STUDENT' &&
              !keyword &&
              !postingType &&
              !location &&
              selectedSkillIds.length === 0 ? (
                <Link
                  to="/student/applications"
                  className="focus-ring inline-flex items-center rounded-xl bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-hover"
                >
                  Open Job Tracker
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleReset}
                  className="focus-ring rounded-xl border hairline bg-surface-card px-4 py-2 text-sm font-medium text-navy hover:bg-surface-muted"
                >
                  Reset filters
                </button>
              )
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {postings.map((posting, idx) => (
              <InViewFade key={posting.id} delay={Math.min(idx, 5) * 0.04}>
                <SpotlightCard className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-saffron-deep">{posting.companyName}</p>
                        <h2 className="mt-1 text-lg font-medium text-navy">
                          <Link
                            to={`/opportunities/${posting.id}`}
                            className="focus-ring rounded hover:text-teal"
                          >
                            {posting.title}
                          </Link>
                        </h2>
                      </div>
                      <PostingTypeLabel type={posting.postingType} />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-navy-secondary">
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
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                            (posting.daysRemaining ?? 99) <= 7
                              ? 'border-saffron-border bg-saffron-soft text-saffron-deep'
                              : 'border-teal-border bg-teal-soft text-teal'
                          )}
                        >
                          <CalendarClock className="h-3 w-3" strokeWidth={1.6} />
                          {formatDate(posting.applicationDeadline)}
                          {posting.daysRemaining ? ` · ${posting.daysRemaining}d left` : ''}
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
                      {user?.role === 'STUDENT' && (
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
                      )}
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
            ))}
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
