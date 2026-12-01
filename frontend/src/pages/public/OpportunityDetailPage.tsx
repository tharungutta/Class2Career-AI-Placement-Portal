import React, { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileSearch,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { policyApi, postingApi, studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { AnimatedRoadmapList } from '@/components/ui/AnimatedRoadmapList'
import { ApplicationStatusTracker } from '@/components/ui/ApplicationStatusTracker'
import { ApplicationSuccessOverlay } from '@/components/ui/ApplicationSuccessOverlay'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { EligibilityBadge, PostingStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { buildPostingDeadlineGoogleUrl, downloadPostingDeadlineIcs } from '@/lib/calendar'
import { cn, formatDate } from '@/lib/utils'
import type { PostingDetailDto, StudentPolicyStatusDto, StudentProfileDto } from '@/types/api'

export function OpportunityDetailPage() {
  const { id } = useParams()
  const postingId = Number(id)
  const { user } = useAuth()
  const [detail, setDetail] = useState<PostingDetailDto | null>(null)
  const [studentProfile, setStudentProfile] = useState<StudentProfileDto | null>(null)
  const [policyStatus, setPolicyStatus] = useState<StudentPolicyStatusDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [coverNote, setCoverNote] = useState('')
  const [applying, setApplying] = useState(false)
  const [showAppliedAnimation, setShowAppliedAnimation] = useState(false)
  const [aiRoadmapOpen, setAiRoadmapOpen] = useState(false)
  const [updatingResourceId, setUpdatingResourceId] = useState<number | null>(null)
  const [showResumePreview, setShowResumePreview] = useState(false)

  const loadDetail = useCallback(async () => {
    if (!Number.isFinite(postingId)) {
      setError('Invalid opportunity ID')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [data, profileData, policyData] = await Promise.all([
        postingApi.detail(postingId),
        user?.role === 'STUDENT' ? studentApi.getProfile().catch(() => null) : Promise.resolve(null),
        user?.role === 'STUDENT' ? policyApi.myStatus().catch(() => null) : Promise.resolve(null),
      ])
      setDetail(data)
      setStudentProfile(profileData)
      setPolicyStatus(policyData)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load opportunity details')
    } finally {
      setLoading(false)
    }
  }, [postingId, user?.role])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleToggleRoadmap = async (skillId: number, resourceId: number, completed: boolean) => {
    if (!detail) return
    setUpdatingResourceId(resourceId)
    setActionError(null)
    try {
      const updatedRoadmap = await studentApi.updateRoadmapProgress({
        postingId: detail.id,
        skillId,
        learningResourceId: resourceId,
        completed,
      })
      setDetail((prev) => (prev ? { ...prev, roadmap: updatedRoadmap } : prev))
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not save roadmap task')
    } finally {
      setUpdatingResourceId(null)
    }
  }

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!detail) return
    setApplying(true)
    setActionError(null)
    setActionMessage(null)
    try {
      const app = await postingApi.apply(detail.id, coverNote)
      setDetail((prev) => (prev ? { ...prev, alreadyApplied: true, myApplication: app } : prev))
      setActionMessage('Application submitted and recorded in your timeline.')
      setShowAppliedAnimation(true)
      setCoverNote('')
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not submit application')
    } finally {
      setApplying(false)
    }
  }

  return (
    <AppShell
      title={detail ? detail.title : 'Opportunity details'}
      subtitle={detail ? `${detail.companyName} · ${detail.location}` : undefined}
      actions={
        <Link
          to="/opportunities"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3 text-sm font-medium text-navy hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          All opportunities
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading skill match and roadmap" />
      ) : error || !detail ? (
        <ErrorBanner message={error || 'Opening not found'} onRetry={loadDetail} />
      ) : (
        <div className="space-y-6">
          {actionMessage && <SuccessBanner message={actionMessage} />}
          {actionError && <ErrorBanner message={actionError} />}

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <SpotlightCard className="relative p-6">
                <BorderBeam duration={10} />
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                  <h2 className="text-base font-medium text-navy">Skill-match breakdown</h2>
                  {user?.role === 'STUDENT' && (
                    <Link
                      to="/student/profile"
                      className="focus-ring rounded px-2 py-1 text-xs font-medium text-teal hover:bg-teal-soft/60"
                    >
                      Update profile skills
                    </Link>
                  )}
                </div>

                {detail.skillMatch ? (
                  <div className="mt-5 flex flex-col items-center text-center">
                    <AnimatedCircularProgressBar
                      value={detail.skillMatch.matchPercentage}
                      matchedCount={detail.skillMatch.matchedCount}
                      requiredCount={detail.skillMatch.requiredCount}
                    />
                    <p className="mt-3 text-sm text-navy-secondary">
                      {detail.skillMatch.explanation}
                    </p>

                    {!detail.skillMatch.noRequiredSkills && (
                      <div className="mt-5 w-full space-y-3 text-left">
                        <div>
                          <p className="text-xs font-medium text-navy-secondary">
                            Matched from your profile
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {detail.skillMatch.matchedSkills.length === 0 ? (
                              <span className="text-xs text-navy-muted">None yet</span>
                            ) : (
                              detail.skillMatch.matchedSkills.map((s) => (
                                <span
                                  key={s.id}
                                  className="inline-flex items-center gap-1 rounded-lg border border-teal-border bg-teal-soft px-2 py-0.5 text-xs font-medium text-teal"
                                >
                                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                                  {s.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-navy-secondary">
                            Missing skills
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {detail.skillMatch.missingSkills.length === 0 ? (
                              <span className="text-xs text-teal">None</span>
                            ) : (
                              detail.skillMatch.missingSkills.map((s) => (
                                <span
                                  key={s.id}
                                  className="inline-flex items-center gap-1 rounded-lg border border-saffron-border bg-saffron-soft px-2 py-0.5 text-xs font-medium text-saffron-deep"
                                >
                                  {s.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <p className="text-sm text-navy-secondary">
                      Required skills for this opening:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {detail.requiredSkills.length === 0 ? (
                        <span className="text-xs text-navy-muted">No required skills specified.</span>
                      ) : (
                        detail.requiredSkills.map((s) => (
                          <span
                            key={s.id}
                            className="rounded-lg border hairline bg-surface-canvas px-2.5 py-1 text-xs font-medium text-navy"
                          >
                            {s.name}
                          </span>
                        ))
                      )}
                    </div>
                    {!user && (
                      <Link
                        to="/login"
                        className="focus-ring inline-flex h-9 items-center rounded-xl bg-teal px-4 text-xs font-medium text-white hover:bg-teal-hover"
                      >
                        Sign in as a student to compute your match
                      </Link>
                    )}
                  </div>
                )}
              </SpotlightCard>

              <SpotlightCard className="p-6">
                <div className="flex items-center justify-between gap-2 border-b hairline pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-teal" strokeWidth={1.5} />
                    <h2 className="text-base font-medium text-navy">
                      Academic eligibility criteria
                    </h2>
                  </div>
                  {detail.eligibility && (
                    <EligibilityBadge eligible={detail.eligibility.eligible} unmetLabel="Criteria unmet" />
                  )}
                </div>

                {detail.eligibility ? (
                  <div className="mt-4 space-y-2.5">
                    <p className="text-xs text-navy-secondary">{detail.eligibility.summary}</p>
                    {detail.eligibility.checks.map((check) => (
                      <div
                        key={check.criterion}
                        className="flex items-center justify-between gap-3 rounded-xl border hairline bg-surface-canvas px-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-navy">{check.label}</p>
                          <p className="text-navy-muted">
                            Required: {check.requiredValue} · Yours: {check.studentValue}
                          </p>
                        </div>
                        {check.met ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" strokeWidth={1.75} />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.75} />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 space-y-1.5 text-xs text-navy-secondary">
                    <p>Minimum CGPA: {detail.minCgpa ?? 'Not specified'}</p>
                    <p>
                      Departments:{' '}
                      {detail.eligibleDepartments.length > 0
                        ? detail.eligibleDepartments.join(', ')
                        : 'All departments'}
                    </p>
                    <p>Graduation year: {detail.eligibleGraduationYear ?? 'Any'}</p>
                  </div>
                )}
              </SpotlightCard>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <PostingTypeLabel type={detail.postingType} />
                    <PostingStatusBadge status={detail.status} />
                    <span className="inline-flex items-center gap-1 text-xs text-navy-secondary">
                      <MapPin className="h-3.5 w-3.5 text-navy-muted" strokeWidth={1.5} />
                      {detail.location}
                    </span>
                    {detail.compensation && (
                      <span className="font-mono text-xs text-navy-muted tabular-nums">
                        · {detail.compensation}
                      </span>
                    )}
                    {detail.applicationDeadline && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums',
                          (detail.daysRemaining ?? 99) < 0
                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                            : (detail.daysRemaining ?? 99) <= 7
                            ? 'border-saffron-border bg-saffron-soft text-saffron-deep'
                            : 'border-teal-border bg-teal-soft text-teal'
                        )}
                      >
                        <CalendarClock className="h-3 w-3" strokeWidth={1.6} />
                        Deadline {formatDate(detail.applicationDeadline)}
                        {detail.daysRemaining !== null && detail.daysRemaining < 0
                          ? ` (closed ${Math.abs(detail.daysRemaining)}d ago)`
                          : detail.daysRemaining
                          ? ` (${detail.daysRemaining}d left)`
                          : ''}
                      </span>
                    )}
                  </div>

                  {user?.role === 'STUDENT' && detail.status === 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() => setAiRoadmapOpen(true)}
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3.5 text-xs font-medium text-teal transition-colors hover:bg-teal hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
                      AI Prep Roadmap
                    </button>
                  )}
                </div>

                {detail.applicationDeadline && (detail.daysRemaining ?? 0) >= 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {(() => {
                      const gcal = buildPostingDeadlineGoogleUrl(detail)
                      return gcal ? (
                        <a
                          href={gcal}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3 text-[11px] font-medium text-teal hover:bg-teal hover:text-white"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                          Sync deadline to Google Calendar
                        </a>
                      ) : null
                    })()}
                    <button
                      type="button"
                      onClick={() => downloadPostingDeadlineIcs(detail)}
                      className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border hairline bg-surface-canvas px-3 text-[11px] font-medium text-navy hover:bg-surface-muted"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download deadline .ics
                    </button>
                  </div>
                )}

                {policyStatus && policyStatus.selectedOffersCount > 0 && (
                  <div className="mt-3 rounded-2xl border border-saffron-border bg-saffron-soft/75 px-3.5 py-2.5 text-xs text-saffron-deep">
                    <strong>Placement Policy Status:</strong> {policyStatus.summaryMessage}
                  </div>
                )}

                <h2 className="mt-4 text-base font-medium text-navy">Role overview</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-secondary">
                  {detail.description}
                </p>

                {detail.hiringRounds && detail.hiringRounds.length > 0 && (
                  <div className="mt-4 rounded-xl border hairline bg-surface-canvas p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-navy-muted">
                      Hiring Process ({detail.hiringRounds.length} Rounds)
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {detail.hiringRounds.map((roundName, idx) => (
                        <span
                          key={`${roundName}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-full border hairline bg-surface-card px-3 py-1 text-xs font-medium text-navy"
                        >
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-teal-soft font-mono text-[10px] font-semibold text-teal">
                            {idx + 1}
                          </span>
                          {roundName}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 rounded-xl border hairline bg-surface-canvas p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-navy">
                    <Building2 className="h-4 w-4 text-saffron-deep" strokeWidth={1.5} />
                    <span>{detail.companyName}</span>
                    {detail.companyIndustry && (
                      <span className="text-xs font-normal text-navy-muted">
                        · {detail.companyIndustry}
                      </span>
                    )}
                  </div>
                  {detail.companyDescription && (
                    <p className="mt-1.5 text-xs leading-relaxed text-navy-secondary">
                      {detail.companyDescription}
                    </p>
                  )}
                </div>

                {user?.role === 'STUDENT' && (
                  <div className="mt-6 border-t hairline pt-5">
                    {detail.alreadyApplied && detail.myApplication ? (
                      <div className="space-y-4 rounded-3xl border hairline bg-surface-canvas p-5">
                        <ApplicationStatusTracker application={detail.myApplication} showHeader={false} />
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t hairline pt-3">
                          <span className="text-xs text-navy-secondary">
                            Ready to prepare for {detail.companyName}&apos;s deadline?
                          </span>
                          <ShimmerButton
                            type="button"
                            onClick={() => setAiRoadmapOpen(true)}
                            className="h-9 rounded-full px-4 text-xs"
                          >
                            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
                            AI Prep Roadmap
                          </ShimmerButton>
                        </div>
                      </div>
                    ) : (detail.daysRemaining ?? 1) < 0 ? (
                      <div className="rounded-2xl border border-rose-200 bg-rose-50/75 p-4 text-xs text-rose-900">
                        <p className="font-medium">Applications closed</p>
                        <p className="mt-1 text-rose-800/90">
                          The deadline ({formatDate(detail.applicationDeadline)}) for this role has already passed. Use AI Prep Roadmap above or check open roles in Opportunities.
                        </p>
                      </div>
                    ) : detail.status === 'PUBLISHED' ? (
                      <div className="space-y-4">
                        <div
                          className={
                            studentProfile?.atsEligibleToApply
                              ? 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-border bg-teal-soft/50 p-3.5 text-xs'
                              : 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-saffron-border bg-saffron-soft/75 p-3.5 text-xs'
                          }
                        >
                          <div className="flex items-start gap-2.5">
                            {studentProfile?.atsEligibleToApply ? (
                              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" strokeWidth={1.75} />
                            ) : (
                              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-saffron-deep" strokeWidth={1.75} />
                            )}
                            <div>
                              <p className="font-medium text-navy">
                                {studentProfile?.atsEligibleToApply
                                  ? `ATS score verified: ${Number(studentProfile.atsScore).toFixed(1)}% (> 80% threshold)`
                                  : studentProfile?.hasResume
                                  ? `ATS score too low to apply (${
                                      studentProfile.atsScore !== null
                                        ? `${Number(studentProfile.atsScore).toFixed(1)}%`
                                        : 'pending scan'
                                    })`
                                  : 'Resume & ATS check (> 80%) required before applying'}
                              </p>
                              <p className="mt-0.5 text-navy-secondary">
                                {studentProfile?.atsEligibleToApply
                                  ? 'Your resume meets the >80% ATS compatibility standard for company applications.'
                                  : 'Only resumes scoring above 80% in the ATS Checker can submit applications. Check missing keywords and suggestions to boost your score.'}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {studentProfile?.hasResume && studentProfile.resumeUrl && (
                              <button
                                type="button"
                                onClick={() => setShowResumePreview(true)}
                                className="focus-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border hairline bg-surface-card px-3 font-medium text-navy hover:bg-surface-muted"
                              >
                                <Eye className="h-3.5 w-3.5 text-teal" strokeWidth={1.6} />
                                Preview resume
                              </button>
                            )}
                            <Link
                              to="/student/ats-checker"
                              className="focus-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border hairline bg-surface-card px-3 font-medium text-navy hover:bg-surface-muted"
                            >
                              <FileSearch className="h-3.5 w-3.5 text-saffron-deep" strokeWidth={1.6} />
                              ATS Checker
                            </Link>
                          </div>
                        </div>

                        <form onSubmit={handleApply} className="space-y-3">
                          <label htmlFor="cover-note" className="block text-sm font-medium text-navy">
                            Application note (optional)
                          </label>
                          <textarea
                            id="cover-note"
                            rows={3}
                            maxLength={1000}
                            value={coverNote}
                            onChange={(e) => setCoverNote(e.target.value)}
                            disabled={!studentProfile?.atsEligibleToApply}
                            placeholder="Highlight relevant coursework, projects, or GitHub work"
                            className="focus-ring w-full rounded-xl border hairline bg-surface-canvas p-3 text-sm text-navy disabled:opacity-60"
                          />
                          <ShimmerButton
                            type="submit"
                            disabled={applying || !studentProfile?.atsEligibleToApply}
                          >
                            {applying
                              ? 'Submitting...'
                              : studentProfile?.atsEligibleToApply
                              ? 'Apply to this opening'
                              : 'Unlock at >80% ATS score'}
                          </ShimmerButton>
                        </form>
                      </div>
                    ) : null}
                  </div>
                )}
              </SpotlightCard>

              {detail.roadmap && (
                <SpotlightCard className="p-6">
                  <div className="mb-4">
                    <h2 className="text-base font-medium text-navy">
                      Learning roadmap for missing skills
                    </h2>
                    <p className="mt-1 text-xs text-navy-secondary">
                      Saved separately for your account and this posting.
                    </p>
                  </div>
                  <AnimatedRoadmapList
                    roadmap={detail.roadmap}
                    updatingResourceId={updatingResourceId}
                    onToggleTask={handleToggleRoadmap}
                  />
                </SpotlightCard>
              )}
            </div>
          </div>

          <ApplicationSuccessOverlay
            open={showAppliedAnimation}
            postingTitle={detail.title}
            companyName={detail.companyName}
            onOpenRoadmap={() => {
              setShowAppliedAnimation(false)
              setAiRoadmapOpen(true)
            }}
            onClose={() => setShowAppliedAnimation(false)}
          />

          <AiPrepRoadmapModal
            postingId={aiRoadmapOpen ? detail.id : null}
            postingTitle={detail.title}
            companyName={detail.companyName}
            onClose={() => setAiRoadmapOpen(false)}
          />

          {showResumePreview && studentProfile?.resumeUrl && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Resume preview before applying"
              className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-xs"
            >
              <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border hairline bg-surface-card shadow-2xl">
                <div className="flex items-center justify-between border-b hairline px-5 py-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-navy">
                      Resume preview {studentProfile.resumeFilename ? `· ${studentProfile.resumeFilename}` : ''}
                    </h2>
                    <p className="text-xs text-navy-muted">Verify formatting and skills before submitting.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={studentProfile.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-surface-canvas px-3 text-xs font-medium text-navy hover:bg-surface-muted"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                      Open tab
                    </a>
                    <button
                      type="button"
                      onClick={() => setShowResumePreview(false)}
                      aria-label="Close resume preview"
                      className="focus-ring rounded-lg border hairline p-1.5 text-navy hover:bg-surface-muted"
                    >
                      <X className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
                <iframe
                  title="Uploaded resume preview"
                  src={studentProfile.resumeUrl}
                  className="h-full w-full flex-1 bg-surface-canvas"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
