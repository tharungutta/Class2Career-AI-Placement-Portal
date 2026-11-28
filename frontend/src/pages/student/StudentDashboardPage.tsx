import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  FileText,
  GraduationCap,
  Layers,
  Sparkles,
  UserCircle2,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { InViewFade } from '@/components/ui/InViewFade'
import { MetricStatCard } from '@/components/ui/MetricStatCard'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import type { PostingSummaryDto, StudentProfileDto } from '@/types/api'

export function StudentDashboardPage() {
  const [profile, setProfile] = useState<StudentProfileDto | null>(null)
  const [recommendations, setRecommendations] = useState<PostingSummaryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [p, recs] = await Promise.all([
        studentApi.getProfile(),
        studentApi.recommendations(),
      ])
      setProfile(p)
      setRecommendations(recs)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student workspace')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <AppShell
      title="Student workspace"
      subtitle="Recommended openings ranked by your verified skill profile, with eligibility evaluated separately."
      actions={
        <Link
          to="/student/profile"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3.5 text-sm font-medium text-navy shadow-sm transition-colors hover:border-saffron/40 hover:bg-surface-muted"
        >
          <UserCircle2 className="h-4 w-4 text-teal" strokeWidth={1.5} />
          Edit profile &amp; skills
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Computing recommendations from your skills" />
      ) : error || !profile ? (
        <ErrorBanner message={error || 'Unable to load profile'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <InViewFade>
            <SpotlightCard className="relative p-6">
              <BorderBeam duration={11} />
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <ProfileAvatar
                    name={profile.fullName}
                    hasPhoto={profile.hasPhoto}
                    photoUrl={profile.photoUrl}
                    size="xl"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-medium text-navy">{profile.fullName}</h2>
                      <span className="rounded-md border border-saffron-border bg-saffron-soft px-2 py-0.5 text-xs font-medium text-saffron-deep">
                        {profile.department || 'Department not set'}
                        {profile.graduationYear ? ` · ${profile.graduationYear}` : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-navy-secondary">{profile.email}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {profile.hasResume && profile.resumeUrl ? (
                        <a
                          href={profile.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-teal-border bg-teal-soft px-2.5 py-1 text-xs font-medium text-teal hover:bg-teal hover:text-white"
                        >
                          <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Resume: {profile.resumeFilename}
                        </a>
                      ) : (
                        <Link
                          to="/student/profile"
                          className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-saffron-border bg-saffron-soft px-2.5 py-1 text-xs font-medium text-saffron-deep hover:bg-saffron/15"
                        >
                          <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Add resume in profile
                        </Link>
                      )}
                      {!profile.hasPhoto && (
                        <Link
                          to="/student/profile"
                          className="focus-ring inline-flex items-center gap-1 rounded-lg border hairline bg-surface-canvas px-2.5 py-1 text-xs text-navy-secondary hover:text-navy"
                        >
                          Add photo
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <Link
                  to="/opportunities"
                  className="focus-ring inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-teal px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-hover"
                >
                  Browse opportunities
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Link>
              </div>
            </SpotlightCard>
          </InViewFade>

          <InViewFade delay={0.05}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricStatCard
                label="Profile skills"
                value={profile.skills.length}
                caption="From shared catalog"
                icon={Layers}
                accent="teal"
              />
              <MetricStatCard
                label="CGPA"
                value={profile.cgpa ?? undefined}
                decimals={2}
                displayText={profile.cgpa === null ? '—' : undefined}
                caption="Used for eligibility checks"
                icon={Award}
                accent="saffron"
              />
              <MetricStatCard
                label="Academic standing"
                displayText={profile.department || 'Not set'}
                caption={profile.graduationYear ? `Class of ${profile.graduationYear}` : 'Year not set'}
                icon={GraduationCap}
                accent="navy"
              />
              <MetricStatCard
                label="Published matches"
                value={recommendations.length}
                caption="Ranked by skill overlap"
                icon={Briefcase}
                accent="teal"
              />
            </div>
          </InViewFade>

          <InViewFade delay={0.1}>
            <SpotlightCard className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-saffron-deep" strokeWidth={1.5} />
                  <h2 className="text-base font-medium text-navy">
                    Recommended opportunities
                  </h2>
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
                    title="No published opportunities yet"
                    description="Check back once campus recruiters publish openings."
                  />
                </div>
              ) : (
                <div className="mt-4 divide-y hairline">
                  {recommendations.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-4 py-4 first:pt-1 last:pb-1 lg:flex-row lg:items-center"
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
                            <span
                              className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                                item.eligibility.eligible
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                              }`}
                            >
                              {item.eligibility.eligible ? 'Eligible' : 'Eligibility unmet'}
                            </span>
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
                                className="inline-flex items-center gap-1 rounded-md border border-teal-border bg-teal-soft px-2 py-0.5 text-xs font-medium text-teal"
                              >
                                <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                                {s.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-4">
                        <div className="text-right">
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
                        <Link
                          to={`/opportunities/${item.id}`}
                          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-canvas px-3 text-xs font-medium text-navy transition-colors hover:border-saffron/40 hover:bg-surface-muted"
                        >
                          Roadmap
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SpotlightCard>
          </InViewFade>
        </div>
      )}
    </AppShell>
  )
}
