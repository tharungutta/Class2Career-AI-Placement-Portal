import React, { useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Magic UI OrbitingCircles — Live verified skill constellation.
 */
export function OrbitingSkillCluster() {
  const reducedMotion = useReducedMotion()
  const innerSkills = ['Java 17', 'MySQL', 'Spring']
  const outerSkills = ['React TS', 'Docker', 'DSA', 'REST']

  return (
    <div className="relative mx-auto flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
      {/* Rings */}
      <div className="absolute h-36 w-36 rounded-full border border-dashed border-ink/15" />
      <div className="absolute h-60 w-60 rounded-full border border-ink/10 sm:h-64 sm:w-64" />

      {/* Center Core */}
      <div className="z-10 flex h-20 w-20 flex-col items-center justify-center rounded-2xl bg-obsidian text-center text-white shadow-lg ring-4 ring-paper-muted">
        <span className="font-mono text-[10px] font-medium text-slate-300">ATS &gt;80%</span>
        <span className="font-display text-sm font-bold">Ready</span>
      </div>

      {/* Inner Orbit */}
      <div
        className={cn(
          'pointer-events-none absolute inset-0 flex items-center justify-center',
          !reducedMotion && 'animate-orbit-spin'
        )}
        style={{ '--orbit-duration': '22s' } as React.CSSProperties}
      >
        {innerSkills.map((label, idx) => {
          const angle = (idx / innerSkills.length) * 360
          return (
            <div
              key={label}
              className="absolute"
              style={{ transform: `rotate(${angle}deg) translateX(72px) rotate(-${angle}deg)` }}
            >
              <span
                className={cn(
                  'inline-block rounded-md border hairline bg-paper-card px-2 py-0.5 font-mono text-[10px] font-medium text-ink shadow-sm',
                  !reducedMotion && 'animate-orbit-counter'
                )}
                style={{ '--orbit-duration': '22s' } as React.CSSProperties}
              >
                {label}
              </span>
            </div>
          )
        })}
      </div>

      {/* Outer Orbit */}
      <div
        className={cn(
          'pointer-events-none absolute inset-0 flex items-center justify-center',
          !reducedMotion && 'animate-orbit-counter'
        )}
        style={{ '--orbit-duration': '34s' } as React.CSSProperties}
      >
        {outerSkills.map((label, idx) => {
          const angle = (idx / outerSkills.length) * 360 + 20
          return (
            <div
              key={label}
              className="absolute"
              style={{ transform: `rotate(${angle}deg) translateX(120px) rotate(-${angle}deg)` }}
            >
              <span
                className={cn(
                  'inline-block rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 font-mono text-[10px] font-medium text-signal-emerald shadow-sm',
                  !reducedMotion && 'animate-orbit-spin'
                )}
                style={{ '--orbit-duration': '34s' } as React.CSSProperties}
              >
                {label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Magic UI BentoGrid + BentoCard with asymmetric spans.
 */
export function BentoGrid({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('grid gap-5 lg:grid-cols-12', className)}>
      {children}
    </div>
  )
}

export function BentoCard({
  eyebrow,
  title,
  description,
  children,
  dark = false,
  className,
}: {
  eyebrow: string
  title: string
  description: string
  children: React.ReactNode
  dark?: boolean
  className?: string
}) {
  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'flex flex-col justify-between overflow-hidden rounded-2xl border p-6 transition-shadow hover:shadow-md',
        dark
          ? 'border-ink/15 bg-paper-muted/50 text-ink'
          : 'hairline bg-paper-card text-ink',
        className
      )}
    >
      <div>
        <span className="font-mono text-[11px] font-semibold text-ink-muted">
          {eyebrow}
        </span>
        <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
          {description}
        </p>
      </div>
      <div className="mt-5">{children}</div>
    </motion.article>
  )
}

/**
 * Magic UI animated luminous edge beam accent for featured cards.
 */
export function BorderBeamBar({ className }: { className?: string }) {
  const reducedMotion = useReducedMotion()
  if (reducedMotion) return null
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none relative h-[2px] w-full overflow-hidden bg-paper-subtle/60', className)}
    >
      <motion.div
        animate={{ x: ['-100%', '200%'] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
        className="h-full w-1/2 bg-gradient-to-r from-transparent via-obsidian/35 to-transparent"
      />
    </div>
  )
}

/**
 * Magic UI FloatingDock with smooth cursor magnification for Student Workspace.
 */
export interface DockNavItem {
  to: string
  label: string
  icon: LucideIcon
}

function DockIconButton({
  item,
  mouseX,
}: {
  item: DockNavItem
  mouseX: MotionValue<number>
}) {
  const ref = useRef<HTMLAnchorElement | null>(null)
  const location = useLocation()
  const reducedMotion = useReducedMotion()
  const active =
    location.pathname === item.to ||
    (item.to === '/opportunities' && location.pathname.startsWith('/opportunities/'))

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 }
    return val - bounds.x - bounds.width / 2
  })

  const sizeSync = useTransform(distance, [-120, 0, 120], [38, 50, 38])
  const size = useSpring(sizeSync, { mass: 0.15, stiffness: 200, damping: 16 })
  const Icon = item.icon

  return (
    <NavLink
      ref={ref}
      to={item.to}
      aria-label={item.label}
      className="group relative flex flex-col items-center focus:outline-none"
    >
      <span className="pointer-events-none absolute -top-9 whitespace-nowrap rounded-md border hairline bg-paper-card px-2.5 py-1 text-[11px] font-medium text-ink opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {item.label}
      </span>
      <motion.span
        style={reducedMotion ? { width: 38, height: 38 } : { width: size, height: size }}
        className={cn(
          'flex items-center justify-center rounded-xl border transition-colors',
          active
            ? 'border-cobalt bg-cobalt text-white shadow-md'
            : 'hairline bg-paper text-ink-secondary hover:bg-paper-muted hover:text-ink'
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={1.7} />
      </motion.span>
      {active && <span className="mt-1 h-1 w-1 rounded-full bg-cobalt" />}
    </NavLink>
  )
}

export function FloatingDock({ items }: { items: DockNavItem[] }) {
  const mouseX = useMotionValue(Infinity)

  return (
    <nav
      aria-label="Student floating workspace dock"
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className="fixed bottom-4 left-1/2 z-30 hidden -translate-x-1/2 items-end gap-2 rounded-2xl border hairline bg-paper-card/95 px-3 py-2 shadow-xl backdrop-blur-xl lg:flex"
    >
      {items.map((item) => (
        <DockIconButton key={item.to} item={item} mouseX={mouseX} />
      ))}
    </nav>
  )
}
