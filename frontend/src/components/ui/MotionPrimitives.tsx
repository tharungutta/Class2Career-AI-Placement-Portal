import React, { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const EASE_CURVE = [0.22, 1, 0.36, 1] as const

/**
 * Motion Primitives AnimatedTabs (shared-layout sliding pill indicator).
 */
export interface TabOption<T extends string> {
  label: string
  value: T
  badge?: string | number
}

export function AnimatedTabs<T extends string>({
  tabs,
  value,
  onChange,
  layoutGroupId,
  className,
  dark = false,
}: {
  tabs: readonly TabOption<T>[]
  value: T
  onChange: (value: T) => void
  layoutGroupId?: string
  className?: string
  dark?: boolean
}) {
  const generatedId = useId()
  const groupId = layoutGroupId ?? generatedId
  const reducedMotion = useReducedMotion()

  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-lg border p-1',
        dark
          ? 'border-white/10 bg-obsidian-raised'
          : 'hairline bg-paper-muted',
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              'focus-ring relative flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              active
                ? dark
                  ? 'text-white'
                  : 'text-ink'
                : dark
                ? 'text-slate-400 hover:text-white'
                : 'text-ink-secondary hover:text-ink'
            )}
          >
            {active && (
              <motion.span
                layoutId={`tab-bg-${groupId}`}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 34 }
                }
                className={cn(
                  'absolute inset-0 rounded-md border shadow-sm',
                  dark
                    ? 'border-white/15 bg-white/10'
                    : 'hairline bg-paper-card'
                )}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    'font-mono text-[11px] tabular-nums',
                    active ? 'text-cobalt' : 'text-ink-muted'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Motion Primitives TransitionPanel for smooth tab content swaps.
 */
export function TransitionPanel({
  activeKey,
  children,
  className,
}: {
  activeKey: string
  children: React.ReactNode
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={activeKey}
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
        transition={{ duration: reducedMotion ? 0 : 0.18, ease: EASE_CURVE }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

/**
 * Motion Primitives AccordionItem for expandable diagnostic/roadmap sections.
 */
export function AccordionItem({
  title,
  meta,
  defaultOpen = false,
  children,
  className,
}: {
  title: React.ReactNode
  meta?: React.ReactNode
  defaultOpen?: boolean
  children: React.ReactNode
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const reducedMotion = useReducedMotion()

  return (
    <div className={cn('rounded-xl border hairline bg-paper-card', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="focus-ring flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:bg-paper-muted/60"
      >
        <div className="min-w-0 flex-1 text-sm font-medium text-ink">{title}</div>
        <div className="flex shrink-0 items-center gap-2.5">
          {meta}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-ink-muted transition-transform duration-200',
              open && 'rotate-180'
            )}
            strokeWidth={1.6}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: EASE_CURVE }}
            className="overflow-hidden"
          >
            <div className="border-t hairline px-4 py-3.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * Motion Primitives MorphingDialog for clean modal / slide-over inspection.
 */
export function MorphingDialog({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-3xl',
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  maxWidth?: string
  children: React.ReactNode
}) {
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-obsidian/55 backdrop-blur-[2px]"
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: EASE_CURVE }}
            className={cn(
              'relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border hairline bg-paper-card shadow-2xl',
              maxWidth
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b hairline px-5 py-4">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-ink">{title}</h2>
                {subtitle && <p className="mt-0.5 truncate text-xs text-ink-secondary">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="focus-ring rounded-lg border hairline p-1.5 text-ink-muted hover:bg-paper-muted hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/**
 * Magic UI NumberTicker for smooth tabular numeric counters.
 */
export function NumberTicker({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  className,
}: {
  value: number
  decimals?: number
  suffix?: string
  prefix?: string
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  const [display, setDisplay] = useState(reducedMotion ? value : 0)
  const prevValue = useRef(reducedMotion ? value : 0)

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value)
      prevValue.current = value
      return
    }
    const start = prevValue.current
    const diff = value - start
    if (diff === 0) {
      setDisplay(value)
      return
    }
    const duration = 520
    let frame = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const current = start + diff * eased
      setDisplay(current)
      if (t < 1) {
        frame = requestAnimationFrame(tick)
      } else {
        setDisplay(value)
        prevValue.current = value
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, reducedMotion])

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-IN')

  return (
    <span className={cn('font-mono tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

/**
 * Magic UI Marquee for capability / skill showcase strip.
 */
export function Marquee({
  children,
  reverse = false,
  pauseOnHover = true,
  className,
  duration = '34s',
}: {
  children: React.ReactNode
  reverse?: boolean
  pauseOnHover?: boolean
  className?: string
  duration?: string
}) {
  return (
    <div
      style={{ '--duration': duration, '--gap': '1rem' } as React.CSSProperties}
      className={cn(
        'group flex overflow-hidden [--gap:1rem]',
        className
      )}
    >
      {[0, 1].map((copy) => (
        <div
          key={copy}
          aria-hidden={copy === 1}
          className={cn(
            'flex shrink-0 items-center justify-around gap-[var(--gap)] pr-[var(--gap)] animate-marquee',
            reverse && '[animation-direction:reverse]',
            pauseOnHover && 'group-hover:[animation-play-state:paused]'
          )}
        >
          {children}
        </div>
      ))}
    </div>
  )
}

/**
 * Magic UI AnimatedList for staggered live activity feeds.
 */
export function AnimatedList({
  children,
  className,
}: {
  children: React.ReactNode[]
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  return (
    <div className={cn('space-y-2', className)}>
      {children.map((child, idx) => (
        <motion.div
          key={idx}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reducedMotion ? 0 : 0.24,
            delay: reducedMotion ? 0 : Math.min(idx * 0.045, 0.25),
            ease: EASE_CURVE,
          }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  )
}
