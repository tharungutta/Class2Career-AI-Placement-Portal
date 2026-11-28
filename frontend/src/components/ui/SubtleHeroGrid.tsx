import React from 'react'

/**
 * Architectural dot/grid backdrop with warm ambient spotlight inspired by Aceternity UI (MIT License, https://ui.aceternity.com).
 * Customized to the warm ivory, deep navy, teal, and saffron-gold PlacementPath palette.
 */
export function SubtleHeroGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden border-b hairline bg-surface-canvas">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 55% at 22% 15%, rgba(217, 119, 6, 0.11), transparent 65%), radial-gradient(ellipse 55% 50% at 82% 20%, rgba(15, 118, 110, 0.11), transparent 65%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(15, 27, 45, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 27, 45, 0.045) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage: 'radial-gradient(ellipse 85% 75% at 50% 30%, black 40%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 85% 75% at 50% 30%, black 40%, transparent 100%)',
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}
