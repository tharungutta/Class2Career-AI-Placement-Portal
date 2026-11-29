import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Eye, FileText, Search, ShieldCheck, X } from 'lucide-react'
import { adminApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import { formatDate } from '@/lib/utils'
import type { AdminStudentSummaryDto } from '@/types/api'

export function AdminStudentsPage() {
  const [students, setStudents] = useState<AdminStudentSummaryDto[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [resumeTarget, setResumeTarget] = useState<AdminStudentSummaryDto | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setStudents(await adminApi.students())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load students')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const normalized = query.trim().toLowerCase()
  const filtered = normalized
    ? students.filter(
        (s) =>
          s.fullName.toLowerCase().includes(normalized) ||
          s.email.toLowerCase().includes(normalized) ||
          (s.department || '').toLowerCase().includes(normalized) ||
          s.skills.some((sk) => sk.name.toLowerCase().includes(normalized))
      )
    : students

  return (
    <AppShell
      title="Registered students"
      subtitle="Browse all campus students signed into Class to Career along with academic details, verified skills, and resumes."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border hairline bg-surface-card p-4">
          <div className="relative min-w-64 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by student name, email, branch, or skill..."
              aria-label="Search students"
              className="focus-ring h-9 w-full rounded-xl border hairline bg-surface-canvas pl-9 pr-3 text-sm text-navy"
            />
          </div>
          <span className="font-mono text-xs text-navy-muted tabular-nums">
            {filtered.length} student{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        {error && <ErrorBanner message={error} onRetry={load} />}

        {loading ? (
          <LoadingState label="Loading registered students" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching students"
            description="Student accounts will appear here once registered or matching your search."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((student) => (
              <SpotlightCard key={student.userId} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <ProfileAvatar
                        name={student.fullName}
                        hasPhoto={student.hasPhoto}
                        photoUrl={student.photoUrl}
                        size="md"
                      />
                      <div>
                        <h2 className="text-base font-medium text-navy">{student.fullName}</h2>
                        <p className="text-xs text-navy-secondary">{student.email}</p>
                        <p className="mt-1 text-xs text-navy-muted">
                          {student.department || 'Branch unset'}
                          {student.graduationYear ? ` · Class of ${student.graduationYear}` : ''}
                          {student.cgpa !== null ? ` · CGPA ${Number(student.cgpa).toFixed(2)}` : ''}
                        </p>
                      </div>
                    </div>

                    {student.atsScore !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-teal-border bg-teal-soft px-2.5 py-0.5 font-mono text-xs font-medium text-teal tabular-nums">
                        <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
                        ATS {Number(student.atsScore).toFixed(0)}%
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {student.skills.length === 0 ? (
                      <span className="text-xs text-navy-muted">No verified skills added yet.</span>
                    ) : (
                      student.skills.map((skill) => (
                        <span
                          key={skill.id}
                          className="rounded-lg border hairline bg-surface-canvas px-2 py-0.5 text-xs text-navy-secondary"
                        >
                          {skill.name}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-navy-secondary tabular-nums">
                    <span>{student.applicationsCount} applied</span>
                    <span>·</span>
                    <span className="text-teal">{student.shortlistedCount} shortlisted</span>
                    <span>·</span>
                    <span className="text-emerald-700">{student.selectedCount} selected</span>
                    <span className="text-navy-muted">· Joined {formatDate(student.registeredAt)}</span>
                  </div>

                  {student.hasResume && student.resumeUrl ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setResumeTarget(student)}
                        className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-border bg-teal-soft px-2.5 font-medium text-teal hover:bg-teal hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Preview resume
                      </button>
                      <a
                        href={student.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-surface-canvas px-2.5 font-medium text-navy hover:bg-surface-muted"
                      >
                        <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : (
                    <span className="text-navy-muted">No resume uploaded</span>
                  )}
                </div>
              </SpotlightCard>
            ))}
          </div>
        )}

        {resumeTarget?.resumeUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${resumeTarget.fullName} resume preview`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-xs"
          >
            <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border hairline bg-surface-card shadow-2xl">
              <div className="flex items-center justify-between border-b hairline px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-semibold text-navy">
                    {resumeTarget.fullName} — {resumeTarget.resumeFilename || 'Resume.pdf'}
                  </h2>
                  <p className="text-xs text-navy-muted">{resumeTarget.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={resumeTarget.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-surface-canvas px-3 text-xs font-medium text-navy hover:bg-surface-muted"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open tab
                  </a>
                  <button
                    type="button"
                    onClick={() => setResumeTarget(null)}
                    aria-label="Close resume preview"
                    className="focus-ring rounded-lg border hairline p-1.5 text-navy hover:bg-surface-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <iframe
                title={`${resumeTarget.fullName} resume`}
                src={resumeTarget.resumeUrl}
                className="h-full w-full flex-1 bg-surface-canvas"
              />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
