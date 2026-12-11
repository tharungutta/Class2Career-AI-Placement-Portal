import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarClock, MapPin, Sparkles } from 'lucide-react'
import { postingApi, skillApi } from '@/api/endpoints'
import { useAuth } from '@/context/AuthContext'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { OpportunityFilterBar } from '@/components/ui/OpportunityFilterBar'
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
    <WorkspaceShell
      title="Opportunities"
      subtitle="Published internships and full-time roles evaluated against your verified skills and academic criteria."
    >
      <div className="space-y-5">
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
                ? 'You have already applied to all currently published roles. Track your progress in Job Tracker.'
                : 'Adjust your search terms, location filter, or skill selections to view more roles.'
            }
            action={
              user?.role === 'STUDENT' &&
              !keyword &&
              !postingType &&
              !location &&
              selectedSkillIds.length === 0 ? (
                <Link
                  to="/student/applications"
                  className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
                >
                  Open Job Tracker
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleReset}
                  className="focus-ring h-9 rounded-lg border hairline bg-paper-card px-4 text-xs font-medium text-ink hover:bg-paper-muted"
                >
                  Reset filters
                </button>
              )
            }
          />
        ) : (
          <div className="panel-surface divide-y hairline overflow-hidden rounded-xl">
            {postings.map((posting) => (
              <article
                key={posting.id}
                className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-paper/70 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-cobalt">
                      {posting.companyName}
                    </span>
                    <span className="text-ink-muted">·</span>
                    <PostingTypeLabel type={posting.postingType} />
                    {posting.eligibility && posting.eligibility.hasCriteria && (
                      <EligibilityBadge eligible={posting.eligibility.eligible} />
                    )}
                    {posting.applicationDeadline && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                          (posting.daysRemaining ?? 99) <= 7
                            ? 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                            : 'hairline bg-paper-muted text-ink-secondary'
                        )}
                      >
                        <CalendarClock className="h-3 w-3" strokeWidth={1.6} />
                        {formatDate(posting.applicationDeadline)}
                        {posting.daysRemaining !== null && posting.daysRemaining >= 0
                          ? ` · ${posting.daysRemaining}d left`
                          : ''}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-base font-bold text-ink">
                    <Link
                      to={`/opportunities/${posting.id}`}
                      className="focus-ring rounded hover:text-cobalt"
                    >
                      {posting.title}
                    </Link>
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                      {posting.location}
                    </span>
                    {posting.compensation && (
                      <span className="font-mono text-ink tabular-nums">
                        {posting.compensation}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {posting.requiredSkills.length === 0 ? (
                      <span className="text-xs text-ink-muted">No required skills specified.</span>
                    ) : (
                      posting.requiredSkills.map((skill) => (
                        <span
                          key={skill.id}
                          className="rounded-md border hairline bg-paper px-2 py-0.5 text-xs text-ink-secondary"
                        >
                          {skill.name}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t hairline pt-3 lg:border-t-0 lg:pt-0">
                  {posting.skillMatch && (
                    <div className="text-left lg:text-right">
                      <p className="font-mono text-xl font-semibold text-ink tabular-nums">
                        {posting.skillMatch.matchPercentage === null
                          ? '—'
                          : `${posting.skillMatch.matchPercentage}%`}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {posting.skillMatch.noRequiredSkills
                          ? 'Open skills'
                          : `${posting.skillMatch.matchedCount}/${posting.skillMatch.requiredCount} matched`}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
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
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-cobalt" strokeWidth={1.6} />
                        AI Prep
                      </button>
                    )}
                    <Link
                      to={`/opportunities/${posting.id}`}
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-obsidian px-3.5 text-xs font-medium text-white hover:bg-obsidian-muted"
                    >
                      Inspect role
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </Link>
                  </div>
                </div>
              </article>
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
    </WorkspaceShell>
  )
}
