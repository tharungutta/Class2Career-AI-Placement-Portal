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
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'PP'

  const sizeClasses = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-12 w-12 text-sm',
    lg: 'h-16 w-16 text-lg',
    xl: 'h-20 w-20 text-xl',
  }[size]

  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-full border-2 border-saffron/30 bg-gradient-to-br from-teal-soft via-surface-card to-saffron-soft shadow-sm flex items-center justify-center font-medium text-navy',
        sizeClasses,
        className
      )}
    >
      {hasPhoto && photoUrl ? (
        <img
          src={photoUrl}
          alt={`${name} profile`}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  )
}
