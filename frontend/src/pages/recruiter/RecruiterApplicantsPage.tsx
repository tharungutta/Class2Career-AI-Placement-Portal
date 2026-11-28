import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ExternalLink, FileText, XCircle } from 'lucide-react'
import { recruiterApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AppShell } from '@/components/layout/AppShell'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ApplicationStatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { formatDateTime } from '@/lib/utils'
import type { ApplicationStatus, RecruiterApplicantDto } from '@/types/api'

export function RecruiterApplicantsPage() {
  const { id } = useParams()
  const postingId = Number(id)
  const [applicants, setApplicants] = useState<RecruiterApplicantDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  const load = useCallback(async () => {
    if (!Number.isFinite(postingId)) return
    setLoading(true)
    setError(null)
    try {
      const data = await recruiterApi.listApplicants(postingId)
      setApplicants(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load applicants')
    } finally {
      setLoading(false)
    }
  }, [postingId])

  useEffect(() => {
    load()
  }, [load])

  const handleTransition = async (applicationId: number, status: ApplicationStatus) => {
    setUpdatingId(applicationId)
    setError(null)
    setMessage(null)
    try {
      const updated = await recruiterApi.updateApplicationStatus(
        applicationId,
        status,
        notes[applicationId] || ''
      )
      setApplicants((prev) =>
        prev.map((a) => (a.applicationId === updated.applicationId ? updated : a))
      )
      const label = updated.status.charAt(0) + updated.status.slice(1).toLowerCase()
      setMessage(`Updated ${updated.studentName} to ${label}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update application status')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <AppShell
      title="Applicants"
      subtitle="Review candidate skill match separately from academic eligibility and record status decisions."
      actions={
        <Link
          to="/recruiter/postings"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3 text-sm font-medium text-navy hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          All postings
        </Link>
      }
    >
      <div className="space-y-4">
        {message && <SuccessBanner message={message} />}
        {error && <ErrorBanner message={error} onRetry={load} />}

        {loading ? (
          <LoadingState label="Loading applicants" />
        ) : applicants.length === 0 ? (
          <EmptyState
            title="No applicants yet"
            description="Student applications for this posting will appear here once submitted."
          />
        ) : (
          <div className="space-y-4">
            {applicants.map((applicant) => {
              const allowedNext: ApplicationStatus[] =
                applicant.status === 'APPLIED'
                  ? ['SHORTLISTED', 'REJECTED']
                  : applicant.status === 'SHORTLISTED'
                  ? ['SELECTED', 'REJECTED']
                  : []

              return (
                <SpotlightCard key={applicant.applicationId} className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b hairline pb-4">
                    <div className="flex items-center gap-3.5">
                      <ProfileAvatar
                        name={applicant.studentName}
                        hasPhoto={applicant.hasPhoto}
                        photoUrl={applicant.photoUrl}
                        size="md"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-lg font-medium text-navy">{applicant.studentName}</h2>
                          <ApplicationStatusBadge status={applicant.status} />
                        </div>
                        <p className="mt-1 text-xs text-navy-secondary">
                          {applicant.studentEmail}
                          {applicant.department ? ` · ${applicant.department}` : ''}
                          {applicant.graduationYear ? ` · Class of ${applicant.graduationYear}` : ''}
                          {applicant.cgpa !== null ? ` · CGPA ${applicant.cgpa.toFixed(2)}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {applicant.hasResume && applicant.resumeUrl && (
                        <a
                          href={applicant.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-teal-border bg-teal-soft px-2.5 py-1 text-xs font-medium text-teal hover:bg-teal hover:text-white"
                        >
                          <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Resume
                          <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                        </a>
                      )}
                      <span className="font-mono text-xs text-navy-muted tabular-nums">
                        Applied {formatDateTime(applicant.appliedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border hairline bg-surface-canvas p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-medium text-navy-secondary">Skill match</h3>
                        <span className="font-mono text-sm font-medium text-teal tabular-nums">
                          {applicant.skillMatch.matchPercentage === null
                            ? 'No skills specified'
                            : `${applicant.skillMatch.matchPercentage}% (${applicant.skillMatch.matchedCount}/${applicant.skillMatch.requiredCount})`}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-navy-secondary">
                        {applicant.skillMatch.explanation}
                      </p>
                    </div>

                    <div className="rounded-xl border hairline bg-surface-canvas p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-medium text-navy-secondary">
                          Academic eligibility
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            applicant.eligibility.eligible ? 'text-emerald-700' : 'text-amber-800'
                          }`}
                        >
                          {applicant.eligibility.eligible ? (
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                          )}
                          {applicant.eligibility.eligible ? 'Eligible' : 'Criteria unmet'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-navy-secondary">
                        {applicant.eligibility.summary}
                      </p>
                    </div>
                  </div>

                  {applicant.coverNote && (
                    <p className="mt-3 rounded-xl border hairline bg-surface-canvas px-3.5 py-2.5 text-xs text-navy-secondary">
                      <span className="font-medium text-navy">Candidate note:</span>{' '}
                      {applicant.coverNote}
                    </p>
                  )}

                  {allowedNext.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t hairline pt-4">
                      <input
                        type="text"
                        value={notes[applicant.applicationId] || ''}
                        onChange={(e) =>
                          setNotes((prev) => ({
                            ...prev,
                            [applicant.applicationId]: e.target.value,
                          }))
                        }
                        placeholder="Optional status note for timeline"
                        aria-label={`Status note for ${applicant.studentName}`}
                        className="focus-ring h-9 min-w-56 flex-1 rounded-xl border hairline bg-surface-canvas px-3 text-xs text-navy"
                      />
                      {allowedNext.map((target) => (
                        <button
                          key={target}
                          type="button"
                          disabled={updatingId === applicant.applicationId}
                          onClick={() => handleTransition(applicant.applicationId, target)}
                          className={
                            target === 'REJECTED'
                              ? 'focus-ring h-9 rounded-xl border border-red-200 bg-red-50 px-3.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50'
                              : 'focus-ring h-9 rounded-xl bg-teal px-3.5 text-xs font-medium text-white hover:bg-teal-hover disabled:opacity-50'
                          }
                        >
                          {target === 'SHORTLISTED'
                            ? 'Shortlist'
                            : target === 'SELECTED'
                            ? 'Select candidate'
                            : 'Reject'}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 border-t hairline pt-3">
                    <p className="text-xs font-medium text-navy-muted">Status history</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-navy-secondary">
                      {applicant.history.map((h) => (
                        <li key={h.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {h.fromStatus ? `${h.fromStatus} -> ${h.toStatus}` : h.toStatus} ·{' '}
                            {h.changedByName}
                            {h.note ? ` (${h.note})` : ''}
                          </span>
                          <span className="font-mono text-navy-muted tabular-nums">
                            {formatDateTime(h.changedAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </SpotlightCard>
              )
            })}
          </div>
        )}
      </div>
    </AppShell>
  )
}
