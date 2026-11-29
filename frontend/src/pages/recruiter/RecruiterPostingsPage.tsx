import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClockAlert, Copy, PlusCircle } from 'lucide-react'
import { recruiterApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AppShell } from '@/components/layout/AppShell'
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
      setMessage(`Closed "${updated.title}". New applications are no longer accepted.`)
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
    <AppShell
      title="Job postings"
      subtitle="Create, edit, publish, and close your company's campus openings."
      actions={
        <Link
          to="/recruiter/postings/new"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal px-3.5 text-sm font-medium text-white hover:bg-teal-hover"
        >
          <PlusCircle className="h-4 w-4" strokeWidth={1.5} />
          New posting
        </Link>
      }
    >
      <div className="space-y-4">
        {company && !company.verified && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
            <ClockAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-medium">Account awaiting Admin verification</p>
              <p className="mt-0.5 text-amber-800/90">
                You can prepare draft postings anytime. Public publishing unlocks once the campus Placement Officer verifies your company profile.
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
            description="Create a job or internship posting to define required skills and eligibility criteria."
            action={
              <Link
                to="/recruiter/postings/new"
                className="focus-ring inline-flex h-9 items-center rounded-lg bg-teal px-4 text-sm font-medium text-white hover:bg-teal-hover"
              >
                Create posting
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border hairline bg-surface-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b hairline bg-surface-muted/60 text-xs font-medium text-navy-secondary">
                  <tr>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Skills</th>
                    <th className="px-5 py-3 text-right">Applicants</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y hairline">
                  {postings.map((posting) => (
                    <tr key={posting.id} className="hover:bg-surface-canvas/70">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-navy">{posting.title}</p>
                        <p className="text-xs text-navy-muted">{posting.location}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <PostingTypeLabel type={posting.postingType} />
                      </td>
                      <td className="px-5 py-3.5">
                        <PostingStatusBadge status={posting.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs text-navy-secondary tabular-nums">
                          {posting.requiredSkills.length === 0
                            ? 'None specified'
                            : posting.requiredSkills.map((s) => s.name).join(', ')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-sm text-navy tabular-nums">
                        {posting.applicantCount}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <Link
                            to={`/recruiter/postings/${posting.id}/applicants`}
                            className="focus-ring rounded-full border hairline bg-surface-canvas px-3 py-1 text-xs font-medium text-navy hover:bg-surface-muted"
                          >
                            Applicants
                          </Link>
                          <Link
                            to={`/recruiter/postings/${posting.id}/edit`}
                            className="focus-ring rounded-full border hairline bg-surface-canvas px-3 py-1 text-xs font-medium text-navy hover:bg-surface-muted"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleClone(posting)}
                            title="Clone as draft for a new drive"
                            className="focus-ring inline-flex items-center gap-1 rounded-full border hairline bg-surface-canvas px-3 py-1 text-xs font-medium text-navy hover:bg-surface-muted"
                          >
                            <Copy className="h-3 w-3" />
                            Clone
                          </button>
                          {posting.status !== 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => handlePublish(posting)}
                              className="focus-ring rounded-full bg-teal px-3 py-1 text-xs font-medium text-white hover:bg-teal-hover"
                            >
                              Publish
                            </button>
                          )}
                          {posting.status === 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => setCloseTarget(posting)}
                              className="focus-ring rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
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
            ? `Closing "${closeTarget.title}" hides it from the public opportunities list and prevents new student applications. Existing applicants remain accessible.`
            : ''
        }
        confirmLabel="Close posting"
        tone="danger"
        busy={closing}
        onConfirm={handleConfirmClose}
        onClose={() => setCloseTarget(null)}
      />
    </AppShell>
  )
}
