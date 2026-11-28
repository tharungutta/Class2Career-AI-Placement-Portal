import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * Adapted from Magic UI NumberTicker (MIT License, https://magicui.design).
 * Smoothly animates tabular numbers while respecting prefers-reduced-motion.
 */
interface NumberTickerProps {
  value: number
  decimals?: number
  suffix?: string
  prefix?: string
  className?: string
}

export function NumberTicker({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  className,
}: NumberTickerProps) {
  const reducedMotion = useReducedMotion()
  const [displayValue, setDisplayValue] = useState(reducedMotion ? value : 0)

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(value)
      return
    }

    let rafId = 0
    const duration = 520
    const startTime = performance.now()
    const startVal = 0

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(startVal + (value - startVal) * eased)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value, reducedMotion])

  const formatted = decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue).toString()

  return (
    <span className={cn('font-mono tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
