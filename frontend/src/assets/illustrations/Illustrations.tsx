import { cn } from '@/lib/utils'

/**
 * Art-directed vector assets combining:
 * - Sculpted 3D isometric career badges (3D Icons style)
 * - Open Peeps editorial character scenes
 * - unDraw-inspired workflow & audit scenes
 * Harmonized to #1E293B Slate, #FCFBF8 Porcelain, #E9E6DF Warm Stone, #0E7C5B Emerald, and selective #DC3E26 Vermilion detail.
 */

export function IsometricCredentialIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={cn('h-14 w-14', className)} aria-hidden="true">
      <path d="M36 8L60 20.5V49.5L36 62L12 49.5V20.5L36 8Z" fill="#E9E6DF" stroke="#1E293B" strokeWidth="1.6" />
      <path d="M36 8L60 20.5L36 33L12 20.5L36 8Z" fill="#334155" />
      <path d="M36 33L60 20.5V49.5L36 62V33Z" fill="#475569" />
      <path d="M12 20.5L36 33V62L12 49.5V20.5Z" fill="#1E293B" />
      <path d="M19 38L23.5 42.5L30.5 34.5" stroke="#FCFBF8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="40" r="6" fill="#0E7C5B" stroke="#FCFBF8" strokeWidth="2" />
      <path d="M45.5 40L47.3 41.8L51 38" stroke="#FCFBF8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IsometricResumeShieldIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={cn('h-14 w-14', className)} aria-hidden="true">
      <rect x="14" y="10" width="36" height="48" rx="6" fill="#FCFBF8" stroke="#1E293B" strokeWidth="2" />
      <rect x="21" y="19" width="14" height="4" rx="2" fill="#DC3E26" />
      <path d="M21 29H43M21 36H39M21 43H32" stroke="#6B7280" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M48 28L60 33.2V43.5C60 50.8 54.9 56.5 48 58.5C41.1 56.5 36 50.8 36 43.5V33.2L48 28Z" fill="#1E293B" stroke="#FCFBF8" strokeWidth="2.2" />
      <path d="M43.5 43L46.8 46.3L53 39.8" stroke="#0E7C5B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IsometricOfferBriefcaseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={cn('h-14 w-14', className)} aria-hidden="true">
      <path d="M26 20V16C26 13.8 27.8 12 30 12H42C44.2 12 46 13.8 46 16V20" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="10" y="20" width="52" height="36" rx="8" fill="#1E293B" />
      <path d="M10 31C22 37 50 37 62 31" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="31" y="28" width="10" height="10" rx="2.5" fill="#DC3E26" />
      <circle cx="54" cy="50" r="9" fill="#0E7C5B" stroke="#FCFBF8" strokeWidth="2.4" />
      <path d="M50.3 50L52.9 52.6L58 47.4" stroke="#FCFBF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function OpenPeepsCareerScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" fill="none" className={cn('w-full max-w-[290px]', className)} aria-hidden="true">
      <rect x="10" y="14" width="300" height="172" rx="14" fill="#FCFBF8" stroke="#DAD6CC" strokeWidth="1.4" />
      <path d="M36 144H284" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
      {/* Laptop */}
      <path d="M174 144L188 108H254L240 144H174Z" fill="#1E293B" />
      <rect x="196" y="118" width="38" height="3.5" rx="1.75" fill="#DC3E26" />
      <rect x="196" y="126" width="26" height="3.5" rx="1.75" fill="#94A3B8" />
      {/* Editorial Open Peeps Student */}
      <circle cx="108" cy="64" r="21" fill="#FCFBF8" stroke="#1E293B" strokeWidth="2.2" />
      <path d="M87 58C87 44 98 37 110 37C121 37 130 45 129 58C119 52 99 52 87 58Z" fill="#1E293B" />
      <circle cx="102" cy="64" r="1.8" fill="#1E293B" />
      <circle cx="114" cy="64" r="1.8" fill="#1E293B" />
      <path d="M104 72C107 74.5 110.5 74.5 113.5 72" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      <path d="M72 144C72 112 87 92 108 92C129 92 144 112 144 144H72Z" fill="#334155" stroke="#1E293B" strokeWidth="2.2" />
      <path d="M96 92L108 106L120 92" stroke="#FCFBF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Floating Offer Card */}
      <rect x="166" y="34" width="118" height="52" rx="10" fill="#1E293B" />
      <circle cx="188" cy="60" r="11" fill="#0E7C5B" />
      <path d="M183.5 60L186.5 63L193 56.5" stroke="#FCFBF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="208" y="50" width="58" height="6" rx="3" fill="#FCFBF8" />
      <rect x="208" y="62" width="40" height="4.5" rx="2.25" fill="#94A3B8" />
    </svg>
  )
}

export function UndrawAuditIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 180" fill="none" className={cn('w-full max-w-[260px]', className)} aria-hidden="true">
      <rect x="20" y="16" width="154" height="146" rx="12" fill="#FCFBF8" stroke="#1E293B" strokeWidth="1.6" />
      <rect x="36" y="34" width="66" height="7" rx="3.5" fill="#1E293B" />
      <rect x="36" y="50" width="118" height="4.5" rx="2.25" fill="#DAD6CC" />
      <rect x="36" y="62" width="102" height="4.5" rx="2.25" fill="#DAD6CC" />
      <rect x="36" y="82" width="122" height="26" rx="6" fill="#E9E6DF" stroke="#DAD6CC" strokeWidth="1.2" />
      <rect x="46" y="92" width="64" height="6" rx="3" fill="#334155" />
      <rect x="36" y="118" width="122" height="26" rx="6" fill="#E7F5F0" stroke="#A7DEC9" strokeWidth="1.2" />
      <rect x="46" y="128" width="76" height="6" rx="3" fill="#0E7C5B" />
      <circle cx="206" cy="88" r="34" fill="#F3F1EC" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="206" cy="88" r="22" fill="#FCFBF8" stroke="#334155" strokeWidth="2" />
      <path d="M197 88L203 94L216 81" stroke="#0E7C5B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M231 113L252 134" stroke="#1E293B" strokeWidth="5.5" strokeLinecap="round" />
    </svg>
  )
}

export function UndrawEmptyWorkspaceIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 150" fill="none" className={cn('w-full max-w-[220px]', className)} aria-hidden="true">
      <rect x="20" y="20" width="200" height="110" rx="12" fill="#F3F1EC" stroke="#DAD6CC" strokeWidth="1.4" strokeDasharray="5 5" />
      <rect x="44" y="44" width="152" height="24" rx="6" fill="#FCFBF8" stroke="#1E293B" strokeWidth="1.2" />
      <circle cx="60" cy="56" r="4.5" fill="#334155" />
      <rect x="74" y="53" width="84" height="5" rx="2.5" fill="#DAD6CC" />
      <rect x="44" y="78" width="152" height="24" rx="6" fill="#FCFBF8" stroke="#DAD6CC" strokeWidth="1.2" />
      <circle cx="60" cy="90" r="4.5" fill="#0E7C5B" />
      <rect x="74" y="87" width="60" height="5" rx="2.5" fill="#E9E6DF" />
    </svg>
  )
}
