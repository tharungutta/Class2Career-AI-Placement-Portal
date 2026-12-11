import { useEffect, useRef } from 'react'
import { animate, createTimeline, svg } from 'animejs'
import { useReducedMotion } from 'motion/react'

const STAGES = [
  { step: '01', label: 'Profile & Academics', meta: 'CGPA, Branch, Batch' },
  { step: '02', label: '20-MCQ Proctoring', meta: '>= 75% Verified Skill' },
  { step: '03', label: 'ATS Gatekeeper', meta: '> 80% Score Required' },
  { step: '04', label: 'Offer & Drive Sync', meta: 'Live Round Milestones' },
]

export function AnimeTrajectory() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const root = containerRef.current
    if (!root || reducedMotion) return

    const pathEls = root.querySelectorAll<SVGPathElement>('.c2c-traj-line')
    const nodeEls = root.querySelectorAll<HTMLElement>('.c2c-traj-node')

    if (pathEls.length === 0) return

    const drawables = svg.createDrawable(pathEls)
    const tl = createTimeline({ defaults: { ease: 'outCubic' } })

    tl.add(drawables, {
      draw: ['0 0', '0 1'],
      duration: 950,
    }).add(
      nodeEls,
      {
        opacity: [0.35, 1],
        y: [6, 0],
        duration: 420,
        delay: (_el, idx) => (idx ?? 0) * 90,
      },
      '-=650'
    )

    const pulseDot = root.querySelector<HTMLElement>('.c2c-traj-pulse')
    let pulseAnim: ReturnType<typeof animate> | null = null
    if (pulseDot) {
      pulseAnim = animate(pulseDot, {
        scale: [1, 1.3, 1],
        opacity: [1, 0.65, 1],
        duration: 2200,
        loop: true,
        ease: 'inOutSine',
      })
    }

    return () => {
      tl.pause()
      pulseAnim?.pause()
    }
  }, [reducedMotion])

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl border hairline bg-paper-card px-5 py-4 sm:px-6"
    >
      <div className="relative hidden md:block">
        <svg
          viewBox="0 0 800 32"
          fill="none"
          className="pointer-events-none absolute left-0 right-0 top-3.5 h-8 w-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M 40 16 L 760 16" stroke="#DAD6CC" strokeWidth="2" strokeLinecap="round" />
          <path
            className="c2c-traj-line"
            d="M 40 16 L 760 16"
            stroke="#1E293B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="relative z-10 grid gap-4 md:grid-cols-4">
        {STAGES.map((stage, idx) => (
          <div key={stage.step} className="c2c-traj-node flex items-start gap-3 md:flex-col md:gap-2">
            <span
              className={
                idx === STAGES.length - 1
                  ? 'c2c-traj-pulse flex h-7 w-7 items-center justify-center rounded-lg bg-cobalt font-mono text-xs font-semibold text-white'
                  : 'flex h-7 w-7 items-center justify-center rounded-lg border border-cobalt-border bg-paper-card font-mono text-xs font-semibold text-cobalt'
              }
            >
              {stage.step}
            </span>
            <div>
              <p className="text-xs font-semibold text-ink">{stage.label}</p>
              <p className="font-mono text-[11px] text-ink-muted">{stage.meta}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
