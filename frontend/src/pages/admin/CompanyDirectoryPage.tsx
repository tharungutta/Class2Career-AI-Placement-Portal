import { useCallback, useEffect, useState } from 'react'
import { Building2, ExternalLink, MapPin } from 'lucide-react'
import { companyApi } from '@/api/endpoints'
import { AppShell } from '@/components/layout/AppShell'
import { InViewFade } from '@/components/ui/InViewFade'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/States'
import type { CompanyProfileDto } from '@/types/api'

export function CompanyDirectoryPage() {
  const [companies, setCompanies] = useState<CompanyProfileDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await companyApi.list()
      setCompanies(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load company directory')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <AppShell
      title="Company directory"
      subtitle="Recruiting organizations registered on PlacementPath and their active campus openings."
    >
      {loading ? (
        <LoadingState label="Loading partner companies" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : companies.length === 0 ? (
        <EmptyState
          title="No companies listed yet"
          description="Companies appear here once recruiters complete their organization profiles."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {companies.map((company, idx) => (
            <InViewFade key={company.recruiterId} delay={Math.min(idx, 5) * 0.04}>
              <SpotlightCard className="h-full p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-saffron-deep" strokeWidth={1.5} />
                      <h2 className="text-lg font-medium text-navy">{company.companyName}</h2>
                    </div>
                    <p className="mt-1 text-xs text-navy-secondary">
                      {company.industry || 'Technology'}
                      {company.location ? ` · ${company.location}` : ''}
                    </p>
                  </div>

                  <span className="rounded-lg border border-teal-border bg-teal-soft px-2.5 py-1 font-mono text-xs font-medium text-teal tabular-nums">
                    {company.publishedOpeningsCount}{' '}
                    {company.publishedOpeningsCount === 1 ? 'opening' : 'openings'}
                  </span>
                </div>

                {company.description && (
                  <p className="mt-3 text-sm leading-relaxed text-navy-secondary">
                    {company.description}
                  </p>
                )}

                <div className="mt-4 border-t hairline pt-3">
                  <p className="text-xs font-medium text-navy-muted">Published roles</p>
                  {company.activeRoles.length === 0 ? (
                    <p className="mt-1 text-xs text-navy-muted">No active openings right now</p>
                  ) : (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {company.activeRoles.map((roleTitle, i) => (
                        <span
                          key={`${company.recruiterId}-${i}`}
                          className="rounded-lg border hairline bg-surface-canvas px-2 py-0.5 text-xs text-navy"
                        >
                          {roleTitle}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-navy-muted">
                  {company.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {company.location}
                    </span>
                  )}
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="focus-ring inline-flex items-center gap-1 font-medium text-teal hover:underline"
                    >
                      Website
                      <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                    </a>
                  )}
                  {company.contactEmail && <span>{company.contactEmail}</span>}
                </div>
              </SpotlightCard>
            </InViewFade>
          ))}
        </div>
      )}
    </AppShell>
  )
}
