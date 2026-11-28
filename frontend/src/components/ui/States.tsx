import { AlertCircle, CheckCircle2, Inbox } from 'lucide-react'

export function LoadingState({ label = 'Loading data' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border hairline bg-surface-card px-6 py-12 text-center"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-surface-subtle border-t-teal" />
      <p className="mt-3 text-sm text-navy-secondary">{label}</p>
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border hairline bg-surface-card px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-navy-muted">
        <Inbox className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <h3 className="mt-4 text-base font-medium text-navy">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-navy-secondary">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring rounded-full border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
        >
          Retry
        </button>
      )}
    </div>
  )
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 rounded-xl border border-teal-border bg-teal-soft px-4 py-3 text-sm text-teal"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      <span>{message}</span>
    </div>
  )
}
