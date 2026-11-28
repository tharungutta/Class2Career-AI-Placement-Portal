import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, PlusCircle } from 'lucide-react'
import { recruiterApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { PostingStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import type { CompanyProfileDto, PlacementDriveDto, PostingSummaryDto } from '@/types/api'

export function RecruiterDashboardPage() {
  const [company, setCompany] = useState<CompanyProfileDto | null>(null)
  const [postings, setPostings] = useState<PostingSummaryDto[]>([])
  const [drives, setDrives] = useState<PlacementDriveDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [comp, posts, drv] = await Promise.all([
        recruiterApi.getCompany(),
        recruiterApi.listPostings(),
        recruiterApi.listDrives(),
      ])
      setCompany(comp)
      setPostings(posts)
      setDrives(drv)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load recruiter dashboard')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const publishedCount = postings.filter((p) => p.status === 'PUBLISHED').length
  const totalApplicants = postings.reduce((acc, p) => acc + p.applicantCount, 0)

  return (
    <AppShell
      title="Recruiter overview"
      subtitle={company ? `${company.companyName} · Manage postings, eligibility, and applicant shortlists.` : undefined}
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
      {loading ? (
        <LoadingState label="Loading recruiter overview" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Published openings</p>
              <p className="mt-2 font-mono text-3xl font-medium text-navy tabular-nums">
                {publishedCount}
              </p>
              <p className="mt-1 text-xs text-navy-secondary">Visible to students</p>
            </div>
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Total postings</p>
              <p className="mt-2 font-mono text-3xl font-medium text-navy tabular-nums">
                {postings.length}
              </p>
              <p className="mt-1 text-xs text-navy-secondary">Draft, published, closed</p>
            </div>
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Total applicants</p>
              <p className="mt-2 font-mono text-3xl font-medium text-navy tabular-nums">
                {totalApplicants}
              </p>
              <p className="mt-1 text-xs text-navy-secondary">Across your postings</p>
            </div>
            <div className="rounded-2xl border hairline bg-surface-card p-5">
              <p className="text-xs text-navy-muted">Scheduled drives</p>
              <p className="mt-2 font-mono text-3xl font-medium text-navy tabular-nums">
                {drives.length}
              </p>
              <p className="mt-1 text-xs text-navy-secondary">On placement calendar</p>
            </div>
          </div>

          <section className="rounded-2xl border hairline bg-surface-card p-6">
            <div className="flex items-center justify-between border-b hairline pb-4">
              <h2 className="text-base font-medium text-navy">Recent postings</h2>
              <Link
                to="/recruiter/postings"
                className="focus-ring text-xs font-medium text-teal hover:underline"
              >
                Manage all postings
              </Link>
            </div>

            {postings.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No postings created yet"
                  description="Create your first job or internship opening with required skills and optional eligibility rules."
                  action={
                    <Link
                      to="/recruiter/postings/new"
                      className="focus-ring inline-flex h-9 items-center rounded-lg bg-teal px-4 text-sm font-medium text-white hover:bg-teal-hover"
                    >
                      Create posting
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="mt-4 divide-y hairline">
                {postings.slice(0, 5).map((posting) => (
                  <div
                    key={posting.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-navy">{posting.title}</span>
                        <PostingTypeLabel type={posting.postingType} />
                        <PostingStatusBadge status={posting.status} />
                      </div>
                      <p className="mt-1 text-xs text-navy-muted">
                        {posting.location} · {posting.applicantCount} applicants
                      </p>
                    </div>
                    <Link
                      to={`/recruiter/postings/${posting.id}/applicants`}
                      className="focus-ring inline-flex items-center gap-1 rounded-lg border hairline bg-surface-canvas px-3 py-1.5 text-xs font-medium text-navy hover:bg-surface-muted"
                    >
                      Review applicants
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  )
}
