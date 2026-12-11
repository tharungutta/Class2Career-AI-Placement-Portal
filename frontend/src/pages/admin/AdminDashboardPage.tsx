import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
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
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { BorderBeamBar } from '@/components/ui/MagicPrimitives'
import { AnimatedTabs, MorphingDialog, NumberTicker } from '@/components/ui/MotionPrimitives'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { ApplicationStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn, formatDate } from '@/lib/utils'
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

const DRILLDOWN_TITLES: Record<Exclude<DrilldownKind, null>, string> = {
  openings: 'Published job & internship openings',
  applications: 'Student applications by stage',
  shortlisted: 'Shortlisted students',
  selected: 'Selected students',
}

const STAGE_ORDER: { status: ApplicationStatus; title: string; badgeClass: string }[] = [
  { status: 'APPLIED', title: 'Applied — Awaiting Review', badgeClass: 'border-paper-subtle bg-paper-muted text-ink' },
  { status: 'SHORTLISTED', title: 'Shortlisted', badgeClass: 'border-cobalt-border bg-cobalt-soft text-cobalt' },
  { status: 'SELECTED', title: 'Selected', badgeClass: 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald' },
  { status: 'REJECTED', title: 'Rejected', badgeClass: 'border-signal-crimson-border bg-signal-crimson-soft text-signal-crimson' },
]

const ANALYTICS_TABS: { label: string; value: AnalyticsTab }[] = [
  { label: 'Hiring funnel', value: 'FUNNEL' },
  { label: 'Skill gaps', value: 'SKILL_GAPS' },
  { label: 'Demand vs supply', value: 'SUPPLY_DEMAND' },
  { label: 'Top companies', value: 'COMPANIES' },
]

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardDto | null>(null)
  const [deptRows, setDeptRows] = useState<DepartmentReportRowDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [broadcastMsg, setBroadcastMsg] = useState<string | null>(null)
  const [broadcastingId, setBroadcastingId] = useState<number | null>(null)

  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('FUNNEL')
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border hairline bg-paper px-4 py-3 text-xs"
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
            <span className="font-semibold text-ink">{app.studentName}</span>
            <ApplicationStatusBadge status={app.status} />
          </div>
          <p className="mt-0.5 text-ink-secondary">
            {app.studentEmail}
            {app.department ? ` · ${app.department}` : ''}
            {app.cgpa !== null ? ` · CGPA ${Number(app.cgpa).toFixed(2)}` : ''}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Role:{' '}
            <Link
              to={`/opportunities/${app.postingId}`}
              className="font-medium text-ink hover:text-cobalt"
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
          className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-soft px-2.5 font-medium text-cobalt hover:bg-cobalt hover:text-white"
        >
          <FileText className="h-3.5 w-3.5" />
          Resume
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  )

  const totalAppsDenom = Math.max(1, data?.totalApplications ?? 1)
  const shortlistRate = Math.round(
    (((data?.shortlistedCount ?? 0) + (data?.selectedCount ?? 0)) / totalAppsDenom) * 100
  )
  const selectionRate = Math.round(((data?.selectedCount ?? 0) / totalAppsDenom) * 100)

  return (
    <WorkspaceShell
      title="Placement intelligence"
      subtitle="Campus-wide hiring conversion, department performance, proctoring integrity, and offer policy controls."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/students"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
          >
            <Users className="h-3.5 w-3.5 text-cobalt" strokeWidth={1.6} />
            Students
          </Link>
          <Link
            to="/admin/recruiters"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-obsidian px-3.5 text-xs font-medium text-white hover:bg-obsidian-muted"
          >
            <UserCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            Recruiters &amp; approvals
          </Link>
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Computing campus placement telemetry" />
      ) : error || !data ? (
        <ErrorBanner message={error || 'Metrics unavailable'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {broadcastMsg && <SuccessBanner message={broadcastMsg} />}

          {/* Top Broadsheet Focal Row: 8-Col Porcelain Chart Observatory + 4-Col Interactive Ledger Stack */}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left 8 cols: Crisp Porcelain Telemetry Observatory */}
            <section className="panel-elevated overflow-hidden rounded-2xl lg:col-span-8">
              <BorderBeamBar />
              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-cobalt" strokeWidth={1.8} />
                    <div>
                      <h2 className="font-display text-base font-bold text-ink">
                        Campus hiring telemetry
                      </h2>
                      <p className="text-xs text-ink-secondary">
                        Velocity, common missing skills, supply-vs-demand, and partner company output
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
                    <div className="space-y-3 rounded-xl border hairline bg-paper p-4 lg:col-span-4">
                      <p className="text-xs font-medium text-ink-muted">Pipeline conversion</p>
                      <div className="space-y-3 text-xs">
                        <div>
                          <div className="flex justify-between font-medium text-ink">
                            <span>Applied</span>
                            <span className="font-mono tabular-nums">{data.totalApplications}</span>
                          </div>
                          <div className="mt-1 h-1.5 rounded-full bg-obsidian/70" />
                        </div>
                        <div>
                          <div className="flex justify-between font-medium text-ink">
                            <span>Shortlisted / Offer</span>
                            <span className="font-mono text-cobalt tabular-nums">
                              {data.shortlistedCount + data.selectedCount} ({shortlistRate}%)
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-subtle">
                            <div
                              className="h-full rounded-full bg-cobalt"
                              style={{ width: `${data.totalApplications > 0 ? shortlistRate : 0}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-medium text-ink">
                            <span>Selected</span>
                            <span className="font-mono text-signal-emerald tabular-nums">
                              {data.selectedCount} ({selectionRate}%)
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-subtle">
                            <div
                              className="h-full rounded-full bg-signal-emerald"
                              style={{ width: `${data.totalApplications > 0 ? selectionRate : 0}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-8">
                      {data.dailyApplicationTrend.length === 0 ? (
                        <EmptyState
                          title="No application activity yet"
                          description="Daily application and selection trends appear once students apply."
                        />
                      ) : (
                        <div className="h-72 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                              data={data.dailyApplicationTrend}
                              margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 23, 42, 0.08)" />
                              <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#FFFFFF',
                                  borderColor: 'rgba(15, 23, 42, 0.12)',
                                  borderRadius: '10px',
                                  color: '#0F172A',
                                  fontSize: '12px',
                                }}
                              />
                              <Area
                                type="monotone"
                                dataKey="applicationsCount"
                                name="Applications"
                                stroke="#1E293B"
                                fill="#1E293B"
                                fillOpacity={0.12}
                                strokeWidth={2}
                              />
                              <Area
                                type="monotone"
                                dataKey="selectedCount"
                                name="Selected"
                                stroke="#0E7C5B"
                                fill="#0E7C5B"
                                fillOpacity={0.14}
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
                          description="Skill-gap counts appear once students apply to published openings."
                        />
                      ) : (
                        <div className="h-72 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={data.commonMissingSkills}
                              layout="vertical"
                              margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 23, 42, 0.08)" horizontal={false} />
                              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                              <YAxis type="category" dataKey="skillName" width={115} tick={{ fontSize: 11, fill: '#0F172A' }} axisLine={false} tickLine={false} />
                              <Tooltip
                                cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
                                contentStyle={{
                                  backgroundColor: '#FFFFFF',
                                  borderColor: 'rgba(15, 23, 42, 0.12)',
                                  borderRadius: '10px',
                                  color: '#0F172A',
                                  fontSize: '12px',
                                }}
                              />
                              <Bar dataKey="missingApplicationCount" name="Applications missing skill" fill="#334155" radius={[0, 4, 4, 0]} barSize={18} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>
                    <div className="lg:col-span-4">
                      <h3 className="font-display text-xs font-semibold text-ink">Ranked skill deficits</h3>
                      <ul className="mt-2.5 divide-y hairline">
                        {data.commonMissingSkills.map((item) => (
                          <li key={item.skillId} className="flex items-center justify-between py-2 text-xs">
                            <div>
                              <p className="font-medium text-ink">{item.skillName}</p>
                              <p className="text-[11px] text-ink-muted">{item.category}</p>
                            </div>
                            <span className="rounded-md border border-signal-ochre-border bg-signal-ochre-soft px-2 py-0.5 font-mono font-medium text-signal-ochre tabular-nums">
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
                        description="Publish roles with required skills to compare demand against verified student supply."
                      />
                    ) : (
                      <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.skillDemandSupply} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 23, 42, 0.08)" vertical={false} />
                            <XAxis dataKey="skillName" tick={{ fontSize: 11, fill: '#0F172A' }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#FFFFFF',
                                borderColor: 'rgba(15, 23, 42, 0.12)',
                                borderRadius: '10px',
                                color: '#0F172A',
                                fontSize: '12px',
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="demandingPostingsCount" name="Openings requiring skill" fill="#1E293B" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="verifiedStudentsCount" name="Verified students" fill="#0E7C5B" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                )}

                {analyticsTab === 'COMPANIES' && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {data.topHiringCompanies.length === 0 ? (
                      <p className="text-sm text-ink-muted">No company hiring records yet.</p>
                    ) : (
                      data.topHiringCompanies.map((c) => (
                        <div key={c.companyName} className="rounded-xl border hairline bg-paper p-4 text-xs">
                          <div className="flex items-center gap-2 font-semibold text-ink">
                            <Building2 className="h-4 w-4 text-cobalt" />
                            <span className="truncate">{c.companyName}</span>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                            <div className="rounded-lg border hairline bg-paper-card py-2">
                              <p className="text-[10px] text-ink-muted">Open</p>
                              <p className="text-sm font-semibold text-ink">{c.publishedOpenings}</p>
                            </div>
                            <div className="rounded-lg border border-cobalt-border bg-cobalt-soft py-2">
                              <p className="text-[10px] text-cobalt">Apps</p>
                              <p className="text-sm font-semibold text-cobalt">{c.totalApplications}</p>
                            </div>
                            <div className="rounded-lg border border-signal-emerald-border bg-signal-emerald-soft py-2">
                              <p className="text-[10px] text-signal-emerald">Hired</p>
                              <p className="text-sm font-semibold text-signal-emerald">{c.selectedCount}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Right 4 cols: Interactive Click-to-Drilldown Campus Ledger */}
            <aside className="panel-surface divide-y hairline overflow-hidden rounded-xl lg:col-span-4">
              <div className="bg-paper-muted/60 px-5 py-3.5">
                <h2 className="text-xs font-semibold text-ink">Live placement ledger</h2>
                <p className="text-[11px] text-ink-muted">Click any metric row to inspect records</p>
              </div>

              {[
                {
                  kind: 'openings' as const,
                  label: 'Published openings',
                  val: data.publishedOpenings,
                  sub: `${data.jobCount} jobs · ${data.internshipCount} internships`,
                },
                {
                  kind: 'applications' as const,
                  label: 'Total applications',
                  val: data.totalApplications,
                  sub: `${data.appliedCount} awaiting review`,
                },
                {
                  kind: 'shortlisted' as const,
                  label: 'Shortlisted candidates',
                  val: data.shortlistedCount,
                  sub: `${data.upcomingDrivesCount} upcoming drives`,
                },
                {
                  kind: 'selected' as const,
                  label: 'Selected offers',
                  val: data.selectedCount,
                  sub: `${data.rejectedCount} rejected`,
                },
              ].map((row) => {
                const active = activeDrilldown === row.kind
                return (
                  <button
                    key={row.kind}
                    type="button"
                    onClick={() => openDrilldown(row.kind)}
                    aria-expanded={active}
                    className={cn(
                      'focus-ring flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors',
                      active ? 'bg-cobalt-soft/75' : 'hover:bg-paper'
                    )}
                  >
                    <div>
                      <p className="text-xs font-medium text-ink-secondary">{row.label}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{row.sub}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-semibold text-ink">
                        <NumberTicker value={row.val} />
                      </span>
                      <ArrowRight
                        className={cn(
                          'h-3.5 w-3.5 transition-transform',
                          active ? 'rotate-90 text-cobalt' : 'text-ink-muted'
                        )}
                      />
                    </div>
                  </button>
                )
              })}
            </aside>
          </div>

          {/* Drilldown Drawer */}
          {activeDrilldown && (
            <section className="panel-surface rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    {DRILLDOWN_TITLES[activeDrilldown]}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {activeDrilldown === 'applications'
                      ? 'Grouped by candidate stage across Applied, Shortlisted, Selected, and Rejected.'
                      : 'Live MySQL records matching this metric.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrilldown(null)}
                  className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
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
                  <p className="mt-4 text-sm text-ink-muted">No published openings found.</p>
                ) : (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {drilldownOpenings.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border hairline bg-paper px-4 py-3.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/opportunities/${p.id}`}
                              className="focus-ring font-semibold text-ink hover:text-cobalt"
                            >
                              {p.title}
                            </Link>
                            <PostingTypeLabel type={p.postingType} />
                          </div>
                          <p className="mt-0.5 text-ink-secondary">
                            {p.companyName} · {p.location}
                            {p.compensation ? ` · ${p.compensation}` : ''}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                            {p.applicantCount} applicant{p.applicantCount === 1 ? '' : 's'}
                            {p.applicationDeadline ? ` · Due ${formatDate(p.applicationDeadline)}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={broadcastingId === p.id}
                            onClick={() => handleBroadcast(p.id)}
                            className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-cobalt-border bg-cobalt-soft px-2.5 font-medium text-cobalt hover:bg-cobalt hover:text-white disabled:opacity-50"
                          >
                            <Megaphone className="h-3.5 w-3.5" />
                            {broadcastingId === p.id ? 'Sending...' : 'Notify eligible'}
                          </button>
                          <Link
                            to={`/opportunities/${p.id}`}
                            className="focus-ring inline-flex items-center gap-1 font-medium text-ink hover:text-cobalt"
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
                  <p className="mt-4 text-sm text-ink-muted">No applications submitted yet.</p>
                ) : (
                  <div className="mt-4 space-y-4">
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
                    />

                    {appStageTab === 'ALL' ? (
                      <div className="space-y-4">
                        {STAGE_ORDER.map((section) => {
                          const list = drilldownApps.filter((a) => a.status === section.status)
                          if (list.length === 0) return null
                          return (
                            <div key={section.status} className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${section.badgeClass}`}
                                >
                                  {section.title}
                                </span>
                                <span className="font-mono text-xs text-ink-muted tabular-nums">
                                  {list.length}
                                </span>
                              </div>
                              <div className="space-y-2">{list.map(renderAppRow)}</div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {drilldownApps.filter((a) => a.status === appStageTab).map(renderAppRow)}
                      </div>
                    )}
                  </div>
                )
              ) : drilldownApps.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">No records in this status yet.</p>
              ) : (
                <div className="mt-4 space-y-2">{drilldownApps.map(renderAppRow)}</div>
              )}
            </section>
          )}

          {/* Department-Wise Performance Ledger */}
          {deptRows.length > 0 && (
            <section className="panel-surface overflow-hidden rounded-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline px-6 py-4">
                <div>
                  <h2 className="text-base font-semibold text-ink">Department-wise placement matrix</h2>
                  <p className="text-xs text-ink-secondary">
                    Cohort conversion, academic standing, and ATS readiness grouped by branch
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportDeptCsv}
                  className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
                >
                  <Download className="h-3.5 w-3.5 text-cobalt" />
                  Export CSV
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b hairline bg-paper-muted text-ink-secondary">
                    <tr>
                      <th scope="col" className="px-6 py-3 font-medium">Department</th>
                      <th scope="col" className="px-3 py-3 text-right font-medium">Students</th>
                      <th scope="col" className="px-3 py-3 text-right font-medium">Applied</th>
                      <th scope="col" className="px-3 py-3 text-right font-medium">Shortlisted</th>
                      <th scope="col" className="px-3 py-3 text-right font-medium">Selected</th>
                      <th scope="col" className="px-3 py-3 text-right font-medium">Avg CGPA</th>
                      <th scope="col" className="px-3 py-3 text-right font-medium">Avg ATS</th>
                      <th scope="col" className="px-6 py-3 text-right font-medium">Top Offer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y hairline">
                    {deptRows.map((row) => (
                      <tr key={row.department} className="hover:bg-paper/70">
                        <td className="px-6 py-3 font-medium text-ink">{row.department}</td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">{row.totalStudents}</td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">{row.appliedStudents}</td>
                        <td className="px-3 py-3 text-right font-mono text-cobalt tabular-nums">{row.shortlistedCount}</td>
                        <td className="px-3 py-3 text-right font-mono text-signal-emerald tabular-nums">{row.selectedCount}</td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">{row.averageCgpa.toFixed(2)}</td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">{row.averageAtsScore.toFixed(1)}%</td>
                        <td className="px-6 py-3 text-right font-mono tabular-nums">{row.topCompensation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Bottom Asymmetric Governance Split: 7 cols Proctoring Audit + 5 cols Policy & Reminders */}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <section className="panel-surface rounded-xl p-6 lg:col-span-7">
              <div className="border-b hairline pb-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                  <h2 className="text-base font-semibold text-ink">Proctoring integrity &amp; audit log</h2>
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  Review flagged fullscreen, tab-switch, and camera events or grant manual verification overrides.
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {proctoringLogs.length === 0 ? (
                  <EmptyState
                    title="No skill test attempts recorded yet"
                    description="Proctored exam logs and snapshot proofs appear here."
                  />
                ) : (
                  proctoringLogs.slice(0, 10).map((log) => (
                    <div key={log.attemptId} className="rounded-xl border hairline bg-paper p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink">{log.studentName}</span>
                            <span className="rounded border hairline bg-paper-card px-2 py-0.5 text-[11px] font-medium text-ink">
                              {log.skillName}
                            </span>
                            <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                              {log.score}/{log.totalQuestions} ({log.percentage}%)
                            </span>
                            {log.violationCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded border border-signal-crimson-border bg-signal-crimson-soft px-2 py-0.5 text-[11px] font-medium text-signal-crimson">
                                {log.violationCount} flag{log.violationCount === 1 ? '' : 's'}
                              </span>
                            )}
                            {(log.passed || log.adminOverrideVerified) && (
                              <span className="inline-flex items-center gap-1 rounded border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 text-[11px] font-medium text-signal-emerald">
                                <ShieldCheck className="h-3 w-3" />
                                {log.adminOverrideVerified ? 'Override verified' : 'Passed'}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-ink-muted">
                            {log.studentEmail} · {formatDate(log.attemptedAt)}
                          </p>
                          {log.autoSubmittedReason && (
                            <p className="mt-1 text-xs font-medium text-signal-ochre">
                              Auto-submit: {log.autoSubmittedReason}
                            </p>
                          )}

                          {log.proctoringEvents.length > 0 && (
                            <div className="mt-2.5 space-y-2">
                              <div className="flex flex-wrap gap-1.5">
                                {log.proctoringEvents.map((ev, i) => (
                                  <span
                                    key={`${log.attemptId}-ev-${i}`}
                                    className="rounded border hairline bg-paper-card px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                                  >
                                    {ev.eventType} · {new Date(ev.timestamp).toLocaleTimeString()}
                                  </span>
                                ))}
                              </div>

                              {log.proctoringEvents.some((ev) => ev.snapshotDataUrl) && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {log.proctoringEvents
                                    .filter((ev) => ev.snapshotDataUrl)
                                    .map((ev, sIdx) => (
                                      <button
                                        key={`${log.attemptId}-snap-${sIdx}`}
                                        type="button"
                                        onClick={() =>
                                          setProofPreview({
                                            title: `${log.studentName} · ${ev.eventType}`,
                                            image: ev.snapshotDataUrl!,
                                          })
                                        }
                                        className="focus-ring overflow-hidden rounded-lg border border-signal-crimson-border bg-paper-card text-left hover:opacity-90"
                                      >
                                        <img
                                          src={ev.snapshotDataUrl!}
                                          alt={`${ev.eventType} proof`}
                                          className="h-16 w-28 object-cover"
                                        />
                                        <div className="bg-signal-crimson-soft px-2 py-0.5 font-mono text-[9px] font-semibold text-signal-crimson">
                                          {ev.eventType}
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
                                setBroadcastMsg(`Granted manual override for ${log.studentName} (${log.skillName}).`)
                                await load()
                              } finally {
                                setOverridingAttemptId(null)
                              }
                            }}
                            className="focus-ring inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-cobalt px-3 text-xs font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {overridingAttemptId === log.attemptId ? 'Verifying...' : 'Override & verify'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <aside className="space-y-6 lg:col-span-5">
              {/* Offer Policy Governance */}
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
                className="panel-surface space-y-4 rounded-xl p-6"
              >
                <div className="flex items-center gap-2 border-b hairline pb-3">
                  <SlidersHorizontal className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                  <h2 className="text-base font-semibold text-ink">Campus offer policy</h2>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border hairline bg-paper p-3 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={policyDraft.lockAfterSelection}
                    onChange={(e) =>
                      setPolicyDraft((p) => ({ ...p, lockAfterSelection: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded accent-cobalt"
                  />
                  <span>
                    Lock standard job applications after selection (allows Dream / CTC upgrades only)
                  </span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-ink">Max core offers</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={policyDraft.maxCoreOffers}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, maxCoreOffers: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-lg border hairline bg-paper px-3 text-xs text-ink tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink">Max dream offers</label>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={policyDraft.maxDreamOffers}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, maxDreamOffers: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-lg border hairline bg-paper px-3 text-xs text-ink tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink">Dream CTC (LPA)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={1}
                      value={policyDraft.dreamCtcThresholdLpa}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, dreamCtcThresholdLpa: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-lg border hairline bg-paper px-3 text-xs text-ink tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink">Upgrade multiplier</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      value={policyDraft.upgradeMultiplier}
                      onChange={(e) =>
                        setPolicyDraft((p) => ({ ...p, upgradeMultiplier: Number(e.target.value) }))
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-lg border hairline bg-paper px-3 text-xs text-ink tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPolicy}
                  className="focus-ring inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-obsidian text-xs font-medium text-white hover:bg-obsidian-muted disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {savingPolicy ? 'Saving policy...' : 'Save policy rules'}
                </button>
              </form>

              {/* <48h Drive & Deadline Reminders */}
              <div className="panel-surface space-y-3 rounded-xl p-6">
                <div className="flex items-center gap-2">
                  <BellRing className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                  <h2 className="text-base font-semibold text-ink">&lt;48h drive &amp; deadline sweep</h2>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Dispatch reminders to eligible unapplied students for upcoming drives and closing postings.
                </p>
                <button
                  type="button"
                  disabled={sendingReminders}
                  onClick={async () => {
                    setSendingReminders(true)
                    try {
                      const res = await adminApi.sendDriveReminders()
                      setReminderResult(res)
                      setBroadcastMsg(`Sent ${res.notificationsSent} automated drive/deadline reminder(s).`)
                    } finally {
                      setSendingReminders(false)
                    }
                  }}
                  className="focus-ring inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-cobalt text-xs font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {sendingReminders ? 'Dispatching...' : 'Dispatch <48h reminders'}
                </button>

                {reminderResult && (
                  <div className="rounded-lg border border-cobalt-border bg-cobalt-soft/50 p-3 text-xs">
                    <p className="font-semibold text-cobalt">
                      {reminderResult.upcomingDrivesCount} drive(s) · {reminderResult.closingPostingsCount} closing · {reminderResult.notificationsSent} sent
                    </p>
                    <pre className="mt-2 whitespace-pre-wrap rounded border hairline bg-paper-card p-2.5 font-mono text-[11px] text-ink">
                      {reminderResult.digestMessage}
                    </pre>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}

      <MorphingDialog
        open={proofPreview !== null}
        onClose={() => setProofPreview(null)}
        title={proofPreview?.title ?? 'Proctoring snapshot'}
        maxWidth="max-w-lg"
      >
        {proofPreview && (
          <div className="rounded-xl bg-obsidian p-3">
            <img
              src={proofPreview.image}
              alt={proofPreview.title}
              className="w-full rounded-lg object-contain"
            />
          </div>
        )}
      </MorphingDialog>
    </WorkspaceShell>
  )
}
