import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  FileSearch,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCircle2,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { AtsScoreGauge } from '@/components/ui/AtsScoreGauge'
import { BlurText } from '@/components/ui/BlurText'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { InViewFade } from '@/components/ui/InViewFade'
import { MetricStatCard } from '@/components/ui/MetricStatCard'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { EligibilityBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { SubtleHeroGrid } from '@/components/ui/SubtleHeroGrid'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { cn } from '@/lib/utils'
import type { PostingSummaryDto, SkillAttemptHistoryGroupDto, StudentProfileDto } from '@/types/api'

export function StudentDashboardPage() {
  const [profile, setProfile] = useState<StudentProfileDto | null>(null)
  const [recommendations, setRecommendations] = useState<PostingSummaryDto[]>([])
  const [skillHistory, setSkillHistory] = useState<SkillAttemptHistoryGroupDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aiRoadmapTarget, setAiRoadmapTarget] = useState<{
    id: number
    title: string
    companyName: string
  } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [p, recs, hist] = await Promise.all([
        studentApi.getProfile(),
        studentApi.recommendations(),
        studentApi.getSkillHistory().catch(() => []),
      ])
      setProfile(p)
      setRecommendations(recs)
      setSkillHistory(hist)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student workspace')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const atsScoreNum =
    profile?.atsScore !== null && profile?.atsScore !== undefined
      ? Number(profile.atsScore)
      : null

  const avgRoleMatch = (() => {
    const scored = recommendations
      .map((r) => r.skillMatch?.matchPercentage)
      .filter((v): v is number => v !== null && v !== undefined)
    if (scored.length === 0) return 0
    return Math.round(scored.reduce((a, b) => a + b, 0) / scored.length)
  })()

  const readinessScore = profile
    ? Math.round(
        (atsScoreNum ?? 0) * 0.4 +
          avgRoleMatch * 0.35 +
          Math.min(100, (profile.skills.length / 8) * 100) * 0.25
      )
    : 0

  return (
    <AppShell
      title="Student workspace"
      subtitle="Recommended openings ranked by your verified skill profile, with ATS readiness and eligibility evaluated clearly."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/student/ats-checker"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-saffron-border bg-saffron-soft px-3.5 text-sm font-medium text-saffron-deep transition-colors hover:bg-saffron/20"
          >
            <FileSearch className="h-4 w-4" strokeWidth={1.6} />
            ATS checker
          </Link>
          <Link
            to="/student/profile"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3.5 text-sm font-medium text-navy shadow-sm transition-colors hover:border-teal-border hover:bg-surface-muted"
          >
            <UserCircle2 className="h-4 w-4 text-teal" strokeWidth={1.5} />
            Profile &amp; skills
          </Link>
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Computing recommendations from your skills" />
      ) : error || !profile ? (
        <ErrorBanner message={error || 'Unable to load profile'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {/* Aligned Profile & ATS Identity Hero */}
          <InViewFade>
            <SpotlightCard className="relative overflow-hidden p-0">
              <BorderBeam duration={11} />
              <SubtleHeroGrid>
                <div className="grid gap-5 p-6 lg:grid-cols-12 lg:items-center">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:col-span-7">
                  <ProfileAvatar
                    name={profile.fullName}
                    hasPhoto={profile.hasPhoto}
                    photoUrl={profile.photoUrl}
                    size="xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <BlurText
                        as="h2"
                        text={profile.fullName}
                        className="text-xl font-medium text-navy"
                      />
                      <span className="inline-flex items-center gap-1 rounded-full border border-saffron-border bg-saffron-soft px-2.5 py-0.5 text-xs font-medium text-saffron-deep">
                        <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.6} />
                        {profile.department || 'Department unset'}
                        {profile.graduationYear ? ` · Class of ${profile.graduationYear}` : ''}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-navy-secondary">{profile.email}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {profile.hasResume && profile.resumeUrl ? (
                        <a
                          href={profile.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex h-7 items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3 text-xs font-medium text-teal hover:bg-teal hover:text-white"
                        >
                          <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span className="max-w-[180px] truncate">{profile.resumeFilename}</span>
                        </a>
                      ) : (
                        <Link
                          to="/student/profile"
                          className="focus-ring inline-flex h-7 items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-3 text-xs font-medium text-saffron-deep hover:bg-saffron/20"
                        >
                          <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Add resume in profile
                        </Link>
                      )}

                      <Link
                        to="/student/ats-checker"
                        className={cn(
                          'focus-ring inline-flex h-7 items-center gap-1.5 rounded-full border px-3 font-mono text-xs font-medium tabular-nums transition-colors',
                          profile.atsEligibleToApply
                            ? 'border-teal-border bg-teal-soft text-teal hover:bg-teal hover:text-white'
                            : 'border-saffron-border bg-saffron-soft text-saffron-deep hover:bg-saffron/20'
                        )}
                      >
                        {profile.atsEligibleToApply ? (
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                        ) : (
                          <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
                        )}
                        {atsScoreNum !== null
                          ? `ATS: ${atsScoreNum.toFixed(1)}%`
                          : 'Run ATS check'}
                      </Link>

                      {!profile.hasPhoto && (
                        <Link
                          to="/student/profile"
                          className="focus-ring inline-flex h-7 items-center rounded-full border hairline bg-surface-canvas px-3 text-xs text-navy-secondary hover:text-navy"
                        >
                          Add photo
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 lg:col-span-5 lg:justify-end">
                  <Link to="/student/ats-checker" className="focus-ring rounded-xl">
                    <ShimmerButton type="button" variant="navy">
                      <FileSearch className="h-4 w-4" strokeWidth={1.6} />
                      Run ATS checker
                    </ShimmerButton>
                  </Link>
                  <Link
                    to="/opportunities"
                    className="focus-ring inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-teal px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-hover"
                  >
                    Browse opportunities
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Link>
                </div>
                </div>
              </SubtleHeroGrid>
            </SpotlightCard>
          </InViewFade>

          {/* Uniform 4-Column KPI Row */}
          <InViewFade delay={0.05}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricStatCard
                label="Verified skills"
                value={profile.skills.length}
                caption="20-MCQ proctored catalog"
                icon={Layers}
                accent="teal"
              />
              <MetricStatCard
                label="Academic CGPA"
                value={profile.cgpa ?? undefined}
                decimals={2}
                displayText={profile.cgpa === null ? '—' : undefined}
                caption="Used for eligibility checks"
                icon={Award}
                accent="saffron"
              />
              <MetricStatCard
                label="ATS resume score"
                value={atsScoreNum ?? undefined}
                decimals={1}
                suffix="%"
                displayText={atsScoreNum === null ? 'Pending' : undefined}
                caption={
                  profile.atsEligibleToApply
                    ? 'Above 80% · Apply unlocked'
                    : 'Score > 80% unlocks apply'
                }
                icon={FileSearch}
                accent={profile.atsEligibleToApply ? 'teal' : 'saffron'}
              />
              <MetricStatCard
                label="Open opportunities"
                value={recommendations.length}
                caption="Unapplied roles · ranked by match"
                icon={Briefcase}
                accent="navy"
              />
            </div>
          </InViewFade>

          {/* Aligned 8 / 4 Main Dashboard Grid */}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <InViewFade delay={0.1} className="lg:col-span-8">
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-saffron-deep" strokeWidth={1.6} />
                    <h2 className="text-base font-medium text-navy">Recommended opportunities</h2>
                  </div>
                  <Link
                    to="/opportunities"
                    className="focus-ring text-xs font-medium text-teal hover:underline"
                  >
                    Filter all openings
                  </Link>
                </div>

                {recommendations.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="No unapplied opportunities remaining"
                      description="You have applied to all currently published roles. Track your progress in Job Tracker."
                      action={
                        <Link
                          to="/student/applications"
                          className="focus-ring inline-flex h-9 items-center rounded-xl bg-teal px-4 text-xs font-medium text-white hover:bg-teal-hover"
                        >
                          Open Job Tracker
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <div className="mt-4 divide-y hairline">
                    {recommendations.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-4 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/opportunities/${item.id}`}
                              className="focus-ring rounded text-base font-medium text-navy hover:text-teal"
                            >
                              {item.title}
                            </Link>
                            <PostingTypeLabel type={item.postingType} />
                            {item.eligibility && item.eligibility.hasCriteria && (
                              <EligibilityBadge eligible={item.eligibility.eligible} pill />
                            )}
                          </div>

                          <p className="text-xs text-navy-secondary">
                            {item.companyName} · {item.location}
                            {item.compensation ? ` · ${item.compensation}` : ''}
                          </p>

                          {item.skillMatch && (
                            <p className="text-xs text-navy-secondary">
                              {item.skillMatch.explanation}
                            </p>
                          )}

                          {item.skillMatch && item.skillMatch.matchedSkills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {item.skillMatch.matchedSkills.map((s) => (
                                <span
                                  key={s.id}
                                  className="inline-flex items-center gap-1 rounded-full border border-teal-border bg-teal-soft px-2.5 py-0.5 text-xs font-medium text-teal"
                                >
                                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                                  {s.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                          <div className="text-left sm:text-right">
                            <p className="font-mono text-2xl font-medium text-navy tabular-nums">
                              {item.skillMatch?.matchPercentage === null
                                ? '—'
                                : `${item.skillMatch?.matchPercentage}%`}
                            </p>
                            <p className="font-mono text-xs text-navy-muted tabular-nums">
                              {item.skillMatch?.noRequiredSkills
                                ? 'No skills set'
                                : `${item.skillMatch?.matchedCount}/${item.skillMatch?.requiredCount} matched`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setAiRoadmapTarget({
                                id: item.id,
                                title: item.title,
                                companyName: item.companyName,
                              })
                            }
                            className="focus-ring inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-saffron-border bg-saffron-soft px-3 text-xs font-medium text-saffron-deep transition-colors hover:bg-saffron/20"
                          >
                            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                            AI Roadmap
                          </button>
                          <Link
                            to={`/opportunities/${item.id}`}
                            className="focus-ring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border hairline bg-surface-canvas px-3 text-xs font-medium text-navy transition-colors hover:border-teal/40 hover:bg-surface-muted"
                          >
                            Details
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SpotlightCard>
            </InViewFade>

            {/* Right Application Readiness & ATS Gate Column */}
            <InViewFade delay={0.14} className="lg:col-span-4">
              <SpotlightCard className="relative p-6">
                <BorderBeam duration={13} />
                <div className="flex items-center justify-between gap-2 border-b hairline pb-3">
                  <h3 className="text-sm font-semibold text-navy">Application readiness</h3>
                  <span className="font-mono text-xs text-navy-muted">Gate: &gt; 80% ATS</span>
                </div>

                <div className="mt-5 flex justify-center">
                  <AtsScoreGauge score={atsScoreNum} grade={profile.atsGrade} size={196} />
                </div>

                <div className="mt-5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl border hairline bg-surface-canvas px-3 py-2.5">
                    <span className="text-navy-secondary">Academic CGPA &amp; dept</span>
                    <span className="font-medium text-teal">
                      {profile.cgpa !== null && profile.department ? 'Configured' : 'Incomplete'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border hairline bg-surface-canvas px-3 py-2.5">
                    <span className="text-navy-secondary">Verified catalog skills</span>
                    <span className="font-mono font-medium text-navy tabular-nums">
                      {profile.skills.length} skills
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border hairline bg-surface-canvas px-3 py-2.5">
                    <span className="text-navy-secondary">ATS score (&gt; 80%)</span>
                    <span
                      className={cn(
                        'font-medium',
                        profile.atsEligibleToApply ? 'text-teal' : 'text-saffron-deep'
                      )}
                    >
                      {profile.atsEligibleToApply ? 'Eligible' : 'Required'}
                    </span>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <Link to="/student/ats-checker" className="block">
                    <ShimmerButton type="button" className="w-full">
                      <FileSearch className="h-4 w-4" strokeWidth={1.6} />
                      Open ATS Audit Report
                    </ShimmerButton>
                  </Link>
                  <Link
                    to="/student/profile"
                    className="focus-ring flex h-9 w-full items-center justify-center rounded-xl border hairline bg-surface-canvas text-xs font-medium text-navy hover:bg-surface-muted"
                  >
                    Take 20-MCQ proctored quizzes
                  </Link>
                </div>
              </SpotlightCard>

              <SpotlightCard className="mt-6 p-6">
                <div className="flex items-center justify-between gap-2 border-b hairline pb-3">
                  <h3 className="text-sm font-semibold text-navy">Placement readiness</h3>
                  <span className="font-mono text-xs font-semibold text-teal tabular-nums">
                    {readinessScore}% index
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <AnimatedCircularProgressBar
                    value={readinessScore}
                    size={76}
                    strokeWidth={7}
                    gaugePrimaryColor={readinessScore >= 75 ? '#0F766E' : '#D97706'}
                    compact
                  />
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <p className="text-navy-secondary">
                      Avg role match: <span className="font-mono font-medium text-navy">{avgRoleMatch}%</span>
                    </p>
                    <p className="text-navy-secondary">
                      ATS gate: <span className="font-mono font-medium text-navy">{atsScoreNum !== null ? `${atsScoreNum.toFixed(0)}%` : 'Pending'}</span>
                    </p>
                    <p className="text-navy-secondary">
                      Verified skills: <span className="font-mono font-medium text-navy">{profile.skills.length}</span>
                    </p>
                  </div>
                </div>

                {skillHistory.length > 0 && (
                  <div className="mt-4 border-t hairline pt-3.5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-muted">
                      Quiz progress trend
                    </p>
                    <div className="space-y-2">
                      {skillHistory.slice(0, 4).map((g) => {
                        const latest = g.attempts[0]?.percentage ?? g.bestPercentage
                        const prev = g.attempts[1]?.percentage
                        const delta = prev !== undefined ? Math.round(latest - prev) : null
                        return (
                          <div key={g.skillId} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-medium text-navy">{g.skillName}</span>
                              <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                                {delta !== null && delta !== 0 && (
                                  <span className={delta > 0 ? 'text-emerald-700' : 'text-amber-700'}>
                                    {delta > 0 ? `+${delta}%` : `${delta}%`}
                                  </span>
                                )}
                                <span className="text-navy-secondary">{Math.round(g.bestPercentage)}% best</span>
                              </div>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                              <div
                                className={cn(
                                  'h-full rounded-full',
                                  g.verified ? 'bg-teal' : 'bg-saffron'
                                )}
                                style={{ width: `${Math.min(100, Math.round(g.bestPercentage))}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </SpotlightCard>
            </InViewFade>
          </div>

          <AiPrepRoadmapModal
            postingId={aiRoadmapTarget?.id ?? null}
            postingTitle={aiRoadmapTarget?.title}
            companyName={aiRoadmapTarget?.companyName}
            onClose={() => setAiRoadmapTarget(null)}
          />
        </div>
      )}
    </AppShell>
  )
}
