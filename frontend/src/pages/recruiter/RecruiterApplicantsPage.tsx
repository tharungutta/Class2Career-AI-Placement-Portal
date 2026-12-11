import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Columns2,
  Download,
  ExternalLink,
  FileText,
  Save,
  XCircle,
} from 'lucide-react'
import { recruiterApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { MorphingDialog } from '@/components/ui/MotionPrimitives'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { ApplicationStatusBadge } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn, formatDateTime } from '@/lib/utils'
import type { ApplicationStatus, RecruiterApplicantDto } from '@/types/api'

interface EvalDraft {
  dsaScore: string
  systemDesignScore: string
  hrScore: string
  evaluationSummary: string
}

export function RecruiterApplicantsPage() {
  const { id } = useParams()
  const postingId = Number(id)
  const [applicants, setApplicants] = useState<RecruiterApplicantDto[]>([])
  const [activeAppId, setActiveAppId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [evalDrafts, setEvalDrafts] = useState<Record<number, EvalDraft>>({})
  const [savingEvalId, setSavingEvalId] = useState<number | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkNote, setBulkNote] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>('ALL')
  const [minMatch, setMinMatch] = useState<string>('')
  const [minAts, setMinAts] = useState<string>('')
  const [minCgpa, setMinCgpa] = useState<string>('')
  const [showCompare, setShowCompare] = useState(false)

  const syncEvalDrafts = (list: RecruiterApplicantDto[]) => {
    const drafts: Record<number, EvalDraft> = {}
    list.forEach((a) => {
      drafts[a.applicationId] = {
        dsaScore: a.dsaScore !== null ? String(a.dsaScore) : '',
        systemDesignScore: a.systemDesignScore !== null ? String(a.systemDesignScore) : '',
        hrScore: a.hrScore !== null ? String(a.hrScore) : '',
        evaluationSummary: a.evaluationSummary ?? '',
      }
    })
    setEvalDrafts(drafts)
  }

  const load = useCallback(async () => {
    if (!Number.isFinite(postingId)) return
    setLoading(true)
    setError(null)
    try {
      const data = await recruiterApi.listApplicants(postingId)
      setApplicants(data)
      syncEvalDrafts(data)
      setSelectedIds([])
      setActiveAppId(data[0]?.applicationId ?? null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load applicants')
    } finally {
      setLoading(false)
    }
  }, [postingId])

  useEffect(() => {
    load()
  }, [load])

  const filteredApplicants = applicants.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false
    if (minMatch && (a.skillMatch.matchPercentage ?? 0) < Number(minMatch)) return false
    if (minAts && Number(a.atsScore ?? 0) < Number(minAts)) return false
    if (minCgpa && Number(a.cgpa ?? 0) < Number(minCgpa)) return false
    return true
  })

  const activeApplicant =
    filteredApplicants.find((a) => a.applicationId === activeAppId) ??
    filteredApplicants[0] ??
    null

  const toggleSelect = (appId: number) => {
    setSelectedIds((prev) =>
      prev.includes(appId) ? prev.filter((item) => item !== appId) : [...prev, appId]
    )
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
        setMessage(`Updated ${updatedMap.size} candidate(s) to ${target.toLowerCase()}.`)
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
      'ATS %',
      'Status',
      'Skill Match %',
      'DSA /10',
      'SysDesign /10',
      'HR /10',
      'Eligible',
      'Applied At',
    ]
    const rows = source.map((a) => [
      a.studentName,
      a.studentEmail,
      a.department ?? '',
      a.graduationYear ?? '',
      a.cgpa !== null ? a.cgpa.toFixed(2) : '',
      a.atsScore !== null ? Number(a.atsScore).toFixed(1) : '',
      a.status,
      a.skillMatch.matchPercentage ?? '',
      a.dsaScore ?? '',
      a.systemDesignScore ?? '',
      a.hrScore ?? '',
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

  const handleTransition = async (
    applicationId: number,
    status: ApplicationStatus,
    currentRoundIndex?: number
  ) => {
    setUpdatingId(applicationId)
    setError(null)
    setMessage(null)
    try {
      const updated = await recruiterApi.updateApplicationStatus(
        applicationId,
        status,
        notes[applicationId] || '',
        currentRoundIndex
      )
      setApplicants((prev) =>
        prev.map((a) => (a.applicationId === updated.applicationId ? updated : a))
      )
      const label = updated.status.charAt(0) + updated.status.slice(1).toLowerCase()
      const roundLabel =
        updated.hiringRounds && updated.hiringRounds.length > 0 && updated.status === 'SHORTLISTED'
          ? ` (${updated.hiringRounds[updated.currentRoundIndex ?? 0] ?? `Round ${(updated.currentRoundIndex ?? 0) + 1}`})`
          : ''
      setMessage(`Updated ${updated.studentName} to ${label}${roundLabel}.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update application status')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleSaveEvaluation = async (applicationId: number) => {
    const draft = evalDrafts[applicationId]
    if (!draft) return
    setSavingEvalId(applicationId)
    setError(null)
    setMessage(null)
    try {
      const parseScore = (v: string) => (v.trim() === '' ? null : Number(v))
      const updated = await recruiterApi.saveEvaluation(applicationId, {
        dsaScore: parseScore(draft.dsaScore),
        systemDesignScore: parseScore(draft.systemDesignScore),
        hrScore: parseScore(draft.hrScore),
        evaluationSummary: draft.evaluationSummary.trim() || null,
      })
      setApplicants((prev) =>
        prev.map((a) => (a.applicationId === updated.applicationId ? updated : a))
      )
      setMessage(`Saved interview scorecard for ${updated.studentName}.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save scorecard')
    } finally {
      setSavingEvalId(null)
    }
  }

  const selectedCompareList = applicants.filter((a) => selectedIds.includes(a.applicationId))

  return (
    <WorkspaceShell
      title="Candidate evaluation workbench"
      subtitle="Filter by skill match, ATS score, or CGPA, score interview rounds, and move candidates through your pipeline."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length >= 2 && (
            <button
              type="button"
              onClick={() => setShowCompare(true)}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-soft px-3 text-xs font-medium text-cobalt hover:bg-cobalt hover:text-white"
            >
              <Columns2 className="h-3.5 w-3.5" />
              Compare ({selectedIds.length})
            </button>
          )}
          {applicants.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
            >
              <Download className="h-3.5 w-3.5 text-cobalt" />
              Export CSV {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
            </button>
          )}
          <Link
            to="/recruiter/postings"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Postings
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
            description="Student applications appear here as soon as eligible candidates apply."
          />
        ) : (
          <div className="space-y-4">
            {/* Compact Filter & Bulk Action Toolbar */}
            <div className="panel-surface space-y-3 rounded-xl p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border hairline bg-paper px-2.5 py-1.5 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={
                        filteredApplicants.length > 0 &&
                        filteredApplicants.every((a) => selectedIds.includes(a.applicationId))
                      }
                      onChange={toggleSelectAllVisible}
                      className="h-3.5 w-3.5 accent-cobalt"
                    />
                    Select all ({filteredApplicants.length})
                  </label>

                  {(['ALL', 'APPLIED', 'SHORTLISTED', 'SELECTED', 'REJECTED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={cn(
                        'focus-ring rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                        statusFilter === tab
                          ? 'bg-obsidian text-white'
                          : 'border hairline bg-paper text-ink-secondary hover:bg-paper-muted'
                      )}
                    >
                      {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 text-ink-secondary">
                    Min Match%
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={minMatch}
                      onChange={(e) => setMinMatch(e.target.value)}
                      placeholder="75"
                      className="focus-ring h-8 w-16 rounded-lg border hairline bg-paper px-2 font-mono text-xs text-ink"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-ink-secondary">
                    Min ATS%
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={minAts}
                      onChange={(e) => setMinAts(e.target.value)}
                      placeholder="80"
                      className="focus-ring h-8 w-16 rounded-lg border hairline bg-paper px-2 font-mono text-xs text-ink"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-ink-secondary">
                    Min CGPA
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={10}
                      value={minCgpa}
                      onChange={(e) => setMinCgpa(e.target.value)}
                      placeholder="7.5"
                      className="focus-ring h-8 w-16 rounded-lg border hairline bg-paper px-2 font-mono text-xs text-ink"
                    />
                  </label>
                </div>
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t hairline pt-3">
                  <input
                    type="text"
                    value={bulkNote}
                    onChange={(e) => setBulkNote(e.target.value)}
                    placeholder="Optional note for selected candidates"
                    aria-label="Bulk status update note"
                    className="focus-ring h-8 min-w-48 flex-1 rounded-lg border hairline bg-paper px-2.5 text-xs text-ink"
                  />
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkTransition('SHORTLISTED')}
                    className="focus-ring h-8 rounded-lg bg-cobalt px-3 text-xs font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
                  >
                    Shortlist ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkTransition('SELECTED')}
                    className="focus-ring h-8 rounded-lg border border-signal-emerald-border bg-signal-emerald-soft px-3 text-xs font-medium text-signal-emerald disabled:opacity-50"
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => handleBulkTransition('REJECTED')}
                    className="focus-ring h-8 rounded-lg border border-signal-crimson-border bg-signal-crimson-soft px-3 text-xs font-medium text-signal-crimson disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>

            {filteredApplicants.length === 0 ? (
              <EmptyState
                title="No candidates match current filters"
                description="Relax one of your status, skill match, ATS, or CGPA thresholds."
              />
            ) : (
              /* Master-Detail Split View */
              <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
                {/* Left 5 cols: Candidate Queue */}
                <div className="panel-surface divide-y hairline overflow-hidden rounded-xl lg:col-span-5">
                  {filteredApplicants.map((applicant) => {
                    const isActive = activeApplicant?.applicationId === applicant.applicationId
                    return (
                      <div
                        key={applicant.applicationId}
                        className={cn(
                          'flex items-start gap-3 p-4 transition-colors',
                          isActive ? 'bg-cobalt-soft/60' : 'hover:bg-paper/80'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(applicant.applicationId)}
                          onChange={() => toggleSelect(applicant.applicationId)}
                          aria-label={`Select ${applicant.studentName}`}
                          className="mt-1 h-4 w-4 shrink-0 accent-cobalt"
                        />
                        <button
                          type="button"
                          onClick={() => setActiveAppId(applicant.applicationId)}
                          className="focus-ring min-w-0 flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-ink">
                              {applicant.studentName}
                            </span>
                            <ApplicationStatusBadge status={applicant.status} />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-ink-secondary">
                            {applicant.department || 'Dept unset'}
                            {applicant.cgpa !== null ? ` · CGPA ${applicant.cgpa.toFixed(2)}` : ''}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
                            <span className="rounded border hairline bg-paper-card px-1.5 py-0.5 text-ink">
                              Match {applicant.skillMatch.matchPercentage ?? '—'}%
                            </span>
                            {applicant.atsScore !== null && (
                              <span className="rounded border border-cobalt-border bg-cobalt-soft px-1.5 py-0.5 text-cobalt">
                                ATS {Number(applicant.atsScore).toFixed(0)}%
                              </span>
                            )}
                            <span
                              className={
                                applicant.eligibility.eligible
                                  ? 'text-signal-emerald'
                                  : 'text-signal-ochre'
                              }
                            >
                              {applicant.eligibility.eligible ? 'Eligible' : 'Unmet'}
                            </span>
                          </div>
                        </button>
                      </div>
                    )
                  })}
                </div>

                {/* Right 7 cols: Sticky Evaluation Dossier */}
                {activeApplicant && (() => {
                  const allowedNext: ApplicationStatus[] =
                    activeApplicant.status === 'APPLIED'
                      ? ['SHORTLISTED', 'REJECTED']
                      : activeApplicant.status === 'SHORTLISTED'
                      ? ['SELECTED', 'REJECTED']
                      : []
                  const draft = evalDrafts[activeApplicant.applicationId] ?? {
                    dsaScore: '',
                    systemDesignScore: '',
                    hrScore: '',
                    evaluationSummary: '',
                  }

                  return (
                    <div className="panel-surface space-y-5 rounded-xl p-6 lg:sticky lg:top-20 lg:col-span-7">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b hairline pb-4">
                        <div className="flex items-center gap-3.5">
                          <ProfileAvatar
                            name={activeApplicant.studentName}
                            hasPhoto={activeApplicant.hasPhoto}
                            photoUrl={activeApplicant.photoUrl}
                            size="md"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-lg font-semibold text-ink">
                                {activeApplicant.studentName}
                              </h2>
                              <ApplicationStatusBadge status={activeApplicant.status} />
                            </div>
                            <p className="mt-0.5 text-xs text-ink-secondary">
                              {activeApplicant.studentEmail}
                              {activeApplicant.department ? ` · ${activeApplicant.department}` : ''}
                              {activeApplicant.graduationYear ? ` · Class of ${activeApplicant.graduationYear}` : ''}
                              {activeApplicant.cgpa !== null ? ` · CGPA ${activeApplicant.cgpa.toFixed(2)}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {activeApplicant.hasResume && activeApplicant.resumeUrl && (
                            <a
                              href={activeApplicant.resumeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-soft px-3 text-xs font-medium text-cobalt hover:bg-cobalt hover:text-white"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Resume
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                            {formatDateTime(activeApplicant.appliedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border hairline bg-paper p-3.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-ink-secondary">Skill match</span>
                            <span className="font-mono font-semibold text-cobalt tabular-nums">
                              {activeApplicant.skillMatch.matchPercentage === null
                                ? 'Open'
                                : `${activeApplicant.skillMatch.matchPercentage}% (${activeApplicant.skillMatch.matchedCount}/${activeApplicant.skillMatch.requiredCount})`}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-ink-secondary">
                            {activeApplicant.skillMatch.explanation}
                          </p>
                        </div>

                        <div className="rounded-lg border hairline bg-paper p-3.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-ink-secondary">Academic eligibility</span>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 font-medium',
                                activeApplicant.eligibility.eligible
                                  ? 'text-signal-emerald'
                                  : 'text-signal-ochre'
                              )}
                            >
                              {activeApplicant.eligibility.eligible ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" />
                              )}
                              {activeApplicant.eligibility.eligible ? 'Eligible' : 'Unmet'}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-ink-secondary">
                            {activeApplicant.eligibility.summary}
                          </p>
                        </div>
                      </div>

                      {activeApplicant.coverNote && (
                        <p className="rounded-lg border hairline bg-paper px-3.5 py-2.5 text-xs text-ink-secondary">
                          <span className="font-semibold text-ink">Candidate note:</span>{' '}
                          {activeApplicant.coverNote}
                        </p>
                      )}

                      {/* Scorecard */}
                      <div className="rounded-xl border hairline bg-paper p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink">Interview scorecard (/10)</span>
                          <button
                            type="button"
                            disabled={savingEvalId === activeApplicant.applicationId}
                            onClick={() => handleSaveEvaluation(activeApplicant.applicationId)}
                            className="focus-ring inline-flex h-7 items-center gap-1 rounded-lg border hairline bg-paper-card px-2.5 text-[11px] font-medium text-cobalt hover:bg-cobalt-soft disabled:opacity-50"
                          >
                            <Save className="h-3 w-3" />
                            {savingEvalId === activeApplicant.applicationId ? 'Saving...' : 'Save scorecard'}
                          </button>
                        </div>
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-6">
                          <label className="text-[11px] text-ink-muted">
                            DSA
                            <input
                              type="number"
                              min={0}
                              max={10}
                              value={draft.dsaScore}
                              onChange={(e) =>
                                setEvalDrafts((prev) => ({
                                  ...prev,
                                  [activeApplicant.applicationId]: { ...draft, dsaScore: e.target.value },
                                }))
                              }
                              className="focus-ring mt-1 h-8 w-full rounded-lg border hairline bg-paper-card px-2 font-mono text-xs text-ink"
                            />
                          </label>
                          <label className="text-[11px] text-ink-muted">
                            Sys Design
                            <input
                              type="number"
                              min={0}
                              max={10}
                              value={draft.systemDesignScore}
                              onChange={(e) =>
                                setEvalDrafts((prev) => ({
                                  ...prev,
                                  [activeApplicant.applicationId]: {
                                    ...draft,
                                    systemDesignScore: e.target.value,
                                  },
                                }))
                              }
                              className="focus-ring mt-1 h-8 w-full rounded-lg border hairline bg-paper-card px-2 font-mono text-xs text-ink"
                            />
                          </label>
                          <label className="text-[11px] text-ink-muted">
                            HR
                            <input
                              type="number"
                              min={0}
                              max={10}
                              value={draft.hrScore}
                              onChange={(e) =>
                                setEvalDrafts((prev) => ({
                                  ...prev,
                                  [activeApplicant.applicationId]: { ...draft, hrScore: e.target.value },
                                }))
                              }
                              className="focus-ring mt-1 h-8 w-full rounded-lg border hairline bg-paper-card px-2 font-mono text-xs text-ink"
                            />
                          </label>
                          <label className="text-[11px] text-ink-muted sm:col-span-3">
                            Evaluation note
                            <input
                              type="text"
                              value={draft.evaluationSummary}
                              onChange={(e) =>
                                setEvalDrafts((prev) => ({
                                  ...prev,
                                  [activeApplicant.applicationId]: {
                                    ...draft,
                                    evaluationSummary: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Round performance notes"
                              className="focus-ring mt-1 h-8 w-full rounded-lg border hairline bg-paper-card px-2.5 text-xs text-ink"
                            />
                          </label>
                        </div>
                      </div>

                      {activeApplicant.hiringRounds && activeApplicant.hiringRounds.length > 0 && (
                        <div className="rounded-xl border hairline bg-paper p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-ink-muted">
                              Hiring rounds ({activeApplicant.hiringRounds.length} stages)
                            </span>
                            {activeApplicant.status === 'SHORTLISTED' &&
                              (activeApplicant.currentRoundIndex ?? 0) <
                                activeApplicant.hiringRounds.length - 1 && (
                                <button
                                  type="button"
                                  disabled={updatingId === activeApplicant.applicationId}
                                  onClick={() =>
                                    handleTransition(
                                      activeApplicant.applicationId,
                                      'SHORTLISTED',
                                      (activeApplicant.currentRoundIndex ?? 0) + 1
                                    )
                                  }
                                  className="focus-ring inline-flex h-7 items-center rounded-lg border border-cobalt-border bg-cobalt-soft px-3 text-[11px] font-medium text-cobalt hover:bg-cobalt hover:text-white disabled:opacity-50"
                                >
                                  Advance to Round {(activeApplicant.currentRoundIndex ?? 0) + 2}
                                </button>
                              )}
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {activeApplicant.hiringRounds.map((rnd, rIdx) => {
                              const curIdx = activeApplicant.currentRoundIndex ?? 0
                              const done =
                                activeApplicant.status === 'SELECTED' ||
                                (activeApplicant.status === 'SHORTLISTED' && rIdx < curIdx)
                              const active =
                                (activeApplicant.status === 'SHORTLISTED' && rIdx === curIdx) ||
                                (activeApplicant.status === 'APPLIED' && rIdx === 0)
                              return (
                                <span
                                  key={`${activeApplicant.applicationId}-rnd-${rIdx}`}
                                  className={cn(
                                    'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                                    done
                                      ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                                      : active
                                      ? 'border-cobalt-border bg-cobalt-soft text-cobalt'
                                      : 'hairline bg-paper-card text-ink-muted'
                                  )}
                                >
                                  {rIdx + 1}. {rnd}
                                </span>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {allowedNext.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 border-t hairline pt-4">
                          <input
                            type="text"
                            value={notes[activeApplicant.applicationId] || ''}
                            onChange={(e) =>
                              setNotes((prev) => ({
                                ...prev,
                                [activeApplicant.applicationId]: e.target.value,
                              }))
                            }
                            placeholder="Optional status note for student timeline"
                            className="focus-ring h-9 min-w-48 flex-1 rounded-lg border hairline bg-paper px-3 text-xs text-ink"
                          />
                          {allowedNext.map((target) => (
                            <button
                              key={target}
                              type="button"
                              disabled={updatingId === activeApplicant.applicationId}
                              onClick={() => handleTransition(activeApplicant.applicationId, target)}
                              className={cn(
                                'focus-ring h-9 rounded-lg px-3.5 text-xs font-medium disabled:opacity-50',
                                target === 'REJECTED'
                                  ? 'border border-signal-crimson-border bg-signal-crimson-soft text-signal-crimson'
                                  : 'bg-cobalt text-white hover:bg-cobalt-hover'
                              )}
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

                      <div className="border-t hairline pt-3">
                        <p className="text-xs font-medium text-ink-muted">Status history</p>
                        <ul className="mt-1.5 space-y-1 text-xs text-ink-secondary">
                          {activeApplicant.history.map((h) => (
                            <li key={h.id} className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                {h.fromStatus ? `${h.fromStatus} -> ${h.toStatus}` : h.toStatus} ·{' '}
                                {h.changedByName}
                                {h.note ? ` (${h.note})` : ''}
                              </span>
                              <span className="font-mono text-ink-muted tabular-nums">
                                {formatDateTime(h.changedAt)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        )}

        <MorphingDialog
          open={showCompare && selectedCompareList.length >= 2}
          onClose={() => setShowCompare(false)}
          title={`Side-by-side comparison (${selectedCompareList.length})`}
          subtitle="Compare academic standing, ATS compatibility, skill match, and round scorecards."
          maxWidth="max-w-5xl"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b hairline text-ink-muted">
                <tr>
                  <th className="py-2 pr-4 font-medium">Candidate</th>
                  <th className="px-3 py-2 font-medium">Branch / Year</th>
                  <th className="px-3 py-2 text-right font-medium">CGPA</th>
                  <th className="px-3 py-2 text-right font-medium">ATS %</th>
                  <th className="px-3 py-2 text-right font-medium">Skill Match</th>
                  <th className="px-3 py-2 text-right font-medium">DSA / Sys / HR</th>
                  <th className="pl-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y hairline">
                {selectedCompareList.map((c) => (
                  <tr key={c.applicationId}>
                    <td className="py-3 pr-4 font-semibold text-ink">{c.studentName}</td>
                    <td className="px-3 py-3 text-ink-secondary">
                      {c.department || '—'} {c.graduationYear ? `· ${c.graduationYear}` : ''}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {c.cgpa !== null ? c.cgpa.toFixed(2) : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-cobalt tabular-nums">
                      {c.atsScore !== null ? `${Number(c.atsScore).toFixed(0)}%` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {c.skillMatch.matchPercentage !== null ? `${c.skillMatch.matchPercentage}%` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {c.dsaScore ?? '–'} / {c.systemDesignScore ?? '–'} / {c.hrScore ?? '–'}
                    </td>
                    <td className="pl-3 py-3">
                      <ApplicationStatusBadge status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </MorphingDialog>
      </div>
    </WorkspaceShell>
  )
}
