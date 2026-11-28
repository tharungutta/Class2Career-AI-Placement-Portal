import { cn } from '@/lib/utils'

interface ProfileAvatarProps {
  name: string
  photoUrl?: string | null
  hasPhoto?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export function ProfileAvatar({
  name,
  photoUrl,
  hasPhoto = false,
  size = 'md',
  className,
}: ProfileAvatarProps) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'PP'

  const containerClasses = {
    sm: 'h-10 w-10 rounded-2xl text-xs',
    md: 'h-12 w-12 rounded-2xl text-sm',
    lg: 'h-20 w-20 rounded-3xl text-lg',
    xl: 'h-28 w-28 rounded-3xl text-xl',
  }[size]

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden border border-navy/15 bg-white font-medium text-navy shadow-sm ring-2 ring-saffron/20',
        !hasPhoto && 'bg-gradient-to-br from-teal-soft via-surface-card to-saffron-soft',
        containerClasses,
        className
      )}
    >
      {hasPhoto && photoUrl ? (
        <img
          src={photoUrl}
          alt={`${name} profile`}
          className="h-full w-full rounded-[inherit] object-contain object-center"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  )
}
