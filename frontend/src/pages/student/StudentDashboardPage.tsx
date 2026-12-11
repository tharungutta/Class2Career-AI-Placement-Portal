import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  FileSearch,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCircle2,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { useAuth } from '@/context/AuthContext'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { InteractiveDotCanvas, TiltedPerspectiveCard } from '@/components/ui/AceternityPrimitives'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { AtsScoreGauge } from '@/components/ui/AtsScoreGauge'
import { BorderBeamBar } from '@/components/ui/MagicPrimitives'
import { NumberTicker } from '@/components/ui/MotionPrimitives'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { EligibilityBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { ScrollReveal } from '@/components/ui/TextEffects'
import { IsometricCredentialIcon, OpenPeepsCareerScene } from '@/assets/illustrations/Illustrations'
import { cn } from '@/lib/utils'
import type { PostingSummaryDto, SkillAttemptHistoryGroupDto, StudentProfileDto } from '@/types/api'

export function StudentDashboardPage() {
  const { user } = useAuth()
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

  const displayName = profile?.fullName || user?.fullName || 'Student'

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

  const nextPriorityBlocker = (() => {
    if (!profile) return null
    if (!profile.hasResume) {
      return {
        tone: 'ochre' as const,
        title: 'Upload your resume to unlock ATS diagnostics',
        desc: 'Company applications require a parsed PDF or Word resume scoring strictly above 80%.',
        ctaLabel: 'Upload in ATS audit',
        ctaTo: '/student/ats-checker',
      }
    }
    if (!profile.atsEligibleToApply) {
      return {
        tone: 'cobalt' as const,
        title: `Raise your ATS score from ${atsScoreNum?.toFixed(1) ?? '0'}% to above 80%`,
        desc: 'Apply buttons remain locked until your resume passes the 80% ATS compatibility gate.',
        ctaLabel: 'Inspect ATS deficits',
        ctaTo: '/student/ats-checker',
      }
    }
    if (profile.skills.length === 0) {
      return {
        tone: 'cobalt' as const,
        title: 'Verify your first technical skill (20-MCQ proctored)',
        desc: 'Verified catalog badges raise your role match percentage and surface your profile to recruiters.',
        ctaLabel: 'Open skill vault',
        ctaTo: '/student/profile',
      }
    }
    return {
      tone: 'emerald' as const,
      title: 'Application gate unlocked — ready for campus roles',
      desc: `Your ATS score (${atsScoreNum?.toFixed(1)}%) and ${profile.skills.length} verified skills are active across ${recommendations.length} open opportunities.`,
      ctaLabel: 'Browse all openings',
      ctaTo: '/opportunities',
    }
  })()

  return (
    <WorkspaceShell
      title={
        <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-[38px]">
            Hi {displayName},
          </span>
          <span className="font-sans text-base font-medium text-ink-secondary sm:text-lg">
            welcome to Class to Career
          </span>
        </span>
      }
      subtitle="Track your verified skills, ATS compatibility, and matched campus opportunities in one creative studio."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/student/ats-checker"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
          >
            <FileSearch className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.6} />
            ATS audit
          </Link>
          <Link
            to="/student/profile"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-obsidian px-3.5 text-xs font-semibold text-white hover:bg-obsidian-muted"
          >
            <UserCircle2 className="h-3.5 w-3.5" strokeWidth={1.7} />
            Verify skills
          </Link>
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Computing role recommendations from your verified profile" />
      ) : error || !profile ? (
        <ErrorBanner message={error || 'Unable to load profile'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {/* Creative Spatial Bento Overview Hero Strip */}
          <InteractiveDotCanvas className="overflow-hidden rounded-3xl border hairline bg-paper-card shadow-sm">
            <BorderBeamBar />
            <div className="grid gap-6 p-6 lg:grid-cols-12 lg:items-center">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-8">
                <div className="rounded-2xl border hairline bg-paper p-3.5">
                  <p className="text-[11px] text-ink-muted">Readiness index</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="font-mono text-xl font-bold text-ink">
                      <NumberTicker value={readinessScore} suffix="%" />
                    </p>
                    <AnimatedCircularProgressBar
                      value={readinessScore}
                      size={36}
                      strokeWidth={5}
                      compact
                    />
                  </div>
                </div>

                <div className="rounded-2xl border hairline bg-paper p-3.5">
                  <p className="text-[11px] text-ink-muted">ATS resume gate</p>
                  <p
                    className={cn(
                      'mt-1 font-mono text-xl font-bold tabular-nums',
                      profile.atsEligibleToApply ? 'text-signal-emerald' : 'text-signal-ochre'
                    )}
                  >
                    {atsScoreNum !== null ? `${atsScoreNum.toFixed(1)}%` : 'Pending'}
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-secondary">
                    {profile.atsEligibleToApply ? 'Unlocked (>80%)' : 'Target > 80.0%'}
                  </p>
                </div>

                <div className="rounded-2xl border hairline bg-paper p-3.5">
                  <p className="text-[11px] text-ink-muted">Verified skills</p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink">
                    <NumberTicker value={profile.skills.length} />
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-secondary">20-MCQ proctored</p>
                </div>

                <div className="rounded-2xl border hairline bg-paper p-3.5">
                  <p className="text-[11px] text-ink-muted">Academic CGPA</p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {profile.cgpa !== null ? Number(profile.cgpa).toFixed(2) : '—'}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-ink-secondary">
                    {profile.department || 'Unset'}
                    {profile.graduationYear ? ` · ${profile.graduationYear}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center lg:col-span-4">
                <Link
                  to="/student/profile"
                  className="focus-ring group flex items-center gap-4 rounded-2xl border hairline bg-paper px-5 py-3.5 transition-all hover:border-ink/25 hover:bg-paper-muted/60"
                >
                  <div className="relative">
                    <ProfileAvatar
                      name={profile.fullName}
                      hasPhoto={profile.hasPhoto}
                      photoUrl={profile.photoUrl}
                      size="xl"
                      className="ring-4 ring-paper-card transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-ink">
                      {profile.fullName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-secondary">
                      {profile.department || 'Add branch'}
                      {profile.graduationYear ? ` · ${profile.graduationYear}` : ''}
                    </p>
                    <span className="mt-1.5 inline-block text-[11px] font-medium text-ink-secondary group-hover:text-ink group-hover:underline">
                      Update photo &amp; info →
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </InteractiveDotCanvas>

          {/* 4 / 8 Spatial Studio Split (Tilted Porcelain ATS Card + Career Stream) */}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left 4 cols: Interactive 3D-Perspective Readiness Dossier */}
            <aside className="space-y-5 lg:sticky lg:top-20 lg:col-span-4">
              <TiltedPerspectiveCard className="panel-elevated overflow-hidden rounded-2xl">
                <BorderBeamBar />
                <div className="p-6">
                  <div className="flex items-center gap-3.5 border-b hairline pb-4">
                    <ProfileAvatar
                      name={profile.fullName}
                      hasPhoto={profile.hasPhoto}
                      photoUrl={profile.photoUrl}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-sm font-bold text-ink">
                        {profile.fullName}
                      </h2>
                      <p className="truncate text-xs text-ink-muted">{profile.email}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {profile.hasResume && profile.resumeUrl ? (
                          <a
                            href={profile.resumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded border hairline bg-paper px-2 py-0.5 text-[11px] font-medium text-ink-secondary hover:text-ink hover:underline"
                          >
                            <FileText className="h-3 w-3" />
                            <span className="max-w-[140px] truncate">{profile.resumeFilename}</span>
                          </a>
                        ) : (
                          <Link
                            to="/student/profile"
                            className="inline-flex items-center gap-1 rounded border border-signal-ochre-border bg-signal-ochre-soft px-2 py-0.5 text-[11px] font-medium text-signal-ochre"
                          >
                            Add resume
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col items-center">
                    <AtsScoreGauge score={atsScoreNum} grade={profile.atsGrade} size={188} />
                  </div>

                  <div className="mt-5 space-y-2 border-t hairline pt-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-secondary">Academic details</span>
                      <span
                        className={cn(
                          'font-medium',
                          profile.cgpa !== null && profile.department
                            ? 'text-signal-emerald'
                            : 'text-signal-ochre'
                        )}
                      >
                        {profile.cgpa !== null && profile.department ? 'Configured' : 'Incomplete'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ink-secondary">Average role skill match</span>
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        {avgRoleMatch}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ink-secondary">Application gate</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 font-medium',
                          profile.atsEligibleToApply ? 'text-signal-emerald' : 'text-cobalt'
                        )}
                      >
                        {profile.atsEligibleToApply ? (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" /> Unlocked
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5" /> Locked
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2">
                    <Link
                      to="/student/ats-checker"
                      className="focus-ring flex h-9 items-center justify-center rounded-lg bg-cobalt text-xs font-semibold text-white hover:bg-cobalt-hover"
                    >
                      ATS Audit
                    </Link>
                    <Link
                      to="/student/profile"
                      className="focus-ring flex h-9 items-center justify-center rounded-lg border hairline bg-paper text-xs font-medium text-ink hover:bg-paper-muted"
                    >
                      Skill Vault
                    </Link>
                  </div>
                </div>
              </TiltedPerspectiveCard>

              {skillHistory.length > 0 && (
                <ScrollReveal>
                  <div className="panel-surface rounded-2xl p-5">
                    <div className="flex items-center justify-between border-b hairline pb-3">
                      <h3 className="font-display text-sm font-bold text-ink">
                        Recent quiz attempts
                      </h3>
                      <Link
                        to="/student/profile"
                        className="text-xs font-medium text-cobalt hover:underline"
                      >
                        Full history
                      </Link>
                    </div>
                    <div className="mt-3.5 space-y-3">
                      {skillHistory.slice(0, 4).map((g) => {
                        const latest = g.attempts[0]?.percentage ?? g.bestPercentage
                        const prev = g.attempts[1]?.percentage
                        const delta = prev !== undefined ? Math.round(latest - prev) : null
                        return (
                          <div key={g.skillId} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-medium text-ink">{g.skillName}</span>
                              <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                                {delta !== null && delta !== 0 && (
                                  <span
                                    className={
                                      delta > 0 ? 'text-signal-emerald' : 'text-signal-ochre'
                                    }
                                  >
                                    {delta > 0 ? `+${delta}%` : `${delta}%`}
                                  </span>
                                )}
                                <span className="text-ink-secondary">
                                  {Math.round(g.bestPercentage)}%
                                </span>
                              </div>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-subtle">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, Math.round(g.bestPercentage))}%` }}
                                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                                className={cn(
                                  'h-full rounded-full',
                                  g.verified ? 'bg-signal-emerald' : 'bg-cobalt'
                                )}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </ScrollReveal>
              )}
            </aside>

            {/* Right 8 cols: Priority Action + Verified Vault + Ranked Role Feed */}
            <div className="space-y-5 lg:col-span-8">
              {nextPriorityBlocker && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:px-5',
                    nextPriorityBlocker.tone === 'emerald'
                      ? 'border-signal-emerald-border bg-signal-emerald-soft'
                      : nextPriorityBlocker.tone === 'ochre'
                      ? 'border-signal-ochre-border bg-signal-ochre-soft'
                      : 'hairline bg-paper-card'
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] font-medium text-ink-secondary">
                      Next recommended step
                    </p>
                    <p className="mt-0.5 font-display text-sm font-bold text-ink">
                      {nextPriorityBlocker.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">{nextPriorityBlocker.desc}</p>
                  </div>
                  <Link
                    to={nextPriorityBlocker.ctaTo}
                    className="focus-ring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-obsidian px-3.5 text-xs font-semibold text-white hover:bg-obsidian-muted"
                  >
                    {nextPriorityBlocker.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              )}

              {/* Verified Technical Vault Preview Card */}
              <div className="panel-surface flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-ink-secondary" strokeWidth={1.8} />
                    <h2 className="font-display text-sm font-bold text-ink">
                      Verified skill credentials ({profile.skills.length})
                    </h2>
                  </div>
                  {profile.skills.length === 0 ? (
                    <p className="text-xs text-ink-secondary">
                      Pass a 20-MCQ proctored assessment (&gt;= 75%) to earn verified skill badges.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {profile.skills.slice(0, 8).map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1 rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2.5 py-0.5 text-[11px] font-medium text-signal-emerald"
                        >
                          <CheckCircle2 className="h-3 w-3" strokeWidth={1.8} />
                          {s.name}
                        </span>
                      ))}
                      {profile.skills.length > 8 && (
                        <span className="rounded-md border hairline bg-paper px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                          +{profile.skills.length - 8} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <IsometricCredentialIcon className="hidden h-12 w-12 sm:block" />
                  <Link
                    to="/student/profile"
                    className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper px-3.5 text-xs font-medium text-ink hover:bg-paper-muted"
                  >
                    Take skill exam
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <section className="panel-surface overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline px-5 py-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">
                      Ranked open opportunities ({recommendations.length})
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      Ordered by verified skill coverage and academic eligibility
                    </p>
                  </div>
                  <Link
                    to="/opportunities"
                    className="focus-ring text-xs font-medium text-cobalt hover:underline"
                  >
                    Filter all →
                  </Link>
                </div>

                {recommendations.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      illustration={<OpenPeepsCareerScene />}
                      title="No unapplied openings remaining"
                      description="You have applied to all currently published roles. Follow round updates in Job Tracker."
                      action={
                        <Link
                          to="/student/applications"
                          className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
                        >
                          Open Job Tracker
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <div className="divide-y hairline">
                    {recommendations.map((item) => {
                      const pct = item.skillMatch?.matchPercentage
                      return (
                        <motion.div
                          key={item.id}
                          whileHover={{ backgroundColor: 'rgba(233, 230, 223, 0.4)' }}
                          transition={{ duration: 0.15 }}
                          className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/opportunities/${item.id}`}
                                className="focus-ring rounded font-display text-sm font-bold text-ink hover:text-cobalt"
                              >
                                {item.title}
                              </Link>
                              <PostingTypeLabel type={item.postingType} />
                              {item.eligibility && item.eligibility.hasCriteria && (
                                <EligibilityBadge eligible={item.eligibility.eligible} />
                              )}
                            </div>

                            <p className="text-xs text-ink-secondary">
                              {item.companyName} · {item.location}
                              {item.compensation ? ` · ${item.compensation}` : ''}
                            </p>

                            {item.skillMatch && (
                              <p className="text-xs text-ink-muted">{item.skillMatch.explanation}</p>
                            )}

                            {item.skillMatch && item.skillMatch.matchedSkills.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {item.skillMatch.matchedSkills.map((s) => (
                                  <span
                                    key={s.id}
                                    className="inline-flex items-center gap-1 rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 text-[11px] font-medium text-signal-emerald"
                                  >
                                    <CheckCircle2 className="h-3 w-3" strokeWidth={1.7} />
                                    {s.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                            <div className="w-28 text-left sm:text-right">
                              <p className="font-mono text-xl font-bold text-ink tabular-nums">
                                {pct === null || pct === undefined ? '—' : `${pct}%`}
                              </p>
                              {pct !== null && pct !== undefined && (
                                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-paper-subtle">
                                  <div
                                    className={cn(
                                      'h-full rounded-full',
                                      pct >= 75
                                        ? 'bg-signal-emerald'
                                        : pct >= 40
                                        ? 'bg-obsidian'
                                        : 'bg-signal-ochre'
                                    )}
                                    style={{ width: `${Math.min(100, pct)}%` }}
                                  />
                                </div>
                              )}
                              <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                                {item.skillMatch?.noRequiredSkills
                                  ? 'Open skills'
                                  : `${item.skillMatch?.matchedCount}/${item.skillMatch?.requiredCount} matched`}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setAiRoadmapTarget({
                                    id: item.id,
                                    title: item.title,
                                    companyName: item.companyName,
                                  })
                                }
                                className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-2.5 text-xs font-medium text-ink hover:bg-paper-muted"
                              >
                                <Sparkles className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.6} />
                                AI Prep
                              </button>
                              <Link
                                to={`/opportunities/${item.id}`}
                                className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg bg-cobalt px-3 text-xs font-medium text-white hover:bg-cobalt-hover"
                              >
                                Details
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </Link>
                            </div>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>

          <AiPrepRoadmapModal
            postingId={aiRoadmapTarget?.id ?? null}
            postingTitle={aiRoadmapTarget?.title}
            companyName={aiRoadmapTarget?.companyName}
            onClose={() => setAiRoadmapTarget(null)}
          />
        </div>
      )}
    </WorkspaceShell>
  )
}
