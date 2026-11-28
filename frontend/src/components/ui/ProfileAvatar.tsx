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
      .join('') || 'CC'

  const containerClasses = {
    sm: 'h-10 w-10 rounded-2xl text-xs',
    md: 'h-12 w-12 rounded-2xl text-sm',
    lg: hasPhoto ? 'h-20 w-fit max-w-[110px] rounded-3xl text-lg' : 'h-20 w-20 rounded-3xl text-lg',
    xl: hasPhoto ? 'h-32 w-fit max-w-[160px] rounded-3xl text-xl' : 'h-28 w-28 rounded-3xl text-xl',
  }[size]

  const imgClasses =
    size === 'xl' || size === 'lg'
      ? 'block h-full w-auto max-w-full rounded-[inherit]'
      : 'block h-full w-full rounded-[inherit] object-cover object-[50%_15%]'

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-navy/15 font-medium text-navy shadow-sm ring-2 ring-saffron/20',
        hasPhoto
          ? 'bg-transparent'
          : 'bg-gradient-to-br from-teal-soft via-surface-card to-saffron-soft',
        containerClasses,
        className
      )}
    >
      {hasPhoto && photoUrl ? (
        <img
          src={photoUrl}
          alt={`${name} profile`}
          className={imgClasses}
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  )
}
