import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, Building2, CalendarDays, MapPin, Plus } from 'lucide-react'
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
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { AnimatedTabs } from '@/components/ui/MotionPrimitives'
import { PostingStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { formatDateTime } from '@/lib/utils'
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
      setError(err instanceof Error ? err.message : 'Unable to load recruiter workspace')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const publishedCount = postings.filter((p) => p.status === 'PUBLISHED').length
  const totalApplicants = postings.reduce((acc, p) => acc + p.applicantCount, 0)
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
    <WorkspaceShell
      title="Talent pipeline command"
      subtitle={
        company
          ? `${company.companyName} · Manage postings, candidate evaluation scorecards, and campus drives.`
          : undefined
      }
      actions={
        <Link
          to="/recruiter/postings/new"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-cobalt px-3.5 text-xs font-medium text-white hover:bg-cobalt-hover"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          New posting
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading recruiter pipeline" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {/* Top 7 / 5 Asymmetric Analytics & Company Rail */}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left 7 cols: Main Funnel Visualization or Role Matrix */}
            <section className="panel-surface rounded-xl p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">
                      Hiring funnel &amp; candidate fit
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      Stage distribution, average skill match, and eligibility pass rate
                    </p>
                  </div>
                </div>
                <AnimatedTabs
                  layoutGroupId="recruiter-analytics-tabs"
                  value={analyticsTab}
                  onChange={setAnalyticsTab}
                  tabs={[
                    { value: 'CHARTS', label: 'Funnel chart' },
                    { value: 'MATRIX', label: 'Role matrix' },
                  ]}
                />
              </div>

              {analytics.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-muted">
                  Create a posting to unlock funnel analytics and candidate match averages.
                </div>
              ) : analyticsTab === 'CHARTS' ? (
                <div className="mt-5">
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 24 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(13, 17, 23, 0.08)" />
                        <XAxis
                          dataKey="role"
                          interval={0}
                          angle={-14}
                          textAnchor="end"
                          height={44}
                          tick={{ fontSize: 10, fill: '#475569' }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip
                          wrapperStyle={{ zIndex: 30 }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const row = payload[0].payload as (typeof chartData)[number]
                            return (
                              <div className="rounded-xl border hairline bg-paper-card p-3 text-xs shadow-lg">
                                <p className="font-semibold text-ink">{row.fullTitle}</p>
                                <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                                  Match {row.avgMatch}% · Eligible {row.avgEligible}%
                                </p>
                                <div className="mt-2 space-y-0.5 font-mono text-[11px] tabular-nums">
                                  <p className="text-signal-ochre">Applied: {row.Applied}</p>
                                  <p className="text-cobalt">Shortlisted: {row.Shortlisted}</p>
                                  <p className="text-signal-emerald">Selected: {row.Selected}</p>
                                  <p className="text-signal-crimson">Rejected: {row.Rejected}</p>
                                </div>
                              </div>
                            )
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                        <Bar dataKey="Applied" stackId="a" fill="#64748B" />
                        <Bar dataKey="Shortlisted" stackId="a" fill="#DC3E26" />
                        <Bar dataKey="Selected" stackId="a" fill="#0E7C5B" />
                        <Bar dataKey="Rejected" stackId="a" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b hairline text-ink-muted">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Role</th>
                        <th className="px-3 py-2.5 font-medium">Status</th>
                        <th className="px-3 py-2.5 text-right font-medium">Apps</th>
                        <th className="px-3 py-2.5 text-right font-medium">Shortlisted</th>
                        <th className="px-3 py-2.5 text-right font-medium">Selected</th>
                        <th className="pl-3 py-2.5 text-right font-medium">Avg Match</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y hairline">
                      {analytics.map((item) => (
                        <tr key={item.postingId} className="hover:bg-paper">
                          <td className="py-2.5 pr-4 font-medium text-ink">
                            <Link
                              to={`/recruiter/postings/${item.postingId}/applicants`}
                              className="hover:text-cobalt hover:underline"
                            >
                              {item.postingTitle}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5">
                            <PostingStatusBadge status={item.status} />
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                            {item.totalApplicants}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-cobalt tabular-nums">
                            {item.shortlistedCount}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-signal-emerald tabular-nums">
                            {item.selectedCount}
                          </td>
                          <td className="pl-3 py-2.5 text-right font-mono font-semibold text-ink tabular-nums">
                            {item.avgSkillMatchPercent.toFixed(0)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Right 5 cols: Pipeline Telemetry + Company Verification + Upcoming Drives */}
            <aside className="space-y-5 lg:col-span-5">
              <div className="panel-surface grid grid-cols-2 divide-x divide-y hairline overflow-hidden rounded-xl">
                <div className="p-4">
                  <p className="text-xs text-ink-muted">Published roles</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                    {publishedCount}
                    <span className="text-sm font-normal text-ink-muted"> / {postings.length}</span>
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-ink-muted">Total applicants</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-cobalt tabular-nums">
                    {totalApplicants}
                  </p>
                </div>
                <div className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-xs text-ink-muted">Avg skill match</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                      {avgMatch}%
                    </p>
                  </div>
                  <AnimatedCircularProgressBar value={avgMatch} size={42} strokeWidth={5} compact />
                </div>
                <div className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-xs text-ink-muted">Progression yield</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-signal-emerald tabular-nums">
                      {yieldPct}%
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-ink-muted">Elig. {avgElig}%</span>
                </div>
              </div>

              {company && (
                <div className="panel-surface rounded-xl p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                      <h3 className="text-sm font-semibold text-ink">{company.companyName}</h3>
                    </div>
                    <span
                      className={
                        company.verified
                          ? 'rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 text-[11px] font-medium text-signal-emerald'
                          : 'rounded-md border border-signal-ochre-border bg-signal-ochre-soft px-2 py-0.5 text-[11px] font-medium text-signal-ochre'
                      }
                    >
                      {company.verified ? 'Verified partner' : 'Pending verification'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-secondary">
                    {company.industry || 'Industry unset'}
                    {company.location ? ` · ${company.location}` : ''}
                  </p>
                  <Link
                    to="/recruiter/company"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-cobalt hover:underline"
                  >
                    Edit company profile →
                  </Link>
                </div>
              )}

              <div className="panel-surface rounded-xl p-5">
                <div className="flex items-center justify-between border-b hairline pb-3">
                  <h3 className="text-sm font-semibold text-ink">Scheduled drives ({drives.length})</h3>
                  <Link to="/recruiter/drives" className="text-xs font-medium text-cobalt hover:underline">
                    Manage
                  </Link>
                </div>
                {drives.length === 0 ? (
                  <p className="mt-3 text-xs text-ink-muted">No upcoming placement drives scheduled.</p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {drives.slice(0, 3).map((d) => (
                      <div key={d.id} className="rounded-lg border hairline bg-paper p-3 text-xs">
                        <p className="font-medium text-ink">{d.title}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-muted tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3 w-3 text-cobalt" />
                            {formatDateTime(d.driveDate)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {d.locationOrMode}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Bottom Full-Width Role Pipeline Ledger */}
          <section className="panel-surface overflow-hidden rounded-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline px-5 py-4">
              <h2 className="text-base font-semibold text-ink">Active &amp; draft role ledger</h2>
              <Link to="/recruiter/postings" className="text-xs font-medium text-cobalt hover:underline">
                Manage all postings →
              </Link>
            </div>

            {postings.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No postings created yet"
                  description="Create your first job or internship opening with required skills and custom hiring rounds."
                  action={
                    <Link
                      to="/recruiter/postings/new"
                      className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
                    >
                      Create posting
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="divide-y hairline">
                {postings.slice(0, 6).map((posting) => (
                  <div
                    key={posting.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-paper/70"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{posting.title}</span>
                        <PostingTypeLabel type={posting.postingType} />
                        <PostingStatusBadge status={posting.status} />
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        {posting.location} ·{' '}
                        <span className="font-mono tabular-nums">{posting.applicantCount}</span>{' '}
                        applicant{posting.applicantCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <Link
                      to={`/recruiter/postings/${posting.id}/applicants`}
                      className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
                    >
                      Triage applicants
                      <ArrowRight className="h-3.5 w-3.5 text-cobalt" strokeWidth={1.6} />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </WorkspaceShell>
  )
}
