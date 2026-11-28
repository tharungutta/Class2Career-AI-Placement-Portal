import React from 'react'
import { cn } from '@/lib/utils'

/**
 * Adapted from Magic UI ShimmerButton (MIT License, https://magicui.design).
 * Styled in deep teal with a subtle warm saffron-ivory sheen for primary actions.
 */
interface ShimmerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  variant?: 'teal' | 'navy'
}

export function ShimmerButton({
  children,
  className,
  variant = 'teal',
  ...props
}: ShimmerButtonProps) {
  return (
    <button
      className={cn(
        'focus-ring group relative inline-flex h-10 items-center justify-center gap-2 overflow-hidden rounded-xl px-5 text-sm font-medium text-white shadow-sm transition-colors disabled:pointer-events-none disabled:opacity-60',
        variant === 'teal'
          ? 'bg-teal hover:bg-teal-hover'
          : 'bg-navy hover:bg-navy/90',
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -translate-x-full bg-gradient-to-r from-transparent via-amber-100/25 to-transparent transition-transform duration-700 group-hover:translate-x-[240%]"
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  )
}
