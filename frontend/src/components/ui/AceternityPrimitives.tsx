import React, { useEffect, useRef, useState } from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * Aceternity UI inspired 3D-Perspective Tilted Card.
 */
export function TiltedPerspectiveCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [5, -5]), { stiffness: 220, damping: 24 })
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-6, 6]), { stiffness: 220, damping: 24 })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    rawX.set((e.clientX - rect.left) / rect.width - 0.5)
    rawY.set((e.clientY - rect.top) / rect.height - 0.5)
  }

  const handleMouseLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <div style={{ perspective: 1100 }}>
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={reducedMotion ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className={cn('relative transition-shadow', className)}
      >
        {children}
      </motion.div>
    </div>
  )
}

/**
 * Aceternity UI inspired TracingBeam vertical scroll progress spine.
 */
export function TracingBeam({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 75%', 'end 60%'],
  })
  const scaleY = useSpring(scrollYProgress, { stiffness: 180, damping: 28 })

  return (
    <div ref={ref} className={cn('relative pl-7 sm:pl-12', className)}>
      <div
        aria-hidden="true"
        className="absolute bottom-2 left-2.5 top-2 w-[2px] bg-paper-subtle sm:left-4"
      >
        <motion.div
          style={reducedMotion ? undefined : { scaleY, transformOrigin: 'top' }}
          className="h-full w-full bg-cobalt"
        />
      </div>
      {children}
    </div>
  )
}

export interface StickyStoryItem {
  index: string
  eyebrow: string
  title: string
  description: string
  bullets: string[]
  visual: React.ReactNode
}

export function StickyScrollReveal({
  items,
  className,
}: {
  items: StickyStoryItem[]
  className?: string
}) {
  const [activeIndex, setActiveIndex] = useState(0)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-story-index'))
            if (!Number.isNaN(idx)) setActiveIndex(idx)
          }
        })
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.1 }
    )
    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [items.length])

  const scrollToItem = (idx: number) => {
    setActiveIndex(idx)
    itemRefs.current[idx]?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
  }

  return (
    <div className={cn('grid gap-10 lg:grid-cols-12 lg:items-start', className)}>
      <div className="lg:sticky lg:top-24 lg:col-span-5">
        <p className="font-mono text-xs font-medium text-cobalt">Verification architecture</p>
        <h2 className="mt-2 font-display text-3xl tracking-tight text-ink sm:text-4xl">
          Four checkpoints from classroom to offer
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          Every stage is persisted end-to-end in MySQL with Spring Boot APIs and role-scoped security.
        </p>

        <nav aria-label="Platform pillars" className="mt-7 space-y-1.5">
          {items.map((item, idx) => {
            const active = idx === activeIndex
            return (
              <button
                key={item.index}
                type="button"
                onClick={() => scrollToItem(idx)}
                className={cn(
                  'focus-ring flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors',
                  active
                    ? 'border-cobalt-border bg-cobalt-soft text-ink'
                    : 'border-transparent text-ink-secondary hover:bg-paper-muted hover:text-ink'
                )}
              >
                <span className={cn('mt-0.5 font-mono text-xs font-semibold tabular-nums', active ? 'text-cobalt' : 'text-ink-muted')}>
                  {item.index}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{item.eyebrow}</p>
                </div>
              </button>
            )
          })}
        </nav>
      </div>

      <div className="space-y-8 lg:col-span-7">
        {items.map((item, idx) => {
          const active = idx === activeIndex
          return (
            <motion.article
              key={item.index}
              ref={(el) => {
                itemRefs.current[idx] = el as HTMLDivElement | null
              }}
              data-story-index={idx}
              initial={reducedMotion ? false : { opacity: 0.85, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: reducedMotion ? 0 : 0.35 }}
              className={cn(
                'rounded-2xl border bg-paper-card p-6 transition-colors sm:p-7',
                active ? 'border-ink/25 shadow-sm' : 'hairline'
              )}
            >
              <div className="border-b hairline pb-4">
                <span className="font-mono text-xs font-medium text-cobalt">{item.index} · {item.eyebrow}</span>
                <h3 className="mt-1 font-display text-xl font-semibold text-ink">{item.title}</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{item.description}</p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {item.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-xs text-ink-secondary">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cobalt" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 overflow-hidden rounded-xl border hairline bg-paper p-4">
                {item.visual}
              </div>
            </motion.article>
          )
        })}
      </div>
    </div>
  )
}

export function InteractiveDotCanvas({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  const pointerX = useMotionValue(-300)
  const pointerY = useMotionValue(-300)
  const smoothX = useSpring(pointerX, { stiffness: 180, damping: 24 })
  const smoothY = useSpring(pointerY, { stiffness: 180, damping: 24 })

  const spotlightBg = useMotionTemplate`radial-gradient(460px circle at ${smoothX}px ${smoothY}px, rgba(30, 41, 59, 0.065), rgba(148, 163, 184, 0.04) 45%, transparent 72%)`

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    pointerX.set(e.clientX - rect.left)
    pointerY.set(e.clientY - rect.top)
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        pointerX.set(-300)
        pointerY.set(-300)
      }}
      className={cn('relative overflow-hidden bg-paper', className)}
    >
      <div
        aria-hidden="true"
        className="editorial-grid-bg pointer-events-none absolute inset-0"
        style={{
          maskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
        }}
      />
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBg }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  )
}

/**
 * Ambient cursor-following Aurora glow backdrop for authenticated workspaces.
 */
export function CursorAmbientBackdrop() {
  const reducedMotion = useReducedMotion()
  const pointerX = useMotionValue(-400)
  const pointerY = useMotionValue(-400)
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 26 })
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 26 })

  useEffect(() => {
    if (reducedMotion) return
    const onMove = (e: MouseEvent) => {
      pointerX.set(e.clientX)
      pointerY.set(e.clientY)
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [pointerX, pointerY, reducedMotion])

  const bg = useMotionTemplate`radial-gradient(560px circle at ${smoothX}px ${smoothY}px, rgba(30, 41, 59, 0.055), rgba(148, 163, 184, 0.03) 45%, transparent 72%)`

  if (reducedMotion) return null

  return (
    <motion.div
      aria-hidden="true"
      style={{ background: bg }}
      className="pointer-events-none fixed inset-0 z-0"
    />
  )
}
