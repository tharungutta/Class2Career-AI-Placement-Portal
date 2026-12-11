import { cn } from '@/lib/utils'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  inverted?: boolean
  className?: string
}

export function BrandLogo({ size = 'md', inverted = false, className }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-9 w-9' : 'h-7 w-7'
  const textSize =
    size === 'sm'
      ? 'text-sm'
      : size === 'lg'
      ? 'text-xl tracking-tight'
      : 'text-base tracking-tight'

  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap select-none', className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSize, 'shrink-0')}
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="7"
          fill={inverted ? '#FFFFFF' : '#1E293B'}
        />
        <path
          d="M9 21V11L16 8L23 11V21"
          stroke={inverted ? '#1E293B' : '#FFFFFF'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 16.5L15 19.5L21 13.5"
          stroke="#DC3E26"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span
        className={cn(
          textSize,
          'font-display font-semibold',
          inverted ? 'text-white' : 'text-ink'
        )}
      >
        Class to Career
      </span>
    </span>
  )
}
