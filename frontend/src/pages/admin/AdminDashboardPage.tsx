import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Briefcase, CheckCircle2, FileCheck2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { adminApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { InViewFade } from '@/components/ui/InViewFade'
import { MetricStatCard } from '@/components/ui/MetricStatCard'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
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
          className="focus-ring inline-flex h-9 items-center rounded-xl border hairline bg-surface-card px-3.5 text-sm font-medium text-navy hover:bg-surface-muted"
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
          <InViewFade>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricStatCard
                label="Published openings"
                value={data.publishedOpenings}
                caption={`${data.jobCount} ${data.jobCount === 1 ? 'job' : 'jobs'} · ${data.internshipCount} ${
                  data.internshipCount === 1 ? 'internship' : 'internships'
                }`}
                icon={Briefcase}
                accent="navy"
              />
              <MetricStatCard
                label="Total applications"
                value={data.totalApplications}
                caption={`${data.appliedCount} awaiting review`}
                icon={FileCheck2}
                accent="saffron"
              />
              <MetricStatCard
                label="Shortlisted"
                value={data.shortlistedCount}
                caption={`${data.upcomingDrivesCount} upcoming drives`}
                icon={CheckCircle2}
                accent="teal"
              />
              <MetricStatCard
                label="Selected"
                value={data.selectedCount}
                caption={`${data.rejectedCount} rejected`}
                icon={Award}
                accent="navy"
              />
            </div>
          </InViewFade>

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
        </div>
      )}
    </AppShell>
  )
}
