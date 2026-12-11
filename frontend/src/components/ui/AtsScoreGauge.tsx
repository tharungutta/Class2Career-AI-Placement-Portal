import { cn } from '@/lib/utils'

interface AtsScoreGaugeProps {
  score: number | null
  grade?: string | null
  size?: number
  dark?: boolean
  className?: string
}

export function AtsScoreGauge({
  score,
  grade,
  size = 200,
  dark = false,
  className,
}: AtsScoreGaugeProps) {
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
          <path
            d="M 16 92 A 74 74 0 0 1 164 92"
            fill="none"
            strokeWidth="12"
            strokeLinecap="round"
            className={dark ? 'stroke-white/15' : 'stroke-paper-subtle'}
          />
          {score !== null && (
            <path
              d="M 16 92 A 74 74 0 0 1 164 92"
              fill="none"
              strokeWidth="12"
              strokeLinecap="round"
              stroke={eligible ? '#0E7C5B' : '#B45309'}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          )}
        </svg>

        <div className="absolute bottom-1 flex flex-col items-center text-center">
          {grade && score !== null && (
            <span
              className={cn(
                'font-mono text-[11px] font-medium',
                dark ? 'text-slate-400' : 'text-ink-muted'
              )}
            >
              Grade {grade}
            </span>
          )}
          <span
            className={cn(
              'font-mono text-3xl font-semibold tracking-tight tabular-nums',
              dark ? 'text-white' : 'text-ink'
            )}
          >
            {score === null ? '—' : `${safeScore.toFixed(1)}%`}
          </span>
        </div>
      </div>

      <span
        className={cn(
          'mt-2.5 inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium',
          score === null
            ? dark
              ? 'border-white/15 bg-white/5 text-slate-300'
              : 'hairline bg-paper-muted text-ink-muted'
            : eligible
            ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
            : 'border-cobalt-border bg-cobalt-soft text-cobalt'
        )}
      >
        {score === null
          ? 'Upload resume to run audit'
          : eligible
          ? 'Above 80% — Apply unlocked'
          : 'Below 80% — Apply locked'}
      </span>
    </div>
  )
}
