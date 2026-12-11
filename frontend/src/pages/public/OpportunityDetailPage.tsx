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
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { AiPrepRoadmapModal } from '@/components/ui/AiPrepRoadmapModal'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { AnimatedRoadmapList } from '@/components/ui/AnimatedRoadmapList'
import { ApplicationStatusTracker } from '@/components/ui/ApplicationStatusTracker'
import { ApplicationSuccessOverlay } from '@/components/ui/ApplicationSuccessOverlay'
import { TextMorph } from '@/components/ui/TextEffects'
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
    <WorkspaceShell
      title={detail ? detail.title : 'Opportunity details'}
      subtitle={detail ? `${detail.companyName} · ${detail.location}` : undefined}
      actions={
        <Link
          to="/opportunities"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
          All opportunities
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading skill match and role dossier" />
      ) : error || !detail ? (
        <ErrorBanner message={error || 'Opening not found'} onRetry={loadDetail} />
      ) : (
        <div className="space-y-6">
          {actionMessage && <SuccessBanner message={actionMessage} />}
          {actionError && <ErrorBanner message={actionError} />}

          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Primary 7-col Dossier: Description, Rounds, Apply, Roadmap */}
            <div className="space-y-6 lg:col-span-7">
              <div className="panel-surface rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <PostingTypeLabel type={detail.postingType} />
                    <PostingStatusBadge status={detail.status} />
                    <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                      <MapPin className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
                      {detail.location}
                    </span>
                    {detail.compensation && (
                      <span className="font-mono text-xs text-ink tabular-nums">
                        · {detail.compensation}
                      </span>
                    )}
                  </div>

                  {user?.role === 'STUDENT' && detail.status === 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() => setAiRoadmapOpen(true)}
                      className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-soft px-3 text-xs font-medium text-cobalt hover:bg-cobalt hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                      AI Prep Roadmap
                    </button>
                  )}
                </div>

                {detail.applicationDeadline && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border hairline bg-paper px-3.5 py-2.5 text-xs">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 font-mono font-medium tabular-nums',
                        (detail.daysRemaining ?? 99) < 0
                          ? 'text-signal-crimson'
                          : (detail.daysRemaining ?? 99) <= 7
                          ? 'text-signal-ochre'
                          : 'text-ink'
                      )}
                    >
                      <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.6} />
                      Deadline {formatDate(detail.applicationDeadline)}
                      {detail.daysRemaining !== null && detail.daysRemaining < 0
                        ? ` (closed ${Math.abs(detail.daysRemaining)}d ago)`
                        : detail.daysRemaining !== null
                        ? ` · ${detail.daysRemaining}d left`
                        : ''}
                    </span>

                    {(detail.daysRemaining ?? 0) >= 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const gcal = buildPostingDeadlineGoogleUrl(detail)
                          return gcal ? (
                            <a
                              href={gcal}
                              target="_blank"
                              rel="noreferrer"
                              className="focus-ring inline-flex items-center gap-1 font-medium text-cobalt hover:underline"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              Google Calendar
                            </a>
                          ) : null
                        })()}
                        <button
                          type="button"
                          onClick={() => downloadPostingDeadlineIcs(detail)}
                          className="focus-ring inline-flex items-center gap-1 font-medium text-ink-secondary hover:text-ink"
                        >
                          <Download className="h-3.5 w-3.5" />
                          .ics
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {policyStatus && policyStatus.selectedOffersCount > 0 && (
                  <div className="mt-3 rounded-lg border border-signal-ochre-border bg-signal-ochre-soft px-3.5 py-2.5 text-xs text-signal-ochre">
                    <strong>Placement policy:</strong> {policyStatus.summaryMessage}
                  </div>
                )}

                <h2 className="mt-5 text-sm font-semibold text-ink">Role overview</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {detail.description}
                </p>

                {detail.hiringRounds && detail.hiringRounds.length > 0 && (
                  <div className="mt-5 rounded-xl border hairline bg-paper p-4">
                    <p className="text-xs font-medium text-ink-muted">
                      Hiring process ({detail.hiringRounds.length} rounds)
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {detail.hiringRounds.map((roundName, idx) => (
                        <span
                          key={`${roundName}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-md border hairline bg-paper-card px-2.5 py-1 text-xs font-medium text-ink"
                        >
                          <span className="font-mono text-[11px] font-semibold text-cobalt">
                            {idx + 1}.
                          </span>
                          {roundName}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 rounded-xl border hairline bg-paper p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Building2 className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                    <span>{detail.companyName}</span>
                    {detail.companyIndustry && (
                      <span className="text-xs font-normal text-ink-muted">
                        · {detail.companyIndustry}
                      </span>
                    )}
                  </div>
                  {detail.companyDescription && (
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                      {detail.companyDescription}
                    </p>
                  )}
                </div>

                {user?.role === 'STUDENT' && (
                  <div className="mt-6 border-t hairline pt-5">
                    {detail.alreadyApplied && detail.myApplication ? (
                      <div className="space-y-4 rounded-xl border hairline bg-paper p-5">
                        <ApplicationStatusTracker application={detail.myApplication} showHeader={false} />
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t hairline pt-3">
                          <span className="text-xs text-ink-secondary">
                            Prepare for {detail.companyName}&apos;s deadline
                          </span>
                          <button
                            type="button"
                            onClick={() => setAiRoadmapOpen(true)}
                            className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg bg-cobalt px-3.5 text-xs font-medium text-white hover:bg-cobalt-hover"
                          >
                            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                            AI Prep Roadmap
                          </button>
                        </div>
                      </div>
                    ) : (detail.daysRemaining ?? 1) < 0 ? (
                      <div className="rounded-xl border border-signal-crimson-border bg-signal-crimson-soft p-4 text-xs text-signal-crimson">
                        <p className="font-semibold">Applications closed</p>
                        <p className="mt-1">
                          The deadline ({formatDate(detail.applicationDeadline)}) has passed. Use AI Prep above or explore active openings.
                        </p>
                      </div>
                    ) : detail.status === 'PUBLISHED' ? (
                      <div className="space-y-4">
                        <div
                          className={cn(
                            'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs',
                            studentProfile?.atsEligibleToApply
                              ? 'border-signal-emerald-border bg-signal-emerald-soft'
                              : 'border-signal-ochre-border bg-signal-ochre-soft'
                          )}
                        >
                          <div className="flex items-start gap-2.5">
                            {studentProfile?.atsEligibleToApply ? (
                              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-signal-emerald" strokeWidth={1.7} />
                            ) : (
                              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-signal-ochre" strokeWidth={1.7} />
                            )}
                            <div>
                              <p className="font-semibold text-ink">
                                {studentProfile?.atsEligibleToApply
                                  ? `ATS verified: ${Number(studentProfile.atsScore).toFixed(1)}% (> 80% threshold)`
                                  : studentProfile?.hasResume
                                  ? `ATS score below 80% (${
                                      studentProfile.atsScore !== null
                                        ? `${Number(studentProfile.atsScore).toFixed(1)}%`
                                        : 'pending scan'
                                    })`
                                  : 'Resume & >80% ATS score required before applying'}
                              </p>
                              <p className="mt-0.5 text-ink-secondary">
                                {studentProfile?.atsEligibleToApply
                                  ? 'Your resume meets the compatibility threshold for direct applications.'
                                  : 'Audit and improve your resume above 80% in ATS Audit to unlock applications.'}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {studentProfile?.hasResume && studentProfile.resumeUrl && (
                              <button
                                type="button"
                                onClick={() => setShowResumePreview(true)}
                                className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 font-medium text-ink hover:bg-paper-muted"
                              >
                                <Eye className="h-3.5 w-3.5 text-cobalt" strokeWidth={1.6} />
                                Preview resume
                              </button>
                            )}
                            <Link
                              to="/student/ats-checker"
                              className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 font-medium text-ink hover:bg-paper-muted"
                            >
                              <FileSearch className="h-3.5 w-3.5 text-signal-ochre" strokeWidth={1.6} />
                              ATS audit
                            </Link>
                          </div>
                        </div>

                        <form onSubmit={handleApply} className="space-y-3">
                          <label htmlFor="cover-note" className="block text-sm font-medium text-ink">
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
                            className="focus-ring w-full rounded-lg border hairline bg-paper p-3 text-sm text-ink disabled:opacity-60"
                          />
                          <button
                            type="submit"
                            disabled={applying || !studentProfile?.atsEligibleToApply}
                            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-cobalt px-5 text-sm font-medium text-white transition-colors hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <TextMorph>
                              {applying
                                ? 'Submitting...'
                                : studentProfile?.atsEligibleToApply
                                ? 'Submit application'
                                : 'Unlock at >80% ATS score'}
                            </TextMorph>
                          </button>
                        </form>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {detail.roadmap && (
                <div className="panel-surface rounded-xl p-6">
                  <div className="mb-4">
                    <h2 className="text-base font-semibold text-ink">
                      Missing-skill learning roadmap
                    </h2>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Task completion is saved for your account and this posting.
                    </p>
                  </div>
                  <AnimatedRoadmapList
                    roadmap={detail.roadmap}
                    updatingResourceId={updatingResourceId}
                    onToggleTask={handleToggleRoadmap}
                  />
                </div>
              )}
            </div>

            {/* Right Sticky 5-col Telemetry: Skill Match + Academic Eligibility */}
            <div className="space-y-6 lg:sticky lg:top-20 lg:col-span-5">
              <div className="panel-elevated rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3.5">
                  <h2 className="font-display text-sm font-bold text-ink">Skill-match diagnostic</h2>
                  {user?.role === 'STUDENT' && (
                    <Link
                      to="/student/profile"
                      className="focus-ring text-xs font-medium text-cobalt hover:underline"
                    >
                      Verify skills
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
                    <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                      {detail.skillMatch.explanation}
                    </p>

                    {!detail.skillMatch.noRequiredSkills && (
                      <div className="mt-5 w-full space-y-3 text-left">
                        <div>
                          <p className="text-xs font-medium text-ink-secondary">
                            Verified from your profile
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {detail.skillMatch.matchedSkills.length === 0 ? (
                              <span className="text-xs text-ink-muted">None yet</span>
                            ) : (
                              detail.skillMatch.matchedSkills.map((s) => (
                                <span
                                  key={s.id}
                                  className="inline-flex items-center gap-1 rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 text-xs font-medium text-signal-emerald"
                                >
                                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.7} />
                                  {s.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-ink-secondary">Missing skills</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {detail.skillMatch.missingSkills.length === 0 ? (
                              <span className="text-xs font-medium text-signal-emerald">None</span>
                            ) : (
                              detail.skillMatch.missingSkills.map((s) => (
                                <span
                                  key={s.id}
                                  className="inline-flex items-center rounded-md border border-cobalt-border bg-cobalt-soft px-2 py-0.5 text-xs font-medium text-cobalt"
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
                    <p className="text-xs text-ink-secondary">Required skills for this opening:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {detail.requiredSkills.length === 0 ? (
                        <span className="text-xs text-ink-muted">No required skills specified.</span>
                      ) : (
                        detail.requiredSkills.map((s) => (
                          <span
                            key={s.id}
                            className="rounded-md border hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink"
                          >
                            {s.name}
                          </span>
                        ))
                      )}
                    </div>
                    {!user && (
                      <Link
                        to="/login"
                        className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
                      >
                        Sign in as a student to compute match
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <div className="panel-surface rounded-xl p-6">
                <div className="flex items-center justify-between gap-2 border-b hairline pb-3.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                    <h2 className="text-sm font-semibold text-ink">Academic eligibility</h2>
                  </div>
                  {detail.eligibility && (
                    <EligibilityBadge eligible={detail.eligibility.eligible} unmetLabel="Criteria unmet" />
                  )}
                </div>

                {detail.eligibility ? (
                  <div className="mt-4 space-y-2.5">
                    <p className="text-xs text-ink-secondary">{detail.eligibility.summary}</p>
                    {detail.eligibility.checks.map((check) => (
                      <div
                        key={check.criterion}
                        className="flex items-center justify-between gap-3 rounded-lg border hairline bg-paper px-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-ink">{check.label}</p>
                          <p className="text-ink-muted">
                            Required: {check.requiredValue} · Yours: {check.studentValue}
                          </p>
                        </div>
                        {check.met ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-signal-emerald" strokeWidth={1.7} />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-signal-ochre" strokeWidth={1.7} />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 space-y-1.5 text-xs text-ink-secondary">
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
              </div>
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
              className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 p-4 backdrop-blur-[2px]"
            >
              <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border hairline bg-paper-card shadow-2xl">
                <div className="flex items-center justify-between border-b hairline px-5 py-3.5">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      Resume preview {studentProfile.resumeFilename ? `· ${studentProfile.resumeFilename}` : ''}
                    </h2>
                    <p className="text-xs text-ink-muted">Verify formatting and skills before submitting.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={studentProfile.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                      Open tab
                    </a>
                    <button
                      type="button"
                      onClick={() => setShowResumePreview(false)}
                      aria-label="Close resume preview"
                      className="focus-ring rounded-lg border hairline p-1.5 text-ink hover:bg-paper-muted"
                    >
                      <X className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
                <iframe
                  title="Uploaded resume preview"
                  src={studentProfile.resumeUrl}
                  className="h-full w-full flex-1 bg-paper"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  )
}
