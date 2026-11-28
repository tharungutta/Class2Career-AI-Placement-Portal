import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * Adapted from Motion Primitives AnimatedBackground / Tabs (MIT License, https://motion-primitives.com).
 * Provides smooth layoutId pill transitions across segmented controls.
 */
export interface TabOption<T extends string> {
  label: string
  value: T
}

interface AnimatedTabsProps<T extends string> {
  tabs: readonly TabOption<T>[]
  value: T
  onChange: (value: T) => void
  layoutGroupId: string
  className?: string
}

export function AnimatedTabs<T extends string>({
  tabs,
  value,
  onChange,
  layoutGroupId,
  className,
}: AnimatedTabsProps<T>) {
  const reducedMotion = useReducedMotion()

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-xl border hairline bg-surface-canvas p-1',
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            aria-pressed={active}
            className={cn(
              'focus-ring relative flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              active ? 'text-navy' : 'text-navy-secondary hover:text-navy'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 rounded-lg border border-saffron/25 bg-surface-card shadow-sm"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
          </button>
        )
      })}
    </div>
  )
}
