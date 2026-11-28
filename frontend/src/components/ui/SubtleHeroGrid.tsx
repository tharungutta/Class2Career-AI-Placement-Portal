import React from 'react'

/**
 * Subtle architectural grid backdrop inspired by Aceternity UI's Grid Background (MIT License, https://ui.aceternity.com).
 * Keeps surface calm and ensures primary sign-in and browse actions remain unobstructed.
 */
export function SubtleHeroGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden border-b hairline bg-surface-canvas">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(15, 27, 45, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 27, 45, 0.05) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 35%, black 40%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 70% at 50% 35%, black 40%, transparent 100%)',
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}
