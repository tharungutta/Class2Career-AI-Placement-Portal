import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * Adapted from React Bits BlurText (MIT License, https://reactbits.dev).
 * Creative word-by-word editorial blur-to-sharp entrance respecting prefers-reduced-motion.
 */
interface BlurTextProps {
  text: string
  className?: string
  as?: 'h1' | 'h2' | 'p' | 'span'
}

export function BlurText({ text, className, as = 'h1' }: BlurTextProps) {
  const reducedMotion = useReducedMotion()
  const words = text.split(' ')
  const Tag = as

  if (reducedMotion) {
    return <Tag className={className}>{text}</Tag>
  }

  return (
    <Tag className={cn('flex flex-wrap gap-x-[0.26em]', className)}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, filter: 'blur(6px)', y: 6 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{
            duration: 0.34,
            delay: Math.min(idx, 10) * 0.035,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  )
}
