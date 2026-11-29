import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Megaphone,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
  ApplicationStatus,
  DepartmentReportRowDto,
  PostingSummaryDto,
} from '@/types/api'

type DrilldownKind = 'openings' | 'applications' | 'shortlisted' | 'selected' | null
type AppStageTab = 'ALL' | ApplicationStatus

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

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardDto | null>(null)
  const [deptRows, setDeptRows] = useState<DepartmentReportRowDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [broadcastMsg, setBroadcastMsg] = useState<string | null>(null)
  const [broadcastingId, setBroadcastingId] = useState<number | null>(null)

  const [activeDrilldown, setActiveDrilldown] = useState<DrilldownKind>(null)
  const [appStageTab, setAppStageTab] = useState<AppStageTab>('ALL')
  const [drilldownLoading, setDrilldownLoading] = useState(false)
  const [drilldownOpenings, setDrilldownOpenings] = useState<PostingSummaryDto[]>([])
  const [drilldownApps, setDrilldownApps] = useState<AdminApplicationRecordDto[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [res, dept] = await Promise.all([
        adminApi.dashboard(),
        adminApi.departmentReport().catch(() => []),
      ])
      setData(res)
      setDeptRows(dept)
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

  return (
    <AppShell
      title="Placement overview"
      subtitle="Live campus hiring pipeline metrics and skill-gap insights."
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

          <InViewFade delay={0.08}>
            <div className="grid gap-6 lg:grid-cols-12">
              <SpotlightCard className="p-6 lg:col-span-8">
                <div className="border-b hairline pb-4">
                  <h2 className="text-base font-medium text-navy">
                    Common missing skills across applications
                  </h2>
                  <p className="mt-1 text-xs text-navy-secondary">
                    Each missing skill is counted once per application to published openings.
                  </p>
                </div>

                {data.commonMissingSkills.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="No missing skill gaps recorded yet"
                      description="Skill-gap counts appear here once students apply to published openings."
                    />
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.commonMissingSkills}
                        layout="vertical"
                        margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 27, 45, 0.08)" horizontal={false} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: '#66758B' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="skillName"
                          width={120}
                          tick={{ fontSize: 12, fill: '#0F1B2D' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(15, 27, 45, 0.04)' }}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: 'rgba(15, 27, 45, 0.12)',
                            borderRadius: '10px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey="missingApplicationCount"
                          name="Applications missing skill"
                          fill="#0F766E"
                          radius={[0, 6, 6, 0]}
                          barSize={20}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </SpotlightCard>

              <SpotlightCard className="p-6 lg:col-span-4">
                <h2 className="text-base font-medium text-navy">Ranked skill-gap table</h2>
                <p className="mt-1 text-xs text-navy-secondary">
                  Use this list to plan campus workshops.
                </p>

                {data.commonMissingSkills.length === 0 ? (
                  <p className="mt-6 text-sm text-navy-muted">No gaps recorded yet.</p>
                ) : (
                  <ul className="mt-4 divide-y hairline">
                    {data.commonMissingSkills.map((item) => (
                      <li
                        key={item.skillId}
                        className="flex items-center justify-between py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-medium text-navy">{item.skillName}</p>
                          <p className="text-xs text-navy-muted">{item.category}</p>
                        </div>
                        <span className="rounded-full border border-saffron-border bg-saffron-soft px-2.5 py-0.5 font-mono text-xs font-medium text-saffron-deep tabular-nums">
                          {item.missingApplicationCount}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </SpotlightCard>
            </div>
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
                      <th className="py-2.5 pr-4">Department</th>
                      <th className="px-3 py-2.5 text-right">Students</th>
                      <th className="px-3 py-2.5 text-right">Applied</th>
                      <th className="px-3 py-2.5 text-right">Shortlisted</th>
                      <th className="px-3 py-2.5 text-right">Selected</th>
                      <th className="px-3 py-2.5 text-right">Avg CGPA</th>
                      <th className="px-3 py-2.5 text-right">Avg ATS</th>
                      <th className="pl-3 py-2.5 text-right">Top Offer</th>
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
        </div>
      )}
    </AppShell>
  )
}
