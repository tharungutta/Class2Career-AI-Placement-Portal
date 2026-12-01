import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BellRing,
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { adminApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { AnimatedTabs } from '@/components/ui/AnimatedTabs'
import { InViewFade } from '@/components/ui/InViewFade'
import { MetricStatCard } from '@/components/ui/MetricStatCard'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ApplicationStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { formatDate } from '@/lib/utils'
import type {
  AdminApplicationRecordDto,
  AdminDashboardDto,
  AdminProctoringLogDto,
  ApplicationStatus,
  DepartmentReportRowDto,
  DriveReminderResultDto,
  PlacementPolicyDto,
  PostingSummaryDto,
} from '@/types/api'

type DrilldownKind = 'openings' | 'applications' | 'shortlisted' | 'selected' | null
type AppStageTab = 'ALL' | ApplicationStatus
type AnalyticsTab = 'FUNNEL' | 'SKILL_GAPS' | 'SUPPLY_DEMAND' | 'COMPANIES'
type GovernanceTab = 'PROCTORING' | 'POLICY' | 'REMINDERS'

const GOVERNANCE_TABS: { label: string; value: GovernanceTab }[] = [
  { label: 'Proctoring & Audit Trail', value: 'PROCTORING' },
  { label: 'Offer Policy Rules', value: 'POLICY' },
  { label: 'Drive Reminders (<48h)', value: 'REMINDERS' },
]

const DRILLDOWN_TITLES: Record<Exclude<DrilldownKind, null>, string> = {
  openings: 'Published job & internship openings',
  applications: 'Student applications by stage',
  shortlisted: 'Shortlisted students',
  selected: 'Selected students',
}

const STAGE_ORDER: { status: ApplicationStatus; title: string; badgeClass: string }[] = [
  { status: 'APPLIED', title: 'Applied · Awaiting Review', badgeClass: 'border-slate-300 bg-surface-muted text-navy' },
  { status: 'SHORTLISTED', title: 'Shortlisted', badgeClass: 'border-teal-border bg-teal-soft text-teal' },
  { status: 'SELECTED', title: 'Selected', badgeClass: 'border-emerald-300 bg-emerald-50 text-emerald-800' },
  { status: 'REJECTED', title: 'Rejected', badgeClass: 'border-red-200 bg-red-50 text-red-700' },
]

const ANALYTICS_TABS: { label: string; value: AnalyticsTab }[] = [
  { label: 'Hiring Funnel & Trend', value: 'FUNNEL' },
  { label: 'Common Skill Gaps', value: 'SKILL_GAPS' },
  { label: 'Demand vs Supply', value: 'SUPPLY_DEMAND' },
  { label: 'Top Companies', value: 'COMPANIES' },
]

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardDto | null>(null)
  const [deptRows, setDeptRows] = useState<DepartmentReportRowDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [broadcastMsg, setBroadcastMsg] = useState<string | null>(null)
  const [broadcastingId, setBroadcastingId] = useState<number | null>(null)

  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('FUNNEL')
  const [governanceTab, setGovernanceTab] = useState<GovernanceTab>('PROCTORING')
  const [proctoringLogs, setProctoringLogs] = useState<AdminProctoringLogDto[]>([])
  const [overridingAttemptId, setOverridingAttemptId] = useState<number | null>(null)
  const [proofPreview, setProofPreview] = useState<{ title: string; image: string } | null>(null)
  const [policyDraft, setPolicyDraft] = useState<Omit<PlacementPolicyDto, 'updatedAt'>>({
    lockAfterSelection: true,
    maxCoreOffers: 1,
    maxDreamOffers: 1,
    dreamCtcThresholdLpa: 10,
    upgradeMultiplier: 1.5,
  })
  const [savingPolicy, setSavingPolicy] = useState(false)
  const [reminderResult, setReminderResult] = useState<DriveReminderResultDto | null>(null)
  const [sendingReminders, setSendingReminders] = useState(false)

  const [activeDrilldown, setActiveDrilldown] = useState<DrilldownKind>(null)
  const [appStageTab, setAppStageTab] = useState<AppStageTab>('ALL')
  const [drilldownLoading, setDrilldownLoading] = useState(false)
  const [drilldownOpenings, setDrilldownOpenings] = useState<PostingSummaryDto[]>([])
  const [drilldownApps, setDrilldownApps] = useState<AdminApplicationRecordDto[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [res, dept, logs, policy] = await Promise.all([
        adminApi.dashboard(),
        adminApi.departmentReport().catch(() => []),
        adminApi.proctoringLogs().catch(() => []),
        adminApi.getPolicy().catch(() => null),
      ])
      setData(res)
      setDeptRows(dept)
      setProctoringLogs(logs)
      if (policy) {
        setPolicyDraft({
          lockAfterSelection: policy.lockAfterSelection,
          maxCoreOffers: policy.maxCoreOffers,
          maxDreamOffers: policy.maxDreamOffers,
          dreamCtcThresholdLpa: policy.dreamCtcThresholdLpa,
          upgradeMultiplier: policy.upgradeMultiplier,
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load placement metrics')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openDrilldown = async (kind: Exclude<DrilldownKind, null>) => {
    if (activeDrilldown === kind) {
      setActiveDrilldown(null)
      return
    }
    setActiveDrilldown(kind)
    setAppStageTab('ALL')
    setDrilldownLoading(true)
    try {
      if (kind === 'openings') {
        setDrilldownOpenings(await adminApi.openings())
      } else {
        const status =
          kind === 'shortlisted'
            ? 'SHORTLISTED'
            : kind === 'selected'
            ? 'SELECTED'
            : undefined
        setDrilldownApps(await adminApi.applications(status))
      }
    } finally {
      setDrilldownLoading(false)
    }
  }

  const handleBroadcast = async (postingId: number) => {
    setBroadcastingId(postingId)
    setBroadcastMsg(null)
    try {
      const res = await adminApi.broadcastOpening(postingId)
      setBroadcastMsg(
        `Broadcast sent for "${res.postingTitle}" to ${res.notifiedCount} eligible unapplied student(s).`
      )
    } finally {
      setBroadcastingId(null)
    }
  }

  const handleExportDeptCsv = () => {
    if (deptRows.length === 0) return
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const headers = [
      'Department',
      'Students',
      'Applied Students',
      'Shortlisted',
      'Selected',
      'Avg CGPA',
      'Avg ATS %',
      'Top Offer',
    ]
    const rows = deptRows.map((r) => [
      r.department,
      r.totalStudents,
      r.appliedStudents,
      r.shortlistedCount,
      r.selectedCount,
      r.averageCgpa.toFixed(2),
      r.averageAtsScore.toFixed(1),
      r.topCompensation,
    ])
    const csv = [headers, ...rows].map((row) => row.map(esc).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'placement-department-report.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const stageCounts: Record<AppStageTab, number> = {
    ALL: drilldownApps.length,
    APPLIED: drilldownApps.filter((a) => a.status === 'APPLIED').length,
    SHORTLISTED: drilldownApps.filter((a) => a.status === 'SHORTLISTED').length,
    SELECTED: drilldownApps.filter((a) => a.status === 'SELECTED').length,
    REJECTED: drilldownApps.filter((a) => a.status === 'REJECTED').length,
  }

  const renderAppRow = (app: AdminApplicationRecordDto) => (
    <div
      key={app.applicationId}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border hairline bg-surface-canvas/85 px-4 py-3 text-xs transition-colors hover:bg-surface-muted/45"
    >
      <div className="flex items-center gap-3">
        <ProfileAvatar
          name={app.studentName}
          hasPhoto={app.hasPhoto}
          photoUrl={app.photoUrl}
          size="sm"
        />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-navy">{app.studentName}</span>
            <ApplicationStatusBadge status={app.status} />
          </div>
          <p className="mt-0.5 text-navy-secondary">
            {app.studentEmail}
            {app.department ? ` · ${app.department}` : ''}
            {app.cgpa !== null ? ` · CGPA ${Number(app.cgpa).toFixed(2)}` : ''}
          </p>
          <p className="mt-0.5 text-[11px] text-navy-muted">
            Role:{' '}
            <Link
              to={`/opportunities/${app.postingId}`}
              className="font-medium text-navy hover:text-teal"
            >
              {app.postingTitle}
            </Link>{' '}
            · {app.companyName} · Applied {formatDate(app.appliedAt)}
            {app.latestNote ? ` · Note: ${app.latestNote}` : ''}
          </p>
        </div>
      </div>

      {app.hasResume && app.resumeUrl && (
        <a
          href={app.resumeUrl}
          target="_blank"
          rel="noreferrer"
          className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-border bg-teal-soft px-2.5 font-medium text-teal hover:bg-teal hover:text-white"
        >
          <FileText className="h-3.5 w-3.5" />
          Resume
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  )

  const totalAppsDenom = Math.max(1, data?.totalApplications ?? 1)
  const shortlistRate = Math.round((((data?.shortlistedCount ?? 0) + (data?.selectedCount ?? 0)) / totalAppsDenom) * 100)
  const selectionRate = Math.round(((data?.selectedCount ?? 0) / totalAppsDenom) * 100)

  return (
    <AppShell
      title="Placement overview"
      subtitle="Live campus hiring pipeline, funnel conversion, and skill supply-vs-demand analytics."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/students"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-teal-border bg-teal-soft px-3.5 text-xs font-medium text-teal hover:bg-teal hover:text-white"
          >
            <Users className="h-3.5 w-3.5" strokeWidth={1.6} />
            Students directory
          </Link>
          <Link
            to="/admin/recruiters"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-saffron-border bg-saffron-soft px-3.5 text-xs font-medium text-saffron-deep hover:bg-saffron/20"
          >
            <UserCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            Recruiters &amp; roles
          </Link>
          <Link
            to="/companies"
            className="focus-ring inline-flex h-9 items-center rounded-xl border hairline bg-surface-card px-3.5 text-xs font-medium text-navy hover:bg-surface-muted"
          >
            Company directory
          </Link>
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Computing placement cell metrics" />
      ) : error || !data ? (
        <ErrorBanner message={error || 'Metrics unavailable'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {broadcastMsg && <SuccessBanner message={broadcastMsg} />}

          <InViewFade>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => openDrilldown('openings')}
                aria-expanded={activeDrilldown === 'openings'}
                className="focus-ring rounded-2xl text-left transition-transform hover:-translate-y-0.5"
              >
                <MetricStatCard
                  label="Published openings"
                  value={data.publishedOpenings}
                  caption={`${data.jobCount} ${data.jobCount === 1 ? 'job' : 'jobs'} · ${data.internshipCount} ${
                    data.internshipCount === 1 ? 'internship' : 'internships'
                  }`}
                  icon={Briefcase}
                  accent="navy"
                  active={activeDrilldown === 'openings'}
                />
              </button>

              <button
                type="button"
                onClick={() => openDrilldown('applications')}
                aria-expanded={activeDrilldown === 'applications'}
                className="focus-ring rounded-2xl text-left transition-transform hover:-translate-y-0.5"
              >
                <MetricStatCard
                  label="Total applications"
                  value={data.totalApplications}
                  caption={`${data.appliedCount} awaiting review`}
                  icon={FileCheck2}
                  accent="saffron"
                  active={activeDrilldown === 'applications'}
                />
              </button>

              <button
                type="button"
                onClick={() => openDrilldown('shortlisted')}
                aria-expanded={activeDrilldown === 'shortlisted'}
                className="focus-ring rounded-2xl text-left transition-transform hover:-translate-y-0.5"
              >
                <MetricStatCard
                  label="Shortlisted"
                  value={data.shortlistedCount}
                  caption={`${data.upcomingDrivesCount} upcoming drives`}
                  icon={CheckCircle2}
                  accent="teal"
                  active={activeDrilldown === 'shortlisted'}
                />
              </button>

              <button
                type="button"
                onClick={() => openDrilldown('selected')}
                aria-expanded={activeDrilldown === 'selected'}
                className="focus-ring rounded-2xl text-left transition-transform hover:-translate-y-0.5"
              >
                <MetricStatCard
                  label="Selected"
                  value={data.selectedCount}
                  caption={`${data.rejectedCount} rejected`}
                  icon={Award}
                  accent="navy"
                  active={activeDrilldown === 'selected'}
                />
              </button>
            </div>
          </InViewFade>

          {activeDrilldown && (
            <InViewFade>
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-navy">
                      {DRILLDOWN_TITLES[activeDrilldown]}
                    </h2>
                    <p className="mt-0.5 text-xs text-navy-muted">
                      {activeDrilldown === 'applications'
                        ? 'Grouped by candidate stage across Applied, Shortlisted, Selected, and Rejected.'
                        : 'Live records matching this metric.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveDrilldown(null)}
                    className="focus-ring inline-flex h-8 items-center gap-1 rounded-full border hairline bg-surface-canvas px-3 text-xs font-medium text-navy hover:bg-surface-muted"
                  >
                    <X className="h-3.5 w-3.5" />
                    Close
                  </button>
                </div>

                {drilldownLoading ? (
                  <div className="mt-4">
                    <LoadingState label="Fetching detailed records" />
                  </div>
                ) : activeDrilldown === 'openings' ? (
                  drilldownOpenings.length === 0 ? (
                    <p className="mt-4 text-sm text-navy-muted">No published openings found.</p>
                  ) : (
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {drilldownOpenings.map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border hairline bg-surface-canvas px-4 py-3.5 text-xs transition-colors hover:bg-surface-muted/45"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/opportunities/${p.id}`}
                                className="focus-ring font-semibold text-navy hover:text-teal"
                              >
                                {p.title}
                              </Link>
                              <PostingTypeLabel type={p.postingType} />
                            </div>
                            <p className="mt-0.5 text-navy-secondary">
                              {p.companyName} · {p.location}
                              {p.compensation ? ` · ${p.compensation}` : ''}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-navy-muted tabular-nums">
                              {p.applicantCount} applicant{p.applicantCount === 1 ? '' : 's'}
                              {p.applicationDeadline ? ` · Deadline ${formatDate(p.applicationDeadline)}` : ''}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={broadcastingId === p.id}
                              onClick={() => handleBroadcast(p.id)}
                              className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-saffron-border bg-saffron-soft px-2.5 font-medium text-saffron-deep hover:bg-saffron/20 disabled:opacity-50"
                            >
                              <Megaphone className="h-3.5 w-3.5" />
                              {broadcastingId === p.id ? 'Sending...' : 'Notify eligible'}
                            </button>
                            <Link
                              to={`/opportunities/${p.id}`}
                              className="focus-ring inline-flex items-center gap-1 font-medium text-teal hover:underline"
                            >
                              Details
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : activeDrilldown === 'applications' ? (
                  drilldownApps.length === 0 ? (
                    <p className="mt-4 text-sm text-navy-muted">No applications submitted yet.</p>
                  ) : (
                    <div className="mt-4 space-y-5">
                      <AnimatedTabs
                        tabs={[
                          { label: `All (${stageCounts.ALL})`, value: 'ALL' },
                          { label: `Applied (${stageCounts.APPLIED})`, value: 'APPLIED' },
                          { label: `Shortlisted (${stageCounts.SHORTLISTED})`, value: 'SHORTLISTED' },
                          { label: `Selected (${stageCounts.SELECTED})`, value: 'SELECTED' },
                          { label: `Rejected (${stageCounts.REJECTED})`, value: 'REJECTED' },
                        ]}
                        value={appStageTab}
                        onChange={setAppStageTab}
                        layoutGroupId="admin-app-stage-tabs"
                        className="w-full overflow-x-auto"
                      />

                      {appStageTab === 'ALL' ? (
                        <div className="space-y-5">
                          {STAGE_ORDER.map((section) => {
                            const list = drilldownApps.filter((a) => a.status === section.status)
                            if (list.length === 0) return null
                            return (
                              <div key={section.status} className="space-y-2.5">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${section.badgeClass}`}
                                  >
                                    {section.title}
                                  </span>
                                  <span className="font-mono text-xs text-navy-muted tabular-nums">
                                    {list.length} candidate{list.length === 1 ? '' : 's'}
                                  </span>
                                </div>
                                <div className="space-y-2">{list.map(renderAppRow)}</div>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {drilldownApps.filter((a) => a.status === appStageTab).length === 0 ? (
                            <p className="py-4 text-center text-xs text-navy-muted">
                              No applications in this stage.
                            </p>
                          ) : (
                            drilldownApps
                              .filter((a) => a.status === appStageTab)
                              .map(renderAppRow)
                          )}
                        </div>
                      )}
                    </div>
                  )
                ) : drilldownApps.length === 0 ? (
                  <p className="mt-4 text-sm text-navy-muted">No records in this status yet.</p>
                ) : (
                  <div className="mt-4 space-y-2">{drilldownApps.map(renderAppRow)}</div>
                )}
              </SpotlightCard>
            </InViewFade>
          )}

          {/* Switchable Analytics Hub powered by AnimatedTabs & Recharts */}
          <InViewFade delay={0.08}>
            <SpotlightCard className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-teal" strokeWidth={1.7} />
                  <div>
                    <h2 className="text-base font-medium text-navy">Placement cell analytics</h2>
                    <p className="text-xs text-navy-secondary">
                      Conversion funnel, daily velocity, skill supply-vs-demand, and partner company hiring volume.
                    </p>
                  </div>
                </div>
                <AnimatedTabs
                  tabs={ANALYTICS_TABS}
                  value={analyticsTab}
                  onChange={setAnalyticsTab}
                  layoutGroupId="admin-analytics-tabs"
                />
              </div>

              {analyticsTab === 'FUNNEL' && (
                <div className="mt-5 grid gap-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-5">
                    <div className="rounded-2xl border hairline bg-surface-canvas p-4">
                      <p className="text-xs font-medium text-navy-muted">Pipeline conversion rates</p>
                      <div className="mt-3 space-y-3 text-xs">
                        <div>
                          <div className="flex justify-between font-medium text-navy">
                            <span>Applied (baseline)</span>
                            <span className="font-mono tabular-nums">{data.totalApplications} (100%)</span>
                          </div>
                          <div className="mt-1 h-2 rounded-full bg-navy" />
                        </div>
                        <div>
                          <div className="flex justify-between font-medium text-navy">
                            <span>Progressed to Shortlist / Offer</span>
                            <span className="font-mono text-teal tabular-nums">
                              {data.shortlistedCount + data.selectedCount} ({data.totalApplications > 0 ? shortlistRate : 0}%)
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-teal"
                              style={{ width: `${data.totalApplications > 0 ? shortlistRate : 0}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-medium text-navy">
                            <span>Final Offers Selected</span>
                            <span className="font-mono text-emerald-700 tabular-nums">
                              {data.selectedCount} ({data.totalApplications > 0 ? selectionRate : 0}%)
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-emerald-600"
                              style={{ width: `${data.totalApplications > 0 ? selectionRate : 0}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <p className="mb-2 text-xs font-medium text-navy-muted">Daily applications trend</p>
                    {data.dailyApplicationTrend.length === 0 ? (
                      <EmptyState
                        title="No application activity yet"
                        description="Daily application and selection trends appear once students apply."
                      />
                    ) : (
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={data.dailyApplicationTrend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 27, 45, 0.08)" />
                            <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#66758B' }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#66758B' }} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#FFFFFF',
                                borderColor: 'rgba(15, 27, 45, 0.12)',
                                borderRadius: '10px',
                                fontSize: '12px',
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="applicationsCount"
                              name="Applications"
                              stroke="#0F766E"
                              fill="#0F766E"
                              fillOpacity={0.14}
                              strokeWidth={2}
                            />
                            <Area
                              type="monotone"
                              dataKey="selectedCount"
                              name="Selected"
                              stroke="#D97706"
                              fill="#D97706"
                              fillOpacity={0.12}
                              strokeWidth={2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {analyticsTab === 'SKILL_GAPS' && (
                <div className="mt-5 grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    {data.commonMissingSkills.length === 0 ? (
                      <EmptyState
                        title="No missing skill gaps recorded yet"
                        description="Skill-gap counts appear here once students apply to published openings."
                      />
                    ) : (
                      <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={data.commonMissingSkills}
                            layout="vertical"
                            margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 27, 45, 0.08)" horizontal={false} />
                            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#66758B' }} axisLine={false} tickLine={false} />
                            <YAxis type="category" dataKey="skillName" width={120} tick={{ fontSize: 12, fill: '#0F1B2D' }} axisLine={false} tickLine={false} />
                            <Tooltip
                              cursor={{ fill: 'rgba(15, 27, 45, 0.04)' }}
                              contentStyle={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(15, 27, 45, 0.12)', borderRadius: '10px', fontSize: '12px' }}
                            />
                            <Bar dataKey="missingApplicationCount" name="Applications missing skill" fill="#0F766E" radius={[0, 6, 6, 0]} barSize={20} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                  <div className="lg:col-span-4">
                    <h3 className="text-sm font-medium text-navy">Ranked skill-gap table</h3>
                    <p className="mt-0.5 text-xs text-navy-muted">Use this list to plan campus workshops.</p>
                    <ul className="mt-3 divide-y hairline">
                      {data.commonMissingSkills.map((item) => (
                        <li key={item.skillId} className="flex items-center justify-between py-2 text-xs">
                          <div>
                            <p className="font-medium text-navy">{item.skillName}</p>
                            <p className="text-[11px] text-navy-muted">{item.category}</p>
                          </div>
                          <span className="rounded-full border border-saffron-border bg-saffron-soft px-2.5 py-0.5 font-mono font-medium text-saffron-deep tabular-nums">
                            {item.missingApplicationCount}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {analyticsTab === 'SUPPLY_DEMAND' && (
                <div className="mt-5">
                  {data.skillDemandSupply.length === 0 ? (
                    <EmptyState
                      title="No published skill demand yet"
                      description="Publish roles with required skills to compare job demand against verified student supply."
                    />
                  ) : (
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.skillDemandSupply} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 27, 45, 0.08)" vertical={false} />
                          <XAxis dataKey="skillName" tick={{ fontSize: 11, fill: '#0F1B2D' }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#66758B' }} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(15, 27, 45, 0.12)', borderRadius: '10px', fontSize: '12px' }}
                          />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Bar dataKey="demandingPostingsCount" name="Open roles requiring skill" fill="#0F1B2D" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="verifiedStudentsCount" name="Verified students holding skill" fill="#0F766E" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}

              {analyticsTab === 'COMPANIES' && (
                <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {data.topHiringCompanies.length === 0 ? (
                    <p className="text-sm text-navy-muted">No company hiring records yet.</p>
                  ) : (
                    data.topHiringCompanies.map((c) => (
                      <div
                        key={c.companyName}
                        className="rounded-2xl border hairline bg-surface-canvas p-4 text-xs"
                      >
                        <div className="flex items-center gap-2 font-semibold text-navy">
                          <Building2 className="h-4 w-4 text-teal" />
                          <span className="truncate">{c.companyName}</span>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                          <div className="rounded-xl border hairline bg-surface-card py-2">
                            <p className="text-[10px] text-navy-muted">Openings</p>
                            <p className="text-sm font-semibold text-navy">{c.publishedOpenings}</p>
                          </div>
                          <div className="rounded-xl border hairline bg-surface-card py-2">
                            <p className="text-[10px] text-navy-muted">Applicants</p>
                            <p className="text-sm font-semibold text-saffron-deep">{c.totalApplications}</p>
                          </div>
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 py-2">
                            <p className="text-[10px] text-emerald-800">Selected</p>
                            <p className="text-sm font-semibold text-emerald-700">{c.selectedCount}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </SpotlightCard>
          </InViewFade>

          {deptRows.length > 0 && (
            <SpotlightCard className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                <div>
                  <h2 className="text-base font-medium text-navy">
                    Department-wise placement report
                  </h2>
                  <p className="mt-1 text-xs text-navy-secondary">
                    Placement pipeline breakdown grouped by academic branch.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportDeptCsv}
                  className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-teal-border bg-teal-soft px-3.5 text-xs font-medium text-teal hover:bg-teal hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Dept CSV
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b hairline text-[11px] uppercase tracking-wider text-navy-muted">
                    <tr>
                      <th scope="col" className="py-2.5 pr-4">Department</th>
                      <th scope="col" className="px-3 py-2.5 text-right">Students</th>
                      <th scope="col" className="px-3 py-2.5 text-right">Applied</th>
                      <th scope="col" className="px-3 py-2.5 text-right">Shortlisted</th>
                      <th scope="col" className="px-3 py-2.5 text-right">Selected</th>
                      <th scope="col" className="px-3 py-2.5 text-right">Avg CGPA</th>
                      <th scope="col" className="px-3 py-2.5 text-right">Avg ATS</th>
                      <th scope="col" className="pl-3 py-2.5 text-right">Top Offer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y hairline">
                    {deptRows.map((row) => (
                      <tr key={row.department} className="hover:bg-surface-canvas/70">
                        <td className="py-2.5 pr-4 font-medium text-navy">{row.department}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.totalStudents}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.appliedStudents}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-teal tabular-nums">{row.shortlistedCount}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-emerald-700 tabular-nums">{row.selectedCount}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.averageCgpa.toFixed(2)}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.averageAtsScore.toFixed(1)}%</td>
                        <td className="pl-3 py-2.5 text-right font-mono tabular-nums">{row.topCompensation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SpotlightCard>
          )}

          <InViewFade delay={0.12}>
            <SpotlightCard className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-teal" strokeWidth={1.7} />
                    <h2 className="text-base font-medium text-navy">
                      Placement Cell Governance, Policy &amp; Audit
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-navy-secondary">
                    Audit flagged MCQ verification sessions, enforce offer-lock rules, and dispatch upcoming drive alerts.
                  </p>
                </div>
                <AnimatedTabs
                  tabs={GOVERNANCE_TABS}
                  value={governanceTab}
                  onChange={setGovernanceTab}
                  layoutGroupId="admin-governance-tabs"
                />
              </div>

              {governanceTab === 'PROCTORING' && (
                <div className="mt-5 space-y-3">
                  {proctoringLogs.length === 0 ? (
                    <EmptyState
                      title="No skill test attempts recorded yet"
                      description="Timestamped fullscreen, tab-switch, camera, and auto-submit audit events will appear here."
                    />
                  ) : (
                    proctoringLogs.slice(0, 12).map((log) => (
                      <div
                        key={log.attemptId}
                        className="rounded-2xl border hairline bg-surface-canvas p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-navy">{log.studentName}</span>
                              <span className="rounded-full border hairline bg-surface-card px-2.5 py-0.5 text-[11px] font-medium text-navy">
                                {log.skillName}
                              </span>
                              <span className="font-mono text-xs font-semibold text-navy tabular-nums">
                                {log.score}/{log.totalQuestions} ({log.percentage}%)
                              </span>
                              {log.violationCount > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700">
                                  <ShieldAlert className="h-3 w-3" />
                                  {log.violationCount} flag{log.violationCount === 1 ? '' : 's'}
                                </span>
                              )}
                              {(log.passed || log.adminOverrideVerified) && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                                  <ShieldCheck className="h-3 w-3" />
                                  {log.adminOverrideVerified ? 'Admin Override Verified' : 'Passed'}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-navy-muted">
                              {log.studentEmail} · Attempted {formatDate(log.attemptedAt)}
                            </p>
                            {log.autoSubmittedReason && (
                              <p className="mt-1.5 text-xs font-medium text-amber-800">
                                Auto-submit reason: {log.autoSubmittedReason}
                              </p>
                            )}
                            {log.proctoringEvents.length > 0 && (
                              <div className="mt-2.5 space-y-2.5">
                                <div className="flex flex-wrap gap-1.5">
                                  {log.proctoringEvents.map((ev, i) => (
                                    <span
                                      key={`${log.attemptId}-ev-${i}`}
                                      className="rounded-md border hairline bg-surface-card px-2 py-0.5 font-mono text-[10px] text-navy-secondary"
                                    >
                                      {ev.eventType} · {new Date(ev.timestamp).toLocaleTimeString()}
                                    </span>
                                  ))}
                                </div>

                                {log.proctoringEvents.some((ev) => ev.snapshotDataUrl) && (
                                  <div className="flex flex-wrap gap-2.5 pt-1">
                                    {log.proctoringEvents
                                      .filter((ev) => ev.snapshotDataUrl)
                                      .map((ev, sIdx) => (
                                        <button
                                          key={`${log.attemptId}-snap-${sIdx}`}
                                          type="button"
                                          onClick={() =>
                                            setProofPreview({
                                              title: `${log.studentName} · ${ev.eventType} (${new Date(ev.timestamp).toLocaleTimeString()})`,
                                              image: ev.snapshotDataUrl!,
                                            })
                                          }
                                          className="focus-ring group overflow-hidden rounded-xl border border-rose-200 bg-surface-card text-left transition-all hover:border-rose-400 hover:shadow-sm"
                                        >
                                          <img
                                            src={ev.snapshotDataUrl!}
                                            alt={`${ev.eventType} proof`}
                                            className="h-20 w-36 object-cover"
                                          />
                                          <div className="bg-rose-50/90 px-2 py-1 font-mono text-[9px] font-semibold text-rose-800 group-hover:underline">
                                            Proof: {ev.eventType}
                                          </div>
                                        </button>
                                      ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {!log.passed && !log.adminOverrideVerified && (
                            <button
                              type="button"
                              disabled={overridingAttemptId === log.attemptId}
                              onClick={async () => {
                                setOverridingAttemptId(log.attemptId)
                                try {
                                  await adminApi.overrideProctoring(
                                    log.attemptId,
                                    'Verified manually by placement admin after proctoring audit.'
                                  )
                                  setBroadcastMsg(`Granted manual skill override for ${log.studentName} (${log.skillName}).`)
                                  await load()
                                } finally {
                                  setOverridingAttemptId(null)
                                }
                              }}
                              className="focus-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3.5 text-xs font-medium text-teal hover:bg-teal hover:text-white disabled:opacity-50"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {overridingAttemptId === log.attemptId ? 'Verifying...' : 'Override & Verify'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {governanceTab === 'POLICY' && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    setSavingPolicy(true)
                    try {
                      await adminApi.updatePolicy(policyDraft)
                      setBroadcastMsg('Updated campus offer & placement policy rules.')
                    } finally {
                      setSavingPolicy(false)
                    }
                  }}
                  className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  <label className="sm:col-span-2 lg:col-span-4 flex cursor-pointer items-center gap-2.5 rounded-2xl border hairline bg-surface-canvas p-3.5 text-xs font-medium text-navy">
                    <input
                      type="checkbox"
                      checked={policyDraft.lockAfterSelection}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, lockAfterSelection: e.target.checked }))
                      }
                      className="h-4 w-4 rounded text-teal focus:ring-teal"
                    />
                    Lock standard job applications once a student is SELECTED (allows Dream / CTC upgrades only)
                  </label>

                  <div>
                    <label className="block text-xs font-medium text-navy">Max Core Offers</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={policyDraft.maxCoreOffers}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, maxCoreOffers: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-xl border hairline bg-surface-canvas px-3 text-xs tabular-nums text-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-navy">Max Dream Offers</label>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={policyDraft.maxDreamOffers}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, maxDreamOffers: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-xl border hairline bg-surface-canvas px-3 text-xs tabular-nums text-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-navy">Dream Tier CTC (LPA)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={1}
                      value={policyDraft.dreamCtcThresholdLpa}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, dreamCtcThresholdLpa: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-xl border hairline bg-surface-canvas px-3 text-xs tabular-nums text-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-navy">Upgrade Multiplier (x)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      value={policyDraft.upgradeMultiplier}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, upgradeMultiplier: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-xl border hairline bg-surface-canvas px-3 text-xs tabular-nums text-navy"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={savingPolicy}
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full bg-teal px-4 text-xs font-medium text-white hover:bg-teal-hover disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {savingPolicy ? 'Saving policy...' : 'Save Placement Policy'}
                    </button>
                  </div>
                </form>
              )}

              {governanceTab === 'REMINDERS' && (
                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border hairline bg-surface-canvas p-4">
                    <div>
                      <p className="text-sm font-medium text-navy">
                        Automated &lt;48h Drive &amp; Closing Deadline Sweep
                      </p>
                      <p className="mt-0.5 text-xs text-navy-secondary">
                        Notify eligible unapplied students about drives starting within 48 hours and roles closing soon, plus generate a shareable WhatsApp/Email digest.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={sendingReminders}
                      onClick={async () => {
                        setSendingReminders(true)
                        try {
                          const res = await adminApi.sendDriveReminders()
                          setReminderResult(res)
                          setBroadcastMsg(`Sent ${res.notificationsSent} automated drive/deadline reminder notification(s).`)
                        } finally {
                          setSendingReminders(false)
                        }
                      }}
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-4 text-xs font-medium text-saffron-deep hover:bg-saffron/20 disabled:opacity-50"
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      {sendingReminders ? 'Dispatching...' : 'Dispatch <48h Reminders'}
                    </button>
                  </div>

                  {reminderResult && (
                    <div className="rounded-2xl border border-teal-border bg-teal-soft/35 p-4 text-xs">
                      <p className="font-semibold text-teal">
                        Scanned {reminderResult.upcomingDrivesCount} upcoming drive(s) &amp; {reminderResult.closingPostingsCount} closing role(s) · {reminderResult.notificationsSent} notification(s) sent
                      </p>
                      <pre className="mt-2 whitespace-pre-wrap rounded-xl border hairline bg-surface-card p-3 font-mono text-[11px] text-navy">
                        {reminderResult.digestMessage}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </SpotlightCard>
          </InViewFade>
        </div>
      )}

      {proofPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={proofPreview.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border hairline bg-surface-card shadow-2xl">
            <div className="flex items-center justify-between border-b hairline px-5 py-3.5">
              <p className="text-xs font-semibold text-navy">{proofPreview.title}</p>
              <button
                type="button"
                onClick={() => setProofPreview(null)}
                aria-label="Close proof screenshot"
                className="focus-ring rounded-lg border hairline p-1.5 text-navy hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-navy/95 p-4">
              <img src={proofPreview.image} alt={proofPreview.title} className="w-full rounded-xl object-contain" />
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
