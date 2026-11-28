import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Inbox, Wifi } from 'lucide-react'
import { BrandLogo } from '@/components/ui/BrandLogo'

const BOUNCING_DOTS = [
  { color: '#5C0645', delay: '0ms' },
  { color: '#F15B4C', delay: '140ms' },
  { color: '#0f766e', delay: '280ms' },
  { color: '#d97706', delay: '420ms' },
] as const

export function LoadingState({ label = 'Loading data' }: { label?: string }) {
  const [visible, setVisible] = useState(false)
  const [slowNetwork, setSlowNetwork] = useState(false)

  useEffect(() => {
    const showTimer = window.setTimeout(() => setVisible(true), 1000)
    const slowTimer = window.setTimeout(() => setSlowNetwork(true), 3500)
    return () => {
      window.clearTimeout(showTimer)
      window.clearTimeout(slowTimer)
    }
  }, [])

  if (!visible) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-3xl border hairline bg-surface-card/95 px-6 py-12 text-center shadow-[0_1px_2px_rgba(15,27,45,0.04),0_8px_24px_-8px_rgba(15,27,45,0.06)]"
    >
      <div className="pp-logo-float inline-flex items-center rounded-2xl border hairline bg-surface-canvas/90 px-4 py-2.5 shadow-sm ring-1 ring-[#5C0645]/10">
        <BrandLogo size="sm" />
      </div>

      {/* Creative Staggered 4-Dot Bouncing Loader with Ground Shadows */}
      <div className="mt-6 flex items-end gap-3 px-2 pt-3" aria-hidden="true">
        {BOUNCING_DOTS.map((dot, idx) => (
          <div key={idx} className="flex flex-col items-center gap-1.5">
            <span
              className="pp-dot-bounce h-2.5 w-2.5 rounded-full shadow-sm"
              style={{
                backgroundColor: dot.color,
                animationDelay: dot.delay,
              }}
            />
            <span
              className="pp-shadow-pulse h-1 w-2.5 rounded-full bg-navy/35"
              style={{ animationDelay: dot.delay }}
            />
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm font-medium text-navy">{label}</p>
      {slowNetwork ? (
        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-3 py-0.5 text-xs text-saffron-deep">
          <Wifi className="h-3 w-3 shrink-0" strokeWidth={1.7} aria-hidden="true" />
          Connection looks slow — still syncing your data
        </p>
      ) : (
        <p className="mt-1 text-xs text-navy-muted">Syncing verified workspace data...</p>
      )}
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
