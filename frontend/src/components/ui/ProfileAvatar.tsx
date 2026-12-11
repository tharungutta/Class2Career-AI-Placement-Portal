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
    sm: 'h-8 w-8 rounded-lg text-xs',
    md: 'h-11 w-11 rounded-xl text-sm',
    lg: hasPhoto ? 'h-16 w-fit max-w-[96px] rounded-xl text-base' : 'h-16 w-16 rounded-xl text-base',
    xl: hasPhoto ? 'h-24 w-fit max-w-[128px] rounded-xl text-lg' : 'h-24 w-24 rounded-xl text-lg',
  }[size]

  const imgClasses =
    size === 'xl' || size === 'lg'
      ? 'block h-full w-auto max-w-full rounded-[inherit]'
      : 'block h-full w-full rounded-[inherit] object-cover object-[50%_15%]'

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden border hairline font-mono font-medium text-ink',
        hasPhoto ? 'bg-transparent' : 'bg-paper-muted',
        containerClasses,
        className
      )}
    >
      {hasPhoto && photoUrl ? (
        <img src={photoUrl} alt={`${name} profile`} className={imgClasses} />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  )
}
