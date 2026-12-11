import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Eye, FileText, Search, ShieldCheck } from 'lucide-react'
import { adminApi } from '@/api/endpoints'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { MorphingDialog } from '@/components/ui/MotionPrimitives'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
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
    <WorkspaceShell
      title="Registered students"
      subtitle="Campus student directory with academic standing, ATS scores, verified skills, and resumes."
    >
      <div className="space-y-5">
        <div className="panel-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
          <div className="relative min-w-64 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, branch, or skill"
              aria-label="Search students"
              className="focus-ring h-9 w-full rounded-lg border hairline bg-paper pl-9 pr-3 text-sm text-ink"
            />
          </div>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {filtered.length} student{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        {error && <ErrorBanner message={error} onRetry={load} />}

        {loading ? (
          <LoadingState label="Loading registered students" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching students"
            description="Student accounts appear here once registered or matching your search."
          />
        ) : (
          <div className="panel-surface divide-y hairline overflow-hidden rounded-xl">
            {filtered.map((student) => (
              <div
                key={student.userId}
                className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-start gap-3">
                    <ProfileAvatar
                      name={student.fullName}
                      hasPhoto={student.hasPhoto}
                      photoUrl={student.photoUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-ink">{student.fullName}</h2>
                        {student.atsScore !== null && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-cobalt-border bg-cobalt-soft px-2 py-0.5 font-mono text-[11px] font-medium text-cobalt tabular-nums">
                            <ShieldCheck className="h-3 w-3" />
                            ATS {Number(student.atsScore).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-secondary">{student.email}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {student.department || 'Branch unset'}
                        {student.graduationYear ? ` · Class of ${student.graduationYear}` : ''}
                        {student.cgpa !== null ? ` · CGPA ${Number(student.cgpa).toFixed(2)}` : ''}
                        {' · '}Joined {formatDate(student.registeredAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {student.skills.length === 0 ? (
                      <span className="text-xs text-ink-muted">No verified skills added yet.</span>
                    ) : (
                      student.skills.map((skill) => (
                        <span
                          key={skill.id}
                          className="rounded-md border hairline bg-paper px-2 py-0.5 text-xs text-ink-secondary"
                        >
                          {skill.name}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-4 text-xs">
                  <div className="flex items-center gap-2 font-mono text-ink-secondary tabular-nums">
                    <span>{student.applicationsCount} applied</span>
                    <span>·</span>
                    <span className="text-cobalt">{student.shortlistedCount} shortlist</span>
                    <span>·</span>
                    <span className="text-signal-emerald">{student.selectedCount} selected</span>
                  </div>

                  {student.hasResume && student.resumeUrl ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setResumeTarget(student)}
                        className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-cobalt-border bg-cobalt-soft px-3 font-medium text-cobalt hover:bg-cobalt hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                      <a
                        href={student.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-2.5 font-medium text-ink hover:bg-paper-muted"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : (
                    <span className="text-ink-muted">No resume</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <MorphingDialog
          open={Boolean(resumeTarget?.resumeUrl)}
          onClose={() => setResumeTarget(null)}
          title={
            resumeTarget
              ? `${resumeTarget.fullName} — ${resumeTarget.resumeFilename || 'Resume.pdf'}`
              : 'Resume preview'
          }
          subtitle={resumeTarget?.email}
          maxWidth="max-w-4xl"
        >
          {resumeTarget?.resumeUrl && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <a
                  href={resumeTarget.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in new tab
                </a>
              </div>
              <iframe
                title={`${resumeTarget.fullName} resume`}
                src={resumeTarget.resumeUrl}
                className="h-[68vh] w-full rounded-lg border hairline bg-paper"
              />
            </div>
          )}
        </MorphingDialog>
      </div>
    </WorkspaceShell>
  )
}
