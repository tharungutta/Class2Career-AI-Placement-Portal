import { cn } from '@/lib/utils'

interface AnimatedCircularProgressBarProps {
  value: number | null
  matchedCount?: number
  requiredCount?: number
  size?: number
  strokeWidth?: number
  gaugePrimaryColor?: string
  compact?: boolean
  dark?: boolean
  className?: string
}

export function AnimatedCircularProgressBar({
  value,
  matchedCount = 0,
  requiredCount = 0,
  size = 136,
  strokeWidth = 7,
  gaugePrimaryColor,
  compact = false,
  dark = false,
  className,
}: AnimatedCircularProgressBarProps) {
  const circumference = 2 * Math.PI * 42
  const currentPercent = value === null ? 0 : Math.max(0, Math.min(100, Math.round(value)))
  const strokeDashoffset = circumference - (currentPercent * circumference) / 100
  const strokeColor =
    gaugePrimaryColor ?? (currentPercent >= 75 ? '#0E7C5B' : currentPercent >= 40 ? '#1E293B' : '#B45309')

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
          <circle
            cx="50"
            cy="50"
            r="42"
            strokeWidth={strokeWidth}
            fill="none"
            className={dark ? 'stroke-white/15' : 'stroke-paper-subtle'}
          />
          {value !== null && (
            <circle
              cx="50"
              cy="50"
              r="42"
              strokeWidth={strokeWidth}
              fill="none"
              stroke={strokeColor}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {value === null ? (
            <span className={cn('px-3 text-xs font-medium leading-tight', dark ? 'text-slate-400' : 'text-ink-muted')}>
              No skills set
            </span>
          ) : compact ? (
            <span
              className={cn(
                'font-mono font-semibold tracking-tight tabular-nums',
                dark ? 'text-white' : 'text-ink',
                size <= 54 ? 'text-[11px]' : 'text-base'
              )}
            >
              {currentPercent}%
            </span>
          ) : (
            <>
              <span className={cn('font-mono text-2xl font-semibold tracking-tight tabular-nums', dark ? 'text-white' : 'text-ink')}>
                {currentPercent}%
              </span>
              <span className={cn('font-mono text-[11px] tabular-nums', dark ? 'text-slate-400' : 'text-ink-muted')}>
                {matchedCount}/{requiredCount} matched
              </span>
            </>
          )}
        </div>
      </div>
      {value === null && !compact && (
        <p className={cn('text-xs', dark ? 'text-slate-400' : 'text-ink-muted')}>No required skills specified.</p>
      )}
    </div>
  )
}
