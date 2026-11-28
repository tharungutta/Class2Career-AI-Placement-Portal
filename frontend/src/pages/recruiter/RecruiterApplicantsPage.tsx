import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Download, ExternalLink, FileText, XCircle } from 'lucide-react'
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
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkNote, setBulkNote] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>('ALL')

  const load = useCallback(async () => {
    if (!Number.isFinite(postingId)) return
    setLoading(true)
    setError(null)
    try {
      const data = await recruiterApi.listApplicants(postingId)
      setApplicants(data)
      setSelectedIds([])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load applicants')
    } finally {
      setLoading(false)
    }
  }, [postingId])

  useEffect(() => {
    load()
  }, [load])

  const filteredApplicants =
    statusFilter === 'ALL' ? applicants : applicants.filter((a) => a.status === statusFilter)

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const toggleSelectAllVisible = () => {
    const visibleIds = filteredApplicants.map((a) => a.applicationId)
    const allSelected = visibleIds.length > 0 && visibleIds.every((vid) => selectedIds.includes(vid))
    setSelectedIds(allSelected ? [] : visibleIds)
  }

  const handleBulkTransition = async (target: ApplicationStatus) => {
    const eligible = applicants.filter((a) => {
      if (!selectedIds.includes(a.applicationId)) return false
      if (target === 'SHORTLISTED') return a.status === 'APPLIED'
      if (target === 'SELECTED') return a.status === 'SHORTLISTED'
      if (target === 'REJECTED') return a.status === 'APPLIED' || a.status === 'SHORTLISTED'
      return false
    })
    if (eligible.length === 0) {
      setError(`No selected candidates can move directly to ${target.toLowerCase()}.`)
      return
    }
    setBulkBusy(true)
    setError(null)
    setMessage(null)
    try {
      const results = await Promise.allSettled(
        eligible.map((item) =>
          recruiterApi.updateApplicationStatus(item.applicationId, target, bulkNote.trim())
        )
      )
      const updatedMap = new Map<number, RecruiterApplicantDto>()
      results.forEach((res) => {
        if (res.status === 'fulfilled') {
          updatedMap.set(res.value.applicationId, res.value)
        }
      })
      if (updatedMap.size > 0) {
        setApplicants((prev) => prev.map((a) => updatedMap.get(a.applicationId) ?? a))
        setSelectedIds([])
        setBulkNote('')
        setMessage(`Updated ${updatedMap.size} candidate(s) to ${target.toLowerCase()}`)
      }
    } finally {
      setBulkBusy(false)
    }
  }

  const handleExportCsv = () => {
    const source =
      selectedIds.length > 0
        ? applicants.filter((a) => selectedIds.includes(a.applicationId))
        : filteredApplicants
    if (source.length === 0) return

    const csvCell = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const headers = [
      'Student Name',
      'Email',
      'Department',
      'Graduation Year',
      'CGPA',
      'Status',
      'Skill Match %',
      'Eligible',
      'Applied At',
    ]
    const rows = source.map((a) => [
      a.studentName,
      a.studentEmail,
      a.department ?? '',
      a.graduationYear ?? '',
      a.cgpa !== null ? a.cgpa.toFixed(2) : '',
      a.status,
      a.skillMatch.matchPercentage ?? '',
      a.eligibility.eligible ? 'Yes' : 'No',
      a.appliedAt,
    ])
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `posting-${postingId}-applicants.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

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
        <div className="flex flex-wrap items-center gap-2">
          {applicants.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-teal-border bg-teal-soft px-3 text-xs font-medium text-teal hover:bg-teal hover:text-white"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
              Export CSV {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
            </button>
          )}
          <Link
            to="/recruiter/postings"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3 text-sm font-medium text-navy hover:bg-surface-muted"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            All postings
          </Link>
        </div>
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
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border hairline bg-surface-card p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border hairline bg-surface-canvas px-2.5 py-1.5 text-xs font-medium text-navy">
                  <input
                    type="checkbox"
                    checked={
                      filteredApplicants.length > 0 &&
                      filteredApplicants.every((a) => selectedIds.includes(a.applicationId))
                    }
                    onChange={toggleSelectAllVisible}
                    className="h-3.5 w-3.5 accent-teal"
                  />
                  Select all ({filteredApplicants.length})
                </label>

                {(['ALL', 'APPLIED', 'SHORTLISTED', 'SELECTED', 'REJECTED'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={
                      statusFilter === tab
                        ? 'focus-ring rounded-lg bg-navy px-2.5 py-1 text-xs font-medium text-white'
                        : 'focus-ring rounded-lg border hairline bg-surface-canvas px-2.5 py-1 text-xs font-medium text-navy-secondary hover:bg-surface-muted'
                    }
                  >
                    {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={bulkNote}
                    onChange={(e) => setBulkNote(e.target.value)}
                    placeholder="Optional note for selected"
                    aria-label="Bulk status update note"
                    className="focus-ring h-8 rounded-lg border hairline bg-surface-canvas px-2.5 text-xs text-navy"
                  />
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkTransition('SHORTLISTED')}
                    className="focus-ring h-8 rounded-lg bg-teal px-3 text-xs font-medium text-white hover:bg-teal-hover disabled:opacity-50"
                  >
                    Shortlist ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkTransition('SELECTED')}
                    className="focus-ring h-8 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkTransition('REJECTED')}
                    className="focus-ring h-8 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>

            {filteredApplicants.map((applicant) => {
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
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(applicant.applicationId)}
                        onChange={() => toggleSelect(applicant.applicationId)}
                        aria-label={`Select ${applicant.studentName}`}
                        className="h-4 w-4 shrink-0 accent-teal"
                      />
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
