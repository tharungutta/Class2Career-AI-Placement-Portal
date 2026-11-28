import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles, X } from 'lucide-react'
import { BlurText } from '@/components/ui/BlurText'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'

interface ApplicationSuccessOverlayProps {
  open: boolean
  postingTitle: string
  companyName: string
  onOpenRoadmap: () => void
  onClose: () => void
}

const SPARKS = [
  { x: -64, y: -46, delay: 0.12, color: 'bg-teal' },
  { x: 68, y: -40, delay: 0.16, color: 'bg-saffron' },
  { x: -72, y: 24, delay: 0.2, color: 'bg-saffron' },
  { x: 74, y: 30, delay: 0.18, color: 'bg-teal' },
  { x: 0, y: -72, delay: 0.1, color: 'bg-emerald-500' },
  { x: -34, y: 66, delay: 0.24, color: 'bg-teal' },
  { x: 38, y: 62, delay: 0.22, color: 'bg-saffron' },
]

/**
 * Celebratory Motion Primitives overlay displayed right after submitting an application.
 */
export function ApplicationSuccessOverlay({
  open,
  postingTitle,
  companyName,
  onOpenRoadmap,
  onClose,
}: ApplicationSuccessOverlayProps) {
  const reducedMotion = useReducedMotion()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="applied-success-heading"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="w-full max-w-md"
          >
            <SpotlightCard className="relative p-7 text-center sm:p-8">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close application confirmation"
                className="focus-ring absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border hairline bg-surface-canvas text-navy-muted hover:bg-surface-muted hover:text-navy"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                {!reducedMotion && (
                  <>
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 0.7, opacity: 0.65 }}
                      animate={{ scale: 1.55, opacity: 0 }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full border-2 border-teal/40"
                    />
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 0.8, opacity: 0.5 }}
                      animate={{ scale: 1.85, opacity: 0 }}
                      transition={{ duration: 1.4, delay: 0.35, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full border border-saffron/45"
                    />
                    {SPARKS.map((s, idx) => (
                      <motion.span
                        key={idx}
                        aria-hidden="true"
                        initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                        animate={{ x: s.x, y: s.y, scale: [0, 1.25, 0.8], opacity: [0, 1, 0] }}
                        transition={{ duration: 0.95, delay: s.delay, ease: 'easeOut' }}
                        className={`absolute h-2.5 w-2.5 rounded-full ${s.color}`}
                      />
                    ))}
                  </>
                )}

                <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-teal to-emerald-600 text-white shadow-lg ring-4 ring-teal-soft">
                  <svg viewBox="0 0 36 36" className="h-10 w-10" fill="none">
                    <motion.path
                      d="M9 18.5L15.2 24.5L27 12"
                      stroke="white"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={reducedMotion ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.45, delay: 0.15, ease: 'easeOut' }}
                    />
                  </svg>
                </div>
              </div>

              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-3 py-1 text-xs font-medium text-saffron-deep">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                ATS Verified Submission
              </div>

              <BlurText
                as="h2"
                text="Applied successfully!"
                className="mt-3 justify-center text-2xl font-semibold tracking-tight text-navy"
              />
              <p className="mt-2 text-sm text-navy-secondary">
                Your application for <span className="font-medium text-navy">{postingTitle}</span>{' '}
                at <span className="font-medium text-navy">{companyName}</span> has been recorded.
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <ShimmerButton
                  type="button"
                  onClick={onOpenRoadmap}
                  className="w-full rounded-full"
                >
                  <Sparkles className="h-4 w-4" strokeWidth={1.7} />
                  Open AI Preparation Roadmap
                </ShimmerButton>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link
                    to="/student/applications"
                    className="focus-ring inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border hairline bg-navy px-4 text-xs font-medium text-white hover:bg-navy/90"
                  >
                    Track status
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </Link>
                  <button
                    type="button"
                    onClick={onClose}
                    className="focus-ring inline-flex h-10 flex-1 items-center justify-center rounded-full border hairline bg-surface-canvas px-4 text-xs font-medium text-navy hover:bg-surface-muted"
                  >
                    View timeline
                  </button>
                </div>
              </div>
            </SpotlightCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
