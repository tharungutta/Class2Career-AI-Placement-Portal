import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { adminApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import type { AdminDashboardDto } from '@/types/api'

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminApi.dashboard()
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load placement metrics')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <AppShell
      title="Placement overview"
      subtitle="Live campus hiring pipeline metrics and missing skills aggregated once per application."
      actions={
        <Link
          to="/companies"
          className="focus-ring inline-flex h-9 items-center rounded-lg border hairline bg-surface-card px-3.5 text-sm font-medium text-navy hover:bg-surface-muted"
        >
          Company directory
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Computing placement cell metrics" />
      ) : error || !data ? (
        <ErrorBanner message={error || 'Metrics unavailable'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Published openings</p>
              <p className="mt-2 font-mono text-3xl font-medium text-navy tabular-nums">
                {data.publishedOpenings}
              </p>
              <p className="mt-1 font-mono text-xs text-navy-secondary tabular-nums">
                {data.jobCount} {data.jobCount === 1 ? 'job' : 'jobs'} · {data.internshipCount}{' '}
                {data.internshipCount === 1 ? 'internship' : 'internships'}
              </p>
            </div>
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Total applications</p>
              <p className="mt-2 font-mono text-3xl font-medium text-navy tabular-nums">
                {data.totalApplications}
              </p>
              <p className="mt-1 font-mono text-xs text-navy-secondary tabular-nums">
                {data.appliedCount} awaiting review
              </p>
            </div>
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Shortlisted</p>
              <p className="mt-2 font-mono text-3xl font-medium text-teal tabular-nums">
                {data.shortlistedCount}
              </p>
              <p className="mt-1 font-mono text-xs text-navy-secondary tabular-nums">
                {data.upcomingDrivesCount} upcoming drives
              </p>
            </div>
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Selected</p>
              <p className="mt-2 font-mono text-3xl font-medium text-navy tabular-nums">
                {data.selectedCount}
              </p>
              <p className="mt-1 font-mono text-xs text-navy-secondary tabular-nums">
                {data.rejectedCount} rejected
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border hairline bg-surface-card p-6 lg:col-span-8">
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
            </section>

            <section className="rounded-2xl border hairline bg-surface-card p-6 lg:col-span-4">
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
                      <span className="font-mono text-sm font-medium text-navy tabular-nums">
                        {item.missingApplicationCount}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  )
}
