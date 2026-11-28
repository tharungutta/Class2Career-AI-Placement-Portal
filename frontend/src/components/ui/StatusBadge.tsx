import { AlertCircle, CheckCircle2 } from 'lucide-react'
import type { ApplicationStatus, PostingStatus, PostingType } from '@/types/api'
import { cn } from '@/lib/utils'

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const styles: Record<ApplicationStatus, string> = {
    APPLIED: 'border-slate-300 bg-surface-muted text-navy',
    SHORTLISTED: 'border-teal-border bg-teal-soft text-teal',
    SELECTED: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    REJECTED: 'border-red-200 bg-red-50 text-red-700',
  }
  const labels: Record<ApplicationStatus, string> = {
    APPLIED: 'Applied',
    SHORTLISTED: 'Shortlisted',
    SELECTED: 'Selected',
    REJECTED: 'Rejected',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles[status]
      )}
    >
      {labels[status]}
    </span>
  )
}

export function PostingStatusBadge({ status }: { status: PostingStatus }) {
  const styles: Record<PostingStatus, string> = {
    DRAFT: 'border-amber-200 bg-amber-50 text-amber-800',
    PUBLISHED: 'border-teal-border bg-teal-soft text-teal',
    CLOSED: 'border-slate-300 bg-surface-muted text-navy-muted',
  }
  const labels: Record<PostingStatus, string> = {
    DRAFT: 'Draft',
    PUBLISHED: 'Published',
    CLOSED: 'Closed',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles[status]
      )}
    >
      {labels[status]}
    </span>
  )
}

export function PostingTypeLabel({ type }: { type: PostingType }) {
  return (
    <span className="inline-flex items-center rounded-full border hairline bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-navy-secondary">
      {type === 'INTERNSHIP' ? 'Internship' : 'Full-time'}
    </span>
  )
}

export function EligibilityBadge({
  eligible,
  unmetLabel = 'Eligibility unmet',
  pill = false,
}: {
  eligible: boolean
  unmetLabel?: string
  pill?: boolean
}) {
  const label = eligible ? 'Eligible' : unmetLabel
  return (
    <span
      aria-label={`Academic eligibility: ${label}`}
      className={cn(
        'inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-medium',
        pill ? 'rounded-full px-2.5' : 'rounded-lg',
        eligible
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      )}
    >
      {eligible ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      ) : (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  )
}
