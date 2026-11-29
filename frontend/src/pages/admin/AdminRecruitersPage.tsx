import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Briefcase, Building2, CheckCircle2, ClockAlert, ExternalLink, MapPin, Search } from 'lucide-react'
import { adminApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { PostingStatusBadge, PostingTypeLabel } from '@/components/ui/StatusBadge'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { formatDate } from '@/lib/utils'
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
          ? `Verified ${r.companyName} (${r.fullName}). They can now publish postings publicly.`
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
    <AppShell
      title="Recruiters & Hiring Roles"
      subtitle="Approve recruiter partners before they publish roles publicly and inspect every company job opening."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border hairline bg-surface-card p-4">
          <div className="relative min-w-64 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by recruiter, company name, or job role..."
              aria-label="Search recruiters"
              className="focus-ring h-9 w-full rounded-xl border hairline bg-surface-canvas pl-9 pr-3 text-sm text-navy"
            />
          </div>
          <span className="font-mono text-xs text-navy-muted tabular-nums">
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
            description="Recruiter accounts and their company job roles will appear here."
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((recruiter) => (
              <SpotlightCard key={recruiter.userId} className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b hairline pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-medium text-navy">{recruiter.fullName}</h2>
                      <span className="inline-flex items-center gap-1 rounded-full border border-teal-border bg-teal-soft px-2.5 py-0.5 text-xs font-medium text-teal">
                        <Building2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        {recruiter.companyName}
                      </span>
                      <span
                        className={
                          recruiter.verified
                            ? 'inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800'
                            : 'inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800'
                        }
                      >
                        {recruiter.verified ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <ClockAlert className="h-3 w-3" />
                        )}
                        {recruiter.verified ? 'Verified' : 'Pending approval'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-navy-secondary">
                      {recruiter.email}
                      {recruiter.industry ? ` · ${recruiter.industry}` : ''}
                      {recruiter.location ? ` · ${recruiter.location}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-navy-muted">
                    {recruiter.website && (
                      <a
                        href={recruiter.website}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring inline-flex items-center gap-1 font-medium text-teal hover:underline"
                      >
                        Company site
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={busyId === recruiter.userId}
                      onClick={() => handleToggleVerify(recruiter)}
                      className={
                        recruiter.verified
                          ? 'focus-ring h-8 rounded-lg border hairline bg-surface-canvas px-3 text-xs font-medium text-navy-secondary hover:bg-surface-muted disabled:opacity-50'
                          : 'focus-ring h-8 rounded-lg bg-teal px-3 text-xs font-medium text-white hover:bg-teal-hover disabled:opacity-50'
                      }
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
                  <p className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-navy-secondary">
                    <Briefcase className="h-3.5 w-3.5 text-saffron-deep" />
                    Job roles ({recruiter.postings.length})
                  </p>

                  {recruiter.postings.length === 0 ? (
                    <p className="text-xs text-navy-muted">No job roles created by this recruiter yet.</p>
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {recruiter.postings.map((role) => (
                        <div
                          key={role.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border hairline bg-surface-canvas px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link
                                to={`/opportunities/${role.id}`}
                                className="focus-ring truncate font-medium text-navy hover:text-teal"
                              >
                                {role.title}
                              </Link>
                              <PostingTypeLabel type={role.postingType} />
                              <PostingStatusBadge status={role.status} />
                            </div>
                            <p className="mt-1 inline-flex items-center gap-2 text-[11px] text-navy-muted">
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
                            className="focus-ring inline-flex items-center gap-1 font-medium text-teal hover:underline"
                          >
                            View
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </SpotlightCard>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
