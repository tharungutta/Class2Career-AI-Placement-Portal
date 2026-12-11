import React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

const EASE_CURVE = [0.22, 1, 0.36, 1] as const

/**
 * Clean typography heading render with zero loading text scramble/stutter.
 */
export function SplitText({
  text,
  as: Tag = 'h1',
  className,
}: {
  text: string
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  className?: string
  delay?: number
}) {
  return <Tag className={className}>{text}</Tag>
}

/**
 * Crisp static monospace numeric readout (no scramble flicker on load).
 */
export function DecryptedText({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  return <span className={cn('font-mono tabular-nums', className)}>{text}</span>
}

/**
 * React Bits inspired ScrollReveal wrapper respecting reduced-motion.
 */
export function ScrollReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const reducedMotion = useReducedMotion()

  if (reducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.36, delay, ease: EASE_CURVE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/**
 * Motion Primitives inspired TextMorph for stateful button & badge labels.
 */
export function TextMorph({
  children,
  className,
}: {
  children: string
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={children}
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
        transition={{ duration: reducedMotion ? 0 : 0.16, ease: EASE_CURVE }}
        className={cn('inline-block', className)}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  )
}
