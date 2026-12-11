import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Sparkles, X } from 'lucide-react'

interface ApplicationSuccessOverlayProps {
  open: boolean
  postingTitle: string
  companyName: string
  onOpenRoadmap: () => void
  onClose: () => void
}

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="applied-success-heading"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md rounded-2xl border hairline bg-paper-card p-7 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close application confirmation"
              className="focus-ring absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg border hairline bg-paper text-ink-muted hover:bg-paper-muted hover:text-ink"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald">
              <Check className="h-7 w-7" strokeWidth={2.2} />
            </div>

            <p className="mt-4 font-mono text-xs font-medium text-signal-emerald">
              ATS verified submission
            </p>
            <h2
              id="applied-success-heading"
              className="mt-1.5 font-display text-xl font-bold tracking-tight text-ink"
            >
              Application submitted
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Your application for <span className="font-medium text-ink">{postingTitle}</span> at{' '}
              <span className="font-medium text-ink">{companyName}</span> is now live in your tracker.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onOpenRoadmap}
                className="focus-ring inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-cobalt px-4 text-sm font-medium text-white transition-colors hover:bg-cobalt-hover"
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.6} />
                Open AI preparation roadmap
              </button>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  to="/student/applications"
                  className="focus-ring inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-obsidian px-4 text-xs font-medium text-white hover:bg-obsidian-muted"
                >
                  Track status
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="focus-ring inline-flex h-9 flex-1 items-center justify-center rounded-lg border hairline bg-paper px-4 text-xs font-medium text-ink hover:bg-paper-muted"
                >
                  Stay on role
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
