import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClockAlert, Copy, Plus } from 'lucide-react'
import { recruiterApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PostingStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import type { CompanyProfileDto, PostingSummaryDto } from '@/types/api'

export function RecruiterPostingsPage() {
  const [postings, setPostings] = useState<PostingSummaryDto[]>([])
  const [company, setCompany] = useState<CompanyProfileDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [closeTarget, setCloseTarget] = useState<PostingSummaryDto | null>(null)
  const [closing, setClosing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [data, comp] = await Promise.all([
        recruiterApi.listPostings(),
        recruiterApi.getCompany().catch(() => null),
      ])
      setPostings(data)
      setCompany(comp)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load postings')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handlePublish = async (posting: PostingSummaryDto) => {
    setError(null)
    setMessage(null)
    try {
      const updated = await recruiterApi.publishPosting(posting.id)
      setPostings((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      setMessage(`Published "${updated.title}".`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to publish posting')
    }
  }

  const handleConfirmClose = async () => {
    if (!closeTarget) return
    setClosing(true)
    setError(null)
    setMessage(null)
    try {
      const updated = await recruiterApi.closePosting(closeTarget.id)
      setPostings((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      setMessage(`Closed "${updated.title}". New applications are disabled.`)
      setCloseTarget(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to close posting')
    } finally {
      setClosing(false)
    }
  }

  const handleClone = async (posting: PostingSummaryDto) => {
    setError(null)
    setMessage(null)
    try {
      const cloned = await recruiterApi.clonePosting(posting.id)
      setPostings((prev) => [cloned, ...prev])
      setMessage(`Cloned "${posting.title}" as a draft ("${cloned.title}").`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to clone posting')
    }
  }

  return (
    <WorkspaceShell
      title="Job postings"
      subtitle="Create, edit, clone, publish, and close your company's campus openings."
      actions={
        <Link
          to="/recruiter/postings/new"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-cobalt px-3.5 text-xs font-medium text-white hover:bg-cobalt-hover"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
          New posting
        </Link>
      }
    >
      <div className="space-y-4">
        {company && !company.verified && (
          <div className="flex items-start gap-2.5 rounded-xl border border-signal-ochre-border bg-signal-ochre-soft px-4 py-3 text-xs text-signal-ochre">
            <ClockAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold text-ink">Account awaiting placement officer verification</p>
              <p className="mt-0.5 text-ink-secondary">
                You can prepare draft postings now. Public publishing unlocks once the campus Placement Officer verifies your profile.
              </p>
            </div>
          </div>
        )}
        {message && <SuccessBanner message={message} />}
        {error && <ErrorBanner message={error} onRetry={load} />}

        {loading ? (
          <LoadingState label="Loading your postings" />
        ) : postings.length === 0 ? (
          <EmptyState
            title="No postings yet"
            description="Create a job or internship posting to define required skills and academic criteria."
            action={
              <Link
                to="/recruiter/postings/new"
                className="focus-ring inline-flex h-9 items-center rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover"
              >
                Create posting
              </Link>
            }
          />
        ) : (
          <div className="panel-surface overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b hairline bg-paper-muted text-ink-secondary">
                  <tr>
                    <th className="px-5 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Required skills</th>
                    <th className="px-4 py-3 text-right font-medium">Applicants</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y hairline">
                  {postings.map((posting) => (
                    <tr key={posting.id} className="hover:bg-paper/70">
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-ink">{posting.title}</p>
                        <p className="text-xs text-ink-muted">{posting.location}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <PostingTypeLabel type={posting.postingType} />
                      </td>
                      <td className="px-4 py-3.5">
                        <PostingStatusBadge status={posting.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-xs text-ink-secondary">
                          {posting.requiredSkills.length === 0
                            ? 'None specified'
                            : posting.requiredSkills.map((s) => s.name).join(', ')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-ink tabular-nums">
                        {posting.applicantCount}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            to={`/recruiter/postings/${posting.id}/applicants`}
                            className="focus-ring rounded-lg border hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-paper-muted"
                          >
                            Applicants
                          </Link>
                          <Link
                            to={`/recruiter/postings/${posting.id}/edit`}
                            className="focus-ring rounded-lg border hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-paper-muted"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleClone(posting)}
                            className="focus-ring inline-flex items-center gap-1 rounded-lg border hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-paper-muted"
                          >
                            <Copy className="h-3 w-3" />
                            Clone
                          </button>
                          {posting.status !== 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => handlePublish(posting)}
                              className="focus-ring rounded-lg bg-cobalt px-2.5 py-1 text-xs font-medium text-white hover:bg-cobalt-hover"
                            >
                              Publish
                            </button>
                          )}
                          {posting.status === 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => setCloseTarget(posting)}
                              className="focus-ring rounded-lg border border-signal-crimson-border bg-signal-crimson-soft px-2.5 py-1 text-xs font-medium text-signal-crimson"
                            >
                              Close
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={closeTarget !== null}
        title="Close this posting"
        description={
          closeTarget
            ? `Closing "${closeTarget.title}" hides it from public opportunities and stops new applications. Existing applicants remain accessible.`
            : ''
        }
        confirmLabel="Close posting"
        tone="danger"
        busy={closing}
        onConfirm={handleConfirmClose}
        onClose={() => setCloseTarget(null)}
      />
    </WorkspaceShell>
  )
}
