import { cn } from '@/lib/utils'

interface BrandLogoProps {
  size?: 'sm' | 'md'
  className?: string
}

/**
 * Class to Career logo mark (graduation cap over briefcase) paired cleanly
 * with bold typography on a transparent background.
 */
export function BrandLogo({ size = 'md', className }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'
  const textSize = size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap', className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSize, 'shrink-0')}
        aria-hidden="true"
      >
        {/* Graduation cap */}
        <path
          d="M32 6L4 19.5L32 33L60 19.5L32 6Z"
          fill="#5C0645"
        />
        <path
          d="M16 26.5V34.5C16 37.5 23.2 41 32 41C40.8 41 48 37.5 48 34.5V26.5L32 34L16 26.5Z"
          fill="#5C0645"
        />
        {/* Tassel */}
        <path
          d="M11 23V37"
          stroke="#F15B4C"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="11" cy="39" r="2.8" fill="#F15B4C" />
        <path d="M11 41L7.5 52H14.5L11 41Z" fill="#F15B4C" />

        {/* Briefcase handle */}
        <path
          d="M25 32.5V29.5C25 27.6 26.6 26 28.5 26H35.5C37.4 26 39 27.6 39 29.5V32.5"
          stroke="#F15B4C"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Briefcase body */}
        <rect
          x="16"
          y="33"
          width="32"
          height="24"
          rx="6"
          fill="#5C0645"
        />
        {/* Curved flap separator */}
        <path
          d="M16 40C21.5 44.2 42.5 44.2 48 40"
          stroke="#FAF7F2"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Clasp */}
        <rect x="29" y="38.5" width="6" height="7" rx="1.8" fill="#F15B4C" />
      </svg>

      <span className={cn(textSize, 'font-semibold tracking-tight text-[#230624]')}>
        Class to Career
      </span>
    </span>
  )
}
