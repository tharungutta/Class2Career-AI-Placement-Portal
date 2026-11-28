import React from 'react'
import { cn } from '@/lib/utils'

/**
 * Adapted from Magic UI BorderBeam (MIT License, https://magicui.design).
 * Uses a restrained warm saffron-to-teal accent loop around featured cards.
 */
interface BorderBeamProps {
  className?: string
  size?: number
  duration?: number
  borderWidth?: number
  colorFrom?: string
  colorTo?: string
}

export function BorderBeam({
  className,
  size = 200,
  duration = 9,
  borderWidth = 1.5,
  colorFrom = '#D97706',
  colorTo = '#0F766E',
}: BorderBeamProps) {
  return (
    <div
      aria-hidden="true"
      style={
        {
          '--size': size,
          '--duration': `${duration}s`,
          '--border-width': borderWidth,
          '--color-from': colorFrom,
          '--color-to': colorTo,
        } as React.CSSProperties
      }
      className={cn(
        'pointer-events-none absolute inset-0 rounded-[inherit] [border:calc(var(--border-width)*1px)_solid_transparent]',
        '![mask-clip:padding-box,border-box] ![mask-composite:intersect] [mask:linear-gradient(transparent,transparent),linear-gradient(white,white)]',
        'after:absolute after:aspect-square after:w-[calc(var(--size)*1px)] after:animate-border-beam after:[background:linear-gradient(to_left,var(--color-from),var(--color-to),transparent)] after:[offset-anchor:90%_50%] after:[offset-path:rect(0_auto_auto_0_round_calc(var(--size)*1px))]',
        className
      )}
    />
  )
}
