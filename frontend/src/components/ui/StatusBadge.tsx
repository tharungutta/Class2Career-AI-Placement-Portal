import { AlertCircle, CheckCircle2 } from 'lucide-react'
import type { ApplicationStatus, PostingStatus, PostingType } from '@/types/api'
import { cn } from '@/lib/utils'

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const styles: Record<ApplicationStatus, string> = {
    APPLIED: 'border-paper-subtle bg-paper-muted text-ink-secondary',
    SHORTLISTED: 'border-cobalt-border bg-cobalt-soft text-cobalt',
    SELECTED: 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald',
    REJECTED: 'border-signal-crimson-border bg-signal-crimson-soft text-signal-crimson',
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
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        styles[status]
      )}
    >
      {labels[status]}
    </span>
  )
}

export function PostingStatusBadge({ status }: { status: PostingStatus }) {
  const styles: Record<PostingStatus, string> = {
    DRAFT: 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre',
    PUBLISHED: 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald',
    CLOSED: 'border-paper-subtle bg-paper-muted text-ink-muted',
  }
  const labels: Record<PostingStatus, string> = {
    DRAFT: 'Draft',
    PUBLISHED: 'Published',
    CLOSED: 'Closed',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        styles[status]
      )}
    >
      {labels[status]}
    </span>
  )
}

export function PostingTypeLabel({ type }: { type: PostingType }) {
  return (
    <span className="inline-flex items-center rounded-md border hairline bg-paper-muted px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
      {type === 'INTERNSHIP' ? 'Internship' : 'Full-time'}
    </span>
  )
}

export function EligibilityBadge({
  eligible,
  unmetLabel = 'Eligibility unmet',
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
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium',
        eligible
          ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
          : 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
      )}
    >
      {eligible ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
      ) : (
        <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  )
}
