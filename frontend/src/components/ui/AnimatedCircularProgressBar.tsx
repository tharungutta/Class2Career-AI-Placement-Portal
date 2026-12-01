import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * Adapted from Magic UI's AnimatedCircularProgressBar (MIT License, https://magicui.design).
 * Features a cohesive teal-to-saffron gradient stroke driven by the backend SkillMatchDto response.
 */
interface AnimatedCircularProgressBarProps {
  value: number | null
  matchedCount?: number
  requiredCount?: number
  size?: number
  strokeWidth?: number
  gaugePrimaryColor?: string
  compact?: boolean
  className?: string
}

export function AnimatedCircularProgressBar({
  value,
  matchedCount = 0,
  requiredCount = 0,
  size = 142,
  strokeWidth = 8,
  gaugePrimaryColor,
  compact = false,
  className,
}: AnimatedCircularProgressBarProps) {
  const gradId = useId()
  const circumference = 2 * Math.PI * 42
  const currentPercent = value === null ? 0 : Math.max(0, Math.min(100, Math.round(value)))
  const strokeDashoffset = circumference - (currentPercent * circumference) / 100

  return (
    <div className={cn('inline-flex flex-col items-center gap-2', className)}>
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
        role="img"
        aria-label={
          value === null
            ? 'No required skills specified'
            : compact
              ? `${currentPercent}%`
              : `${currentPercent}% skill match, ${matchedCount} of ${requiredCount} skills matched`
        }
      >
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gaugePrimaryColor ?? '#0F766E'} />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <circle
            cx="50"
            cy="50"
            r="42"
            strokeWidth={strokeWidth}
            fill="none"
            className="stroke-surface-subtle"
          />
          {value !== null && (
            <circle
              cx="50"
              cy="50"
              r="42"
              strokeWidth={strokeWidth}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {value === null ? (
            <span className="px-3 text-xs font-medium leading-tight text-navy-muted">
              No skills set
            </span>
          ) : compact ? (
            <span
              className={cn(
                'font-mono font-semibold tracking-tight text-navy tabular-nums',
                size <= 54 ? 'text-[11px]' : 'text-base',
              )}
            >
              {currentPercent}%
            </span>
          ) : (
            <>
              <span className="font-mono text-2xl font-medium tracking-tight text-navy tabular-nums">
                {currentPercent}%
              </span>
              <span className="font-mono text-xs text-navy-muted tabular-nums">
                {matchedCount}/{requiredCount} matched
              </span>
            </>
          )}
        </div>
      </div>
      {value === null && !compact && (
        <p className="text-xs text-navy-muted">No required skills specified.</p>
      )}
    </div>
  )
}
