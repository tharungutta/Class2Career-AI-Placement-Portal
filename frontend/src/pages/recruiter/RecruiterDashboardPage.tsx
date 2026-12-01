import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, Briefcase, CalendarDays, Layers, PlusCircle, Users } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { recruiterApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { AnimatedTabs } from '@/components/ui/AnimatedTabs'
import { InViewFade } from '@/components/ui/InViewFade'
import { MetricStatCard } from '@/components/ui/MetricStatCard'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { PostingStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import type {
  CompanyProfileDto,
  PlacementDriveDto,
  PostingSummaryDto,
  RecruiterPostingAnalyticsDto,
} from '@/types/api'

type RecruiterAnalyticsTab = 'CHARTS' | 'MATRIX'

export function RecruiterDashboardPage() {
  const [company, setCompany] = useState<CompanyProfileDto | null>(null)
  const [postings, setPostings] = useState<PostingSummaryDto[]>([])
  const [drives, setDrives] = useState<PlacementDriveDto[]>([])
  const [analytics, setAnalytics] = useState<RecruiterPostingAnalyticsDto[]>([])
  const [analyticsTab, setAnalyticsTab] = useState<RecruiterAnalyticsTab>('CHARTS')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [comp, posts, drv, stats] = await Promise.all([
        recruiterApi.getCompany(),
        recruiterApi.listPostings(),
        recruiterApi.listDrives(),
        recruiterApi.analytics().catch(() => []),
      ])
      setCompany(comp)
      setPostings(posts)
      setDrives(drv)
      setAnalytics(stats)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load recruiter dashboard')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const publishedCount = postings.filter((p) => p.status === 'PUBLISHED').length
  const totalApplicants = postings.reduce((acc, p) => acc + p.applicantCount, 0)
  const overallAvgMatch =
    analytics.filter((a) => a.totalApplicants > 0).length > 0
      ? Math.round(
          analytics
            .filter((a) => a.totalApplicants > 0)
            .reduce((sum, a) => sum + a.avgSkillMatchPercent, 0) /
            analytics.filter((a) => a.totalApplicants > 0).length
        )
      : 0

  return (
    <AppShell
      title="Recruiter overview"
      subtitle={company ? `${company.companyName} · Manage postings, eligibility, and applicant shortlists.` : undefined}
      actions={
        <Link
          to="/recruiter/postings/new"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal px-3.5 text-sm font-medium text-white shadow-sm hover:bg-teal-hover"
        >
          <PlusCircle className="h-4 w-4" strokeWidth={1.5} />
          New posting
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading recruiter overview" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <InViewFade>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricStatCard
                label="Published openings"
                value={publishedCount}
                caption="Visible to students"
                icon={Briefcase}
                accent="teal"
              />
              <MetricStatCard
                label="Total postings"
                value={postings.length}
                caption="Draft, published, closed"
                icon={Layers}
                accent="navy"
              />
              <MetricStatCard
                label="Total applicants"
                value={totalApplicants}
                caption={totalApplicants > 0 ? `Avg ${overallAvgMatch}% skill match` : 'Across your postings'}
                icon={Users}
                accent="saffron"
              />
              <MetricStatCard
                label="Scheduled drives"
                value={drives.length}
                caption="On placement calendar"
                icon={CalendarDays}
                accent="teal"
              />
            </div>
          </InViewFade>

          {analytics.length > 0 && (
            <InViewFade delay={0.05}>
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-teal" strokeWidth={1.7} />
                    <div>
                      <h2 className="text-base font-medium text-navy">
                        Per-posting pipeline &amp; qualification analytics
                      </h2>
                      <p className="text-xs text-navy-secondary">
                        Role-by-role funnel distribution, average candidate skill match, and eligibility pass rates.
                      </p>
                    </div>
                  </div>
                  <AnimatedTabs
                    layoutGroupId="recruiter-analytics-tabs"
                    value={analyticsTab}
                    onChange={setAnalyticsTab}
                    tabs={[
                      { value: 'CHARTS', label: 'Pipeline & Fit Charts' },
                      { value: 'MATRIX', label: 'Role Matrix Table' },
                    ]}
                  />
                </div>

                {(() => {
                  const activeWithApplicants = analytics.filter((a) => a.totalApplicants > 0)
                  const avgMatch = activeWithApplicants.length
                    ? Math.round(
                        activeWithApplicants.reduce((acc, a) => acc + a.avgSkillMatchPercent, 0) /
                          activeWithApplicants.length
                      )
                    : 0
                  const avgElig = activeWithApplicants.length
                    ? Math.round(
                        activeWithApplicants.reduce((acc, a) => acc + a.eligibilityPassPercent, 0) /
                          activeWithApplicants.length
                      )
                    : 0
                  const totalShortOrSel = analytics.reduce(
                    (acc, a) => acc + a.shortlistedCount + a.selectedCount,
                    0
                  )
                  const totalAppsAll = analytics.reduce((acc, a) => acc + a.totalApplicants, 0)
                  const yieldPct = totalAppsAll > 0 ? Math.round((totalShortOrSel / totalAppsAll) * 100) : 0

                  const chartData = analytics.slice(0, 6).map((a) => ({
                    role: a.postingTitle.length > 14 ? `${a.postingTitle.slice(0, 13)}…` : a.postingTitle,
                    fullTitle: a.postingTitle,
                    avgMatch: Math.round(a.avgSkillMatchPercent),
                    avgEligible: Math.round(a.eligibilityPassPercent),
                    Applied: a.appliedCount,
                    Shortlisted: a.shortlistedCount,
                    Selected: a.selectedCount,
                    Rejected: a.rejectedCount,
                  }))

                  return (
                    <div className="mt-5 space-y-5">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="flex items-center justify-between rounded-2xl border hairline bg-surface-canvas px-4 py-3">
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-navy-muted">
                              Avg Candidate Match
                            </p>
                            <p className="mt-0.5 text-xs text-navy-secondary">
                              Across roles with applicants
                            </p>
                          </div>
                          <AnimatedCircularProgressBar value={avgMatch} size={52} strokeWidth={6} compact />
                        </div>
                        <div className="flex items-center justify-between rounded-2xl border hairline bg-surface-canvas px-4 py-3">
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-navy-muted">
                              Eligibility Pass Rate
                            </p>
                            <p className="mt-0.5 text-xs text-navy-secondary">
                              CGPA &amp; branch criteria met
                            </p>
                          </div>
                          <AnimatedCircularProgressBar value={avgElig} size={52} strokeWidth={6} compact />
                        </div>
                        <div className="flex items-center justify-between rounded-2xl border border-teal-border/70 bg-teal-soft/35 px-4 py-3">
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-teal">
                              Shortlist / Offer Yield
                            </p>
                            <p className="mt-0.5 text-xs text-navy-secondary">
                              {totalShortOrSel} of {totalAppsAll} applicants progressed
                            </p>
                          </div>
                          <span className="font-mono text-2xl font-semibold text-teal tabular-nums">
                            {yieldPct}%
                          </span>
                        </div>
                      </div>

                      {analyticsTab === 'CHARTS' ? (
                        <div className="grid gap-5 lg:grid-cols-12">
                          <div className="rounded-2xl border hairline bg-surface-canvas p-4 lg:col-span-7">
                            <p className="mb-3 text-xs font-semibold text-navy">
                              Applicant Stage Distribution by Posting
                            </p>
                            <div className="h-72 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 26 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 27, 45, 0.08)" />
                                  <XAxis
                                    dataKey="role"
                                    interval={0}
                                    angle={-16}
                                    textAnchor="end"
                                    height={46}
                                    tick={{ fontSize: 10, fill: '#334155' }}
                                  />
                                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                                  <Tooltip
                                    wrapperStyle={{ zIndex: 30 }}
                                    content={({ active, payload }) => {
                                      if (!active || !payload?.length) return null
                                      const row = payload[0].payload as (typeof chartData)[number]
                                      return (
                                        <div className="rounded-xl border hairline bg-surface-card p-3 text-xs shadow-lg">
                                          <p className="font-semibold text-navy">{row.fullTitle}</p>
                                          <p className="mt-0.5 font-mono text-[10px] text-navy-muted">
                                            Match {row.avgMatch}% · Eligible {row.avgEligible}%
                                          </p>
                                          <div className="mt-2 space-y-0.5 font-mono text-[11px] tabular-nums">
                                            <p className="text-amber-600">Applied: {row.Applied}</p>
                                            <p className="text-teal">Shortlisted: {row.Shortlisted}</p>
                                            <p className="text-emerald-600">Selected: {row.Selected}</p>
                                            <p className="text-rose-600">Rejected: {row.Rejected}</p>
                                          </div>
                                        </div>
                                      )
                                    }}
                                  />
                                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                                  <Bar dataKey="Applied" stackId="a" fill="#F59E0B" radius={[0, 0, 0, 0]} />
                                  <Bar dataKey="Shortlisted" stackId="a" fill="#0F766E" />
                                  <Bar dataKey="Selected" stackId="a" fill="#10B981" />
                                  <Bar dataKey="Rejected" stackId="a" fill="#FB7185" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          <div className="space-y-2.5 lg:col-span-5">
                            <p className="text-xs font-semibold text-navy">
                              Top Role Qualification Snapshots
                            </p>
                            {analytics.slice(0, 4).map((item) => (
                              <Link
                                key={item.postingId}
                                to={`/recruiter/postings/${item.postingId}/applicants`}
                                className="focus-ring flex items-center justify-between gap-3 rounded-2xl border hairline bg-surface-canvas px-4 py-3 transition-colors hover:border-teal-border hover:bg-teal-soft/20"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-navy">
                                    {item.postingTitle}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-navy-muted tabular-nums">
                                    <span>{item.totalApplicants} apps</span>
                                    <span>·</span>
                                    <span className="text-teal">{item.shortlistedCount} shortlist</span>
                                    <span>·</span>
                                    <span className="text-emerald-700">{item.selectedCount} selected</span>
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-2 text-right">
                                  <div className="font-mono text-[11px] tabular-nums">
                                    <p className="font-semibold text-teal">{item.avgSkillMatchPercent.toFixed(0)}% match</p>
                                    <p className="text-navy-muted">{item.eligibilityPassPercent.toFixed(0)}% elig.</p>
                                  </div>
                                  <ArrowRight className="h-3.5 w-3.5 text-navy-muted" />
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b hairline text-[11px] uppercase tracking-wider text-navy-muted">
                              <tr>
                                <th className="py-2.5 pr-4">Role</th>
                                <th className="px-3 py-2.5">Status</th>
                                <th className="px-3 py-2.5 text-right">Applicants</th>
                                <th className="px-3 py-2.5 text-right">Shortlisted</th>
                                <th className="px-3 py-2.5 text-right">Selected</th>
                                <th className="px-3 py-2.5 text-right">Rejected</th>
                                <th className="px-3 py-2.5 text-right">Avg Match</th>
                                <th className="pl-3 py-2.5 text-right">Eligibility</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y hairline">
                              {analytics.map((item) => (
                                <tr key={item.postingId} className="hover:bg-surface-canvas/70">
                                  <td className="py-2.5 pr-4 font-medium text-navy">
                                    <Link
                                      to={`/recruiter/postings/${item.postingId}/applicants`}
                                      className="hover:text-teal hover:underline"
                                    >
                                      {item.postingTitle}
                                    </Link>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <PostingStatusBadge status={item.status} />
                                  </td>
                                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{item.totalApplicants}</td>
                                  <td className="px-3 py-2.5 text-right font-mono text-teal tabular-nums">{item.shortlistedCount}</td>
                                  <td className="px-3 py-2.5 text-right font-mono text-emerald-700 tabular-nums">{item.selectedCount}</td>
                                  <td className="px-3 py-2.5 text-right font-mono text-rose-700 tabular-nums">{item.rejectedCount}</td>
                                  <td className="px-3 py-2.5 text-right font-mono font-semibold text-teal tabular-nums">
                                    {item.avgSkillMatchPercent.toFixed(0)}%
                                  </td>
                                  <td className="pl-3 py-2.5 text-right font-mono tabular-nums">
                                    {item.eligibilityPassPercent.toFixed(0)}%
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </SpotlightCard>
            </InViewFade>
          )}

          <InViewFade delay={0.08}>
            <SpotlightCard className="p-6">
              <div className="flex items-center justify-between border-b hairline pb-4">
                <h2 className="text-base font-medium text-navy">Recent postings</h2>
                <Link
                  to="/recruiter/postings"
                  className="focus-ring text-xs font-medium text-teal hover:underline"
                >
                  Manage all postings
                </Link>
              </div>

              {postings.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No postings created yet"
                    description="Create your first job or internship opening with required skills and optional eligibility rules."
                    action={
                      <Link
                        to="/recruiter/postings/new"
                        className="focus-ring inline-flex h-9 items-center rounded-xl bg-teal px-4 text-sm font-medium text-white hover:bg-teal-hover"
                      >
                        Create posting
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 divide-y hairline">
                  {postings.slice(0, 5).map((posting) => (
                    <div
                      key={posting.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-navy">{posting.title}</span>
                          <PostingTypeLabel type={posting.postingType} />
                          <PostingStatusBadge status={posting.status} />
                        </div>
                        <p className="mt-1 text-xs text-navy-muted">
                          {posting.location} · {posting.applicantCount} applicants
                        </p>
                      </div>
                      <Link
                        to={`/recruiter/postings/${posting.id}/applicants`}
                        className="focus-ring inline-flex items-center gap-1 rounded-xl border hairline bg-surface-canvas px-3 py-1.5 text-xs font-medium text-navy hover:border-saffron/40 hover:bg-surface-muted"
                      >
                        Review applicants
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </Link>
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
