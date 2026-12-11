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
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { AnimatedTabs } from '@/components/ui/MotionPrimitives'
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
    <WorkspaceShell
      title="Company directory & alumni network"
      subtitle="Partner organizations, active campus openings, and senior interview notes & referrals."
    >
      {loading ? (
        <LoadingState label="Loading partner companies" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : companies.length === 0 ? (
        <EmptyState
          title="No companies listed yet"
          description="Companies appear once recruiters complete their organization profiles."
        />
      ) : (
        <div className="space-y-4">
          {notice && <SuccessBanner message={notice} />}

          <div className="panel-surface divide-y hairline overflow-hidden rounded-xl">
            {companies.map((company) => {
              const isOpen = openRecruiterId === company.recruiterId
              const insights = insightsByRecruiter[company.recruiterId] ?? []
              const visibleInsights =
                insightFilter === 'ALL'
                  ? insights
                  : insightFilter === 'REFERRAL'
                  ? insights.filter((i) => i.referralAvailable)
                  : insights.filter((i) => i.insightType === insightFilter)

              return (
                <div key={company.recruiterId} className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Building2 className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                        <h2 className="font-display text-base font-bold text-ink">{company.companyName}</h2>
                        <span className="rounded-md border border-cobalt-border bg-cobalt-soft px-2 py-0.5 font-mono text-[11px] font-medium text-cobalt tabular-nums">
                          {company.publishedOpeningsCount}{' '}
                          {company.publishedOpeningsCount === 1 ? 'opening' : 'openings'}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                        <span>{company.industry || 'Technology'}</span>
                        {company.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                            {company.location}
                          </span>
                        )}
                        {company.website && (
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noreferrer"
                            className="focus-ring inline-flex items-center gap-1 font-medium text-cobalt hover:underline"
                          >
                            Website
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                          </a>
                        )}
                        {company.contactEmail && (
                          <span className="font-mono text-[11px] text-ink-muted">{company.contactEmail}</span>
                        )}
                      </div>

                      {company.description && (
                        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-ink-secondary">
                          {company.description}
                        </p>
                      )}

                      {company.activeRoles.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {company.activeRoles.map((roleTitle, i) => (
                            <span
                              key={`${company.recruiterId}-${i}`}
                              className="rounded-md border hairline bg-paper px-2.5 py-0.5 text-xs text-ink"
                            >
                              {roleTitle}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleInsights(company.recruiterId)}
                      className="focus-ring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border hairline bg-paper px-3.5 text-xs font-medium text-ink hover:bg-paper-muted"
                    >
                      <Award className="h-3.5 w-3.5 text-cobalt" strokeWidth={1.6} />
                      Alumni insights &amp; referrals
                      {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="mt-5 space-y-5 border-t hairline pt-5">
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

                      {loadingInsightsId === company.recruiterId ? (
                        <LoadingState label="Loading alumni mentorship notes" />
                      ) : visibleInsights.length === 0 ? (
                        <p className="rounded-xl border hairline bg-paper p-4 text-xs text-ink-muted">
                          No alumni insights match this filter yet.
                        </p>
                      ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                          {visibleInsights.map((item) => (
                            <div key={item.id} className="rounded-xl border hairline bg-paper p-4">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-semibold text-ink">{item.authorName}</p>
                                  <p className="text-xs text-ink-secondary">
                                    {item.currentRole}
                                    {item.graduationYear ? ` · Batch ${item.graduationYear}` : ''}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {item.referralAvailable && (
                                    <span className="rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 text-[11px] font-medium text-signal-emerald">
                                      Referral open
                                    </span>
                                  )}
                                  <span className="rounded-md border hairline bg-paper-card px-2 py-0.5 text-[11px] text-ink-muted">
                                    {item.insightType.replace(/_/g, ' ')}
                                  </span>
                                </div>
                              </div>
                              <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                                {item.roundDetails}
                              </p>
                              {item.resumeTips && (
                                <p className="mt-2 rounded-lg border border-cobalt-border bg-cobalt-soft px-3 py-2 text-xs text-ink">
                                  <Sparkles className="mr-1 inline h-3 w-3 text-cobalt" />
                                  <strong>Resume tip:</strong> {item.resumeTips}
                                </p>
                              )}
                              <p className="mt-2 font-mono text-[10px] text-ink-muted tabular-nums">
                                Posted {formatDateTime(item.createdAt)}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {user && (
                        <form
                          onSubmit={(e) => handleSubmitInsight(e, company.recruiterId, company.companyName)}
                          className="rounded-xl border hairline bg-paper p-4"
                        >
                          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                            <MessageSquarePlus className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                            Share senior interview experience, resume tip, or referral availability
                          </div>
                          <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            <input
                              type="text"
                              required
                              value={currentRole}
                              onChange={(e) => setCurrentRole(e.target.value)}
                              placeholder="Your role (e.g. SDE-1)"
                              className="focus-ring h-9 rounded-lg border hairline bg-paper-card px-3 text-xs text-ink"
                            />
                            <input
                              type="number"
                              min={2015}
                              max={2030}
                              value={graduationYear}
                              onChange={(e) => setGraduationYear(e.target.value)}
                              placeholder="Batch year"
                              className="focus-ring h-9 rounded-lg border hairline bg-paper-card px-3 text-xs text-ink tabular-nums"
                            />
                            <select
                              value={insightType}
                              onChange={(e) => setInsightType(e.target.value)}
                              className="focus-ring h-9 rounded-lg border hairline bg-paper-card px-3 text-xs text-ink"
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
                            placeholder="Share interview rounds, technical topics, or mentorship notes"
                            className="focus-ring mt-2.5 w-full rounded-lg border hairline bg-paper-card p-3 text-xs text-ink"
                          />
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-1 flex-wrap items-center gap-3">
                              <input
                                type="text"
                                value={resumeTips}
                                onChange={(e) => setResumeTips(e.target.value)}
                                placeholder="Quick resume highlight tip (optional)"
                                className="focus-ring h-9 min-w-[220px] flex-1 rounded-lg border hairline bg-paper-card px-3 text-xs text-ink"
                              />
                              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink">
                                <input
                                  type="checkbox"
                                  checked={referralAvailable}
                                  onChange={(e) => setReferralAvailable(e.target.checked)}
                                  className="rounded border hairline text-cobalt focus:ring-cobalt"
                                />
                                Open for referrals
                              </label>
                            </div>
                            <button
                              type="submit"
                              disabled={submitting}
                              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
                            >
                              <Send className="h-3.5 w-3.5" />
                              {submitting ? 'Sharing...' : 'Post insight'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </WorkspaceShell>
  )
}
