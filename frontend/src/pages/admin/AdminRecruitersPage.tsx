import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Briefcase, Building2, CheckCircle2, ClockAlert, ExternalLink, MapPin, Search } from 'lucide-react'
import { adminApi } from '@/api/endpoints'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { PostingStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn, formatDate } from '@/lib/utils'
import type { AdminRecruiterSummaryDto } from '@/types/api'

export function AdminRecruitersPage() {
  const [recruiters, setRecruiters] = useState<AdminRecruiterSummaryDto[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setRecruiters(await adminApi.recruiters())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load recruiters')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleToggleVerify = async (r: AdminRecruiterSummaryDto) => {
    setBusyId(r.userId)
    setError(null)
    setMessage(null)
    try {
      const next = !r.verified
      await adminApi.verifyRecruiter(r.userId, next)
      setRecruiters((prev) =>
        prev.map((item) => (item.userId === r.userId ? { ...item, verified: next } : item))
      )
      setMessage(
        next
          ? `Verified ${r.companyName} (${r.fullName}). Public posting is unlocked.`
          : `Set ${r.companyName} back to pending approval.`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update verification status')
    } finally {
      setBusyId(null)
    }
  }

  const normalized = query.trim().toLowerCase()
  const filtered = normalized
    ? recruiters.filter(
        (r) =>
          r.fullName.toLowerCase().includes(normalized) ||
          r.email.toLowerCase().includes(normalized) ||
          r.companyName.toLowerCase().includes(normalized) ||
          r.postings.some((p) => p.title.toLowerCase().includes(normalized))
      )
    : recruiters

  return (
    <WorkspaceShell
      title="Recruiters & hiring roles"
      subtitle="Verify campus recruiter partners before postings go live and inspect active roles."
    >
      <div className="space-y-5">
        <div className="panel-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
          <div className="relative min-w-64 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by recruiter, company, or role"
              aria-label="Search recruiters"
              className="focus-ring h-9 w-full rounded-lg border hairline bg-paper pl-9 pr-3 text-sm text-ink"
            />
          </div>
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {filtered.length} recruiter{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        {message && <SuccessBanner message={message} />}
        {error && <ErrorBanner message={error} onRetry={load} />}

        {loading ? (
          <LoadingState label="Loading recruiters and job roles" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No recruiters found"
            description="Recruiter accounts and their company roles appear here."
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((recruiter) => (
              <div key={recruiter.userId} className="panel-surface rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b hairline pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-semibold text-ink">{recruiter.fullName}</h2>
                      <span className="inline-flex items-center gap-1 rounded-md border border-cobalt-border bg-cobalt-soft px-2 py-0.5 text-xs font-medium text-cobalt">
                        <Building2 className="h-3.5 w-3.5" />
                        {recruiter.companyName}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium',
                          recruiter.verified
                            ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                            : 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                        )}
                      >
                        {recruiter.verified ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <ClockAlert className="h-3 w-3" />
                        )}
                        {recruiter.verified ? 'Verified' : 'Pending approval'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {recruiter.email}
                      {recruiter.industry ? ` · ${recruiter.industry}` : ''}
                      {recruiter.location ? ` · ${recruiter.location}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-muted">
                    {recruiter.website && (
                      <a
                        href={recruiter.website}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring inline-flex items-center gap-1 font-medium text-cobalt hover:underline"
                      >
                        Company site
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={busyId === recruiter.userId}
                      onClick={() => handleToggleVerify(recruiter)}
                      className={cn(
                        'focus-ring h-8 rounded-lg px-3 text-xs font-medium disabled:opacity-50',
                        recruiter.verified
                          ? 'border hairline bg-paper text-ink-secondary hover:bg-paper-muted'
                          : 'bg-cobalt text-white hover:bg-cobalt-hover'
                      )}
                    >
                      {busyId === recruiter.userId
                        ? 'Saving...'
                        : recruiter.verified
                        ? 'Pause verification'
                        : 'Verify & approve'}
                    </button>
                    <span className="font-mono tabular-nums">
                      Joined {formatDate(recruiter.registeredAt)}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                    <Briefcase className="h-3.5 w-3.5 text-cobalt" />
                    Job roles ({recruiter.postings.length})
                  </p>

                  {recruiter.postings.length === 0 ? (
                    <p className="text-xs text-ink-muted">No job roles created yet.</p>
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {recruiter.postings.map((role) => (
                        <div
                          key={role.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border hairline bg-paper px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link
                                to={`/opportunities/${role.id}`}
                                className="focus-ring truncate font-medium text-ink hover:text-cobalt"
                              >
                                {role.title}
                              </Link>
                              <PostingTypeLabel type={role.postingType} />
                              <PostingStatusBadge status={role.status} />
                            </div>
                            <p className="mt-1 inline-flex items-center gap-2 text-[11px] text-ink-muted">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {role.location}
                              </span>
                              <span>·</span>
                              <span className="font-mono tabular-nums">
                                {role.applicantCount} applicant{role.applicantCount === 1 ? '' : 's'}
                              </span>
                              {role.applicationDeadline && (
                                <>
                                  <span>·</span>
                                  <span>Due {formatDate(role.applicationDeadline)}</span>
                                </>
                              )}
                            </p>
                          </div>

                          <Link
                            to={`/opportunities/${role.id}`}
                            className="focus-ring inline-flex items-center gap-1 font-medium text-cobalt hover:underline"
                          >
                            View
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  )
}
