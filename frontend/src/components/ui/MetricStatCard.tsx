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
}: MetricStatCardProps) {
  const iconWrap =
    accent === 'saffron'
      ? 'bg-saffron-soft text-saffron-deep border-saffron-border'
      : accent === 'teal'
      ? 'bg-teal-soft text-teal border-teal-border'
      : 'bg-surface-muted text-navy border-navy/10'

  return (
    <SpotlightCard className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-navy-muted">{label}</p>
          <div className="mt-2">
            {displayText !== undefined ? (
              <p className="truncate text-lg font-medium text-navy">{displayText}</p>
            ) : (
              <NumberTicker
                value={value ?? 0}
                decimals={decimals}
                suffix={suffix}
                className={cn(
                  'text-3xl font-medium',
                  accent === 'teal'
                    ? 'text-teal'
                    : accent === 'saffron'
                    ? 'text-saffron-deep'
                    : 'text-navy'
                )}
              />
            )}
          </div>
          <p className="mt-1 font-mono text-xs text-navy-secondary tabular-nums">{caption}</p>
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
