import type { LucideIcon } from 'lucide-react'
import { SpotlightCard } from './SpotlightCard'
import { NumberTicker } from './NumberTicker'
import { cn } from '@/lib/utils'

/**
 * Adapted from 21st.dev Metric Card patterns (MIT License, https://21st.dev).
 * Combines warm festive saffron/teal accents with tabular numeric counters.
 */
interface MetricStatCardProps {
  label: string
  value?: number
  decimals?: number
  suffix?: string
  displayText?: string
  caption: string
  icon: LucideIcon
  accent?: 'teal' | 'saffron' | 'navy'
  active?: boolean
}

export function MetricStatCard({
  label,
  value,
  decimals = 0,
  suffix = '',
  displayText,
  caption,
  icon: Icon,
  accent = 'teal',
  active = false,
}: MetricStatCardProps) {
  const iconWrap =
    accent === 'saffron'
      ? 'bg-saffron-soft text-saffron-deep border-saffron-border'
      : accent === 'teal'
      ? 'bg-teal-soft text-teal border-teal-border'
      : 'bg-surface-muted text-navy border-navy/10'

  const activeSurface = active
    ? accent === 'saffron'
      ? 'border-saffron-border bg-saffron-soft/30 shadow-md'
      : accent === 'teal'
      ? 'border-teal-border bg-teal-soft/30 shadow-md'
      : 'border-navy/30 bg-surface-muted/45 shadow-md'
    : undefined

  return (
    <SpotlightCard className={cn('h-full p-5 transition-colors', activeSurface)}>
      <div className="flex h-full items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-navy-muted">{label}</p>
          <div className="mt-2 flex min-h-[2.25rem] items-baseline">
            {displayText !== undefined ? (
              <p className="truncate font-mono text-2xl font-medium leading-9 text-navy tabular-nums">
                {displayText}
              </p>
            ) : (
              <NumberTicker
                value={value ?? 0}
                decimals={decimals}
                suffix={suffix}
                className={cn(
                  'text-3xl font-medium leading-9',
                  accent === 'teal'
                    ? 'text-teal'
                    : accent === 'saffron'
                    ? 'text-saffron-deep'
                    : 'text-navy'
                )}
              />
            )}
          </div>
          <p className="mt-1.5 font-mono text-xs text-navy-secondary tabular-nums">{caption}</p>
        </div>
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
            iconWrap
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={1.6} />
        </span>
      </div>
    </SpotlightCard>
  )
}
