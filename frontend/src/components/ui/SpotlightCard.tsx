import React, { useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Adapted from Aceternity UI Card Spotlight (MIT License, https://ui.aceternity.com).
 * Uses smooth rounded-3xl corners and a soft dual-layer perimeter highlight.
 */
interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  spotlightColor?: string
}

export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(15, 118, 110, 0.07)',
  ...props
}: SpotlightCardProps) {
  const divRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [opacity, setOpacity] = useState(0)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return
    const rect = divRef.current.getBoundingClientRect()
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        'card-elevated relative overflow-hidden rounded-3xl border border-navy/10 bg-surface-card shadow-[0_8px_28px_-14px_rgba(15,27,45,0.12)] ring-1 ring-inset ring-white/80 transition-colors duration-200 hover:border-teal/30',
        className
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(420px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 45%)`,
        }}
      />
      <div className="relative z-10 h-full rounded-[inherit]">{children}</div>
    </div>
  )
}
