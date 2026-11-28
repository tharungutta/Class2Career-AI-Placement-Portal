import { cn } from '@/lib/utils'

/**
 * Adapted from Magic UI BorderBeam (MIT License, https://magicui.design).
 * Renders a crisp warm saffron-to-teal top edge accent and subtle perimeter ring without overlapping inner card content.
 */
interface BorderBeamProps {
  className?: string
  size?: number
  duration?: number
  borderWidth?: number
  colorFrom?: string
  colorTo?: string
}

export function BorderBeam({ className }: BorderBeamProps) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-8 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-saffron/70 to-transparent',
          className
        )}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-saffron/20"
      />
    </>
  )
}
