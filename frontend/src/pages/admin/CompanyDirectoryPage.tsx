import React, { useCallback, useEffect, useState } from 'react'
import {
  Award,
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MapPin,
  MessageSquarePlus,
  Send,
  Sparkles,
} from 'lucide-react'
import { companyApi } from '@/api/endpoints'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { AnimatedTabs } from '@/components/ui/AnimatedTabs'
import { InViewFade } from '@/components/ui/InViewFade'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { formatDateTime } from '@/lib/utils'
import type { AlumniInsightDto, CompanyProfileDto } from '@/types/api'

export function CompanyDirectoryPage() {
  const { user } = useAuth()
  const [companies, setCompanies] = useState<CompanyProfileDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [openRecruiterId, setOpenRecruiterId] = useState<number | null>(null)
  const [insightsByRecruiter, setInsightsByRecruiter] = useState<Record<number, AlumniInsightDto[]>>({})
  const [loadingInsightsId, setLoadingInsightsId] = useState<number | null>(null)
  const [insightFilter, setInsightFilter] = useState('ALL')

  const [currentRole, setCurrentRole] = useState('Software Engineer')
  const [graduationYear, setGraduationYear] = useState('2025')
  const [insightType, setInsightType] = useState('INTERVIEW_EXPERIENCE')
  const [roundDetails, setRoundDetails] = useState('')
  const [resumeTips, setResumeTips] = useState('')
  const [referralAvailable, setReferralAvailable] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await companyApi.list()
      setCompanies(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load company directory')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const toggleInsights = async (recruiterId: number) => {
    if (openRecruiterId === recruiterId) {
      setOpenRecruiterId(null)
      return
    }
    setOpenRecruiterId(recruiterId)
    setInsightFilter('ALL')
    if (!insightsByRecruiter[recruiterId]) {
      setLoadingInsightsId(recruiterId)
      try {
        const list = await companyApi.listInsights(recruiterId)
        setInsightsByRecruiter((prev) => ({ ...prev, [recruiterId]: list }))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load alumni insights')
      } finally {
        setLoadingInsightsId(null)
      }
    }
  }

  const handleSubmitInsight = async (e: React.FormEvent, recruiterId: number, companyName: string) => {
    e.preventDefault()
    if (!roundDetails.trim()) return
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      const created = await companyApi.createInsight(recruiterId, {
        graduationYear: graduationYear ? Number(graduationYear) : null,
        currentRole: currentRole.trim() || 'Placed Senior / Alumni',
        insightType,
        roundDetails: roundDetails.trim(),
        resumeTips: resumeTips.trim() || null,
        referralAvailable,
      })
      setInsightsByRecruiter((prev) => ({
        ...prev,
        [recruiterId]: [created, ...(prev[recruiterId] ?? [])],
      }))
      setRoundDetails('')
      setResumeTips('')
      setReferralAvailable(false)
      setNotice(`Shared insight & mentorship note for ${companyName}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit alumni insight')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell
      title="Company directory & Alumni network"
      subtitle="Partner organizations, active campus roles, and verified senior interview experiences, resume tips & referrals."
    >
      {loading ? (
        <LoadingState label="Loading partner companies" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : companies.length === 0 ? (
        <EmptyState
          title="No companies listed yet"
          description="Companies appear here once recruiters complete their organization profiles."
        />
      ) : (
        <div className="space-y-4">
          {notice && <SuccessBanner message={notice} />}
          <div className="grid gap-4 md:grid-cols-2">
            {companies.map((company, idx) => {
              const isOpen = openRecruiterId === company.recruiterId
              const insights = insightsByRecruiter[company.recruiterId] ?? []
              const visibleInsights =
                insightFilter === 'ALL'
                  ? insights
                  : insightFilter === 'REFERRAL'
                  ? insights.filter((i) => i.referralAvailable)
                  : insights.filter((i) => i.insightType === insightFilter)

              return (
                <InViewFade key={company.recruiterId} delay={Math.min(idx, 5) * 0.04} className={isOpen ? 'md:col-span-2' : ''}>
                  <SpotlightCard className="h-full p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-saffron-deep" strokeWidth={1.5} />
                          <h2 className="text-lg font-medium text-navy">{company.companyName}</h2>
                        </div>
                        <p className="mt-1 text-xs text-navy-secondary">
                          {company.industry || 'Technology'}
                          {company.location ? ` · ${company.location}` : ''}
                        </p>
                      </div>

                      <span className="rounded-lg border border-teal-border bg-teal-soft px-2.5 py-1 font-mono text-xs font-medium text-teal tabular-nums">
                        {company.publishedOpeningsCount}{' '}
                        {company.publishedOpeningsCount === 1 ? 'opening' : 'openings'}
                      </span>
                    </div>

                    {company.description && (
                      <p className="mt-3 text-sm leading-relaxed text-navy-secondary">
                        {company.description}
                      </p>
                    )}

                    <div className="mt-4 border-t hairline pt-3">
                      <p className="text-xs font-medium text-navy-muted">Published roles</p>
                      {company.activeRoles.length === 0 ? (
                        <p className="mt-1 text-xs text-navy-muted">No active openings right now</p>
                      ) : (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {company.activeRoles.map((roleTitle, i) => (
                            <span
                              key={`${company.recruiterId}-${i}`}
                              className="rounded-lg border hairline bg-surface-canvas px-2 py-0.5 text-xs text-navy"
                            >
                              {roleTitle}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-navy-muted">
                      <div className="flex flex-wrap items-center gap-4">
                        {company.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
                            {company.location}
                          </span>
                        )}
                        {company.website && (
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noreferrer"
                            className="focus-ring inline-flex items-center gap-1 font-medium text-teal hover:underline"
                          >
                            Website
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                          </a>
                        )}
                        {company.contactEmail && <span>{company.contactEmail}</span>}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleInsights(company.recruiterId)}
                        className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-3.5 text-xs font-medium text-saffron-deep transition-colors hover:bg-saffron/20"
                      >
                        <Award className="h-3.5 w-3.5" />
                        Alumni Insights &amp; Referrals
                        {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    {isOpen && (
                      <div className="mt-5 space-y-5 border-t hairline pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <AnimatedTabs
                            layoutGroupId={`company-insights-${company.recruiterId}`}
                            value={insightFilter}
                            onChange={setInsightFilter}
                            tabs={[
                              { value: 'ALL', label: `All (${insights.length})` },
                              { value: 'INTERVIEW_EXPERIENCE', label: 'Interview Rounds' },
                              { value: 'RESUME_TIP', label: 'Resume Tips' },
                              { value: 'REFERRAL', label: 'Referral Mentors' },
                            ]}
                          />
                        </div>

                        {loadingInsightsId === company.recruiterId ? (
                          <LoadingState label="Loading alumni mentorship notes" />
                        ) : visibleInsights.length === 0 ? (
                          <p className="rounded-2xl border hairline bg-surface-canvas p-4 text-xs text-navy-muted">
                            No alumni insights match this filter yet.
                          </p>
                        ) : (
                          <div className="grid gap-3 md:grid-cols-2">
                            {visibleInsights.map((item) => (
                              <div key={item.id} className="rounded-2xl border hairline bg-surface-canvas p-4">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-semibold text-navy">{item.authorName}</p>
                                    <p className="text-[11px] text-navy-secondary">
                                      {item.currentRole}
                                      {item.graduationYear ? ` · Batch ${item.graduationYear}` : ''}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {item.referralAvailable && (
                                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                        Referral Open
                                      </span>
                                    )}
                                    <span className="rounded-full border hairline bg-surface-card px-2 py-0.5 text-[10px] font-medium text-navy-muted">
                                      {item.insightType.replace(/_/g, ' ')}
                                    </span>
                                  </div>
                                </div>
                                <p className="mt-2.5 text-xs leading-relaxed text-navy-secondary">
                                  {item.roundDetails}
                                </p>
                                {item.resumeTips && (
                                  <p className="mt-2 rounded-xl border border-teal-border bg-teal-soft/45 px-3 py-2 text-[11px] text-teal">
                                    <Sparkles className="mr-1 inline h-3 w-3" />
                                    <strong>Prep / Resume tip:</strong> {item.resumeTips}
                                  </p>
                                )}
                                <p className="mt-2 font-mono text-[10px] text-navy-muted">
                                  Posted {formatDateTime(item.createdAt)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {user && (
                          <form
                            onSubmit={(e) => handleSubmitInsight(e, company.recruiterId, company.companyName)}
                            className="rounded-2xl border hairline bg-surface-canvas p-4"
                          >
                            <div className="flex items-center gap-2 text-xs font-semibold text-navy">
                              <MessageSquarePlus className="h-4 w-4 text-teal" />
                              Contribute senior interview experience, resume tip, or domain Q&amp;A
                            </div>
                            <div className="mt-3 grid gap-3 sm:grid-cols-3">
                              <input
                                type="text"
                                required
                                value={currentRole}
                                onChange={(e) => setCurrentRole(e.target.value)}
                                placeholder="Your role (e.g. SDE-1 / Intern)"
                                className="focus-ring h-9 rounded-xl border hairline bg-surface-card px-3 text-xs text-navy"
                              />
                              <input
                                type="number"
                                min={2015}
                                max={2030}
                                value={graduationYear}
                                onChange={(e) => setGraduationYear(e.target.value)}
                                placeholder="Batch year"
                                className="focus-ring h-9 rounded-xl border hairline bg-surface-card px-3 text-xs text-navy tabular-nums"
                              />
                              <select
                                value={insightType}
                                onChange={(e) => setInsightType(e.target.value)}
                                className="focus-ring h-9 rounded-xl border hairline bg-surface-card px-3 text-xs text-navy"
                              >
                                <option value="INTERVIEW_EXPERIENCE">Interview Experience</option>
                                <option value="RESUME_TIP">Resume &amp; Prep Tip</option>
                                <option value="DOMAIN_QA">Domain Q&amp;A / Referral</option>
                              </select>
                            </div>
                            <textarea
                              rows={2}
                              required
                              value={roundDetails}
                              onChange={(e) => setRoundDetails(e.target.value)}
                              placeholder="Share rounds, coding topics, system design focus, or mentorship advice..."
                              className="focus-ring mt-2.5 w-full rounded-xl border hairline bg-surface-card p-3 text-xs text-navy"
                            />
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-1 flex-wrap items-center gap-3">
                                <input
                                  type="text"
                                  value={resumeTips}
                                  onChange={(e) => setResumeTips(e.target.value)}
                                  placeholder="Quick resume highlight tip (optional)"
                                  className="focus-ring h-9 min-w-[220px] flex-1 rounded-xl border hairline bg-surface-card px-3 text-xs text-navy"
                                />
                                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-navy">
                                  <input
                                    type="checkbox"
                                    checked={referralAvailable}
                                    onChange={(e) => setReferralAvailable(e.target.checked)}
                                    className="rounded border hairline text-teal focus:ring-teal"
                                  />
                                  Open for referrals
                                </label>
                              </div>
                              <ShimmerButton type="submit" disabled={submitting} className="h-9 px-4 text-xs">
                                <Send className="h-3.5 w-3.5" />
                                {submitting ? 'Sharing...' : 'Post insight'}
                              </ShimmerButton>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </SpotlightCard>
                </InViewFade>
              )
            })}
          </div>
        </div>
      )}
    </AppShell>
  )
}
