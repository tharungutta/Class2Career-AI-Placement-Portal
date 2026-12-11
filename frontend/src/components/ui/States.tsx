import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { AlertCircle, CheckCircle2, Wifi } from 'lucide-react'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { UndrawEmptyWorkspaceIllustration } from '@/assets/illustrations/Illustrations'

export function LoadingState({ label = 'Loading workspace' }: { label?: string }) {
  const reducedMotion = useReducedMotion()
  const [slowNetwork, setSlowNetwork] = useState(false)

  useEffect(() => {
    const slowTimer = window.setTimeout(() => setSlowNetwork(true), 4500)
    return () => {
      window.clearTimeout(slowTimer)
    }
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      className="panel-surface flex flex-col items-center justify-center rounded-xl px-6 py-12 text-center"
    >
      <div className="flex items-center gap-3">
        {!reducedMotion && (
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
            className="inline-block h-5 w-5 rounded-full border-2 border-paper-subtle border-t-cobalt"
            aria-hidden="true"
          />
        )}
        <BrandLogo size="sm" />
      </div>
      <div className="mt-4 h-1.5 w-44 overflow-hidden rounded-full bg-paper-subtle">
        <motion.div
          animate={reducedMotion ? undefined : { x: ['-100%', '220%'] }}
          transition={
            reducedMotion
              ? undefined
              : { duration: 1.15, repeat: Infinity, ease: [0.4, 0, 0.2, 1] }
          }
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-obsidian via-cobalt to-obsidian"
        />
      </div>
      <p className="mt-4 text-sm font-medium text-ink">{label}</p>
      {slowNetwork ? (
        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-signal-ochre-border bg-signal-ochre-soft px-2.5 py-1 text-xs text-signal-ochre">
          <Wifi className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
          Connection is slower than usual — syncing data
        </p>
      ) : (
        <p className="mt-1 text-xs text-ink-muted">Syncing verified records</p>
      )}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  illustration,
}: {
  title: string
  description: string
  action?: React.ReactNode
  illustration?: React.ReactNode
}) {
  return (
    <div className="panel-surface flex flex-col items-center justify-center rounded-xl px-6 py-10 text-center">
      {illustration ?? <UndrawEmptyWorkspaceIllustration />}
      <h3 className="mt-4 text-base font-medium text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-secondary">{description}</p>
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-signal-crimson-border bg-signal-crimson-soft px-4 py-3 text-sm text-signal-crimson"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring rounded-lg border border-signal-crimson-border bg-white px-3 py-1 text-xs font-medium text-signal-crimson hover:bg-signal-crimson-soft"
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
      className="flex items-center gap-2.5 rounded-xl border border-signal-emerald-border bg-signal-emerald-soft px-4 py-3 text-sm text-signal-emerald"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.6} />
      <span>{message}</span>
    </div>
  )
}
