import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * Adapted from Magic UI progress arc patterns (MIT License, https://magicui.design).
 * Displays semi-circular ATS score gauge styled cleanly in PlacementPath navy/teal/saffron tokens.
 */
interface AtsScoreGaugeProps {
  score: number | null
  grade?: string | null
  size?: number
  className?: string
}

export function AtsScoreGauge({ score, grade, size = 210, className }: AtsScoreGaugeProps) {
  const gradId = useId()
  const safeScore = score === null || score === undefined ? 0 : Math.max(0, Math.min(100, score))
  const eligible = score !== null && score > 80
  const radius = 74
  const circumference = Math.PI * radius
  const dashOffset = circumference - (safeScore / 100) * circumference

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div
        className="relative flex items-end justify-center"
        style={{ width: size, height: size * 0.6 }}
        role="img"
        aria-label={score === null ? 'No ATS score calculated yet' : `ATS Score ${safeScore.toFixed(1)}%`}
      >
        <svg viewBox="0 0 180 105" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={eligible ? '#0F766E' : '#D97706'} />
              <stop offset="100%" stopColor={eligible ? '#14B8A6' : '#B45309'} />
            </linearGradient>
          </defs>
          <path
            d="M 16 92 A 74 74 0 0 1 164 92"
            fill="none"
            strokeWidth="13"
            strokeLinecap="round"
            className="stroke-surface-subtle"
          />
          {score !== null && (
            <path
              d="M 16 92 A 74 74 0 0 1 164 92"
              fill="none"
              strokeWidth="13"
              strokeLinecap="round"
              stroke={`url(#${gradId})`}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          )}
        </svg>

        <div className="absolute bottom-1 flex flex-col items-center text-center">
          {grade && score !== null && (
            <span className="text-[11px] font-medium uppercase tracking-wider text-navy-muted">
              Grade {grade}
            </span>
          )}
          <span className="font-mono text-3xl font-semibold tracking-tight text-navy tabular-nums">
            {score === null ? '—' : `${safeScore.toFixed(1)}%`}
          </span>
        </div>
      </div>

      <span
        className={cn(
          'mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
          score === null
            ? 'hairline bg-surface-canvas text-navy-muted'
            : eligible
            ? 'border-teal-border bg-teal-soft text-teal'
            : 'border-saffron-border bg-saffron-soft text-saffron-deep'
        )}
      >
        {score === null
          ? 'Upload resume to scan'
          : eligible
          ? 'Above 80% · Apply unlocked'
          : 'Below 80% threshold · Apply locked'}
      </span>
    </div>
  )
}
