import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { BlurText } from '@/components/ui/BlurText'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ErrorBanner, LoadingState } from '@/components/ui/States'
import { cn, formatDate } from '@/lib/utils'
import type { AiPrepRoadmapDto } from '@/types/api'

interface AiPrepRoadmapModalProps {
  postingId: number | null
  postingTitle?: string
  companyName?: string
  onClose: () => void
}

/**
 * Interactive Gemini AI Preparation Timetable Modal.
 * Adapts depth strictly from the job's description and application deadline
 * (short deadline = essential crash topics only; long deadline = day-by-day deep mastery).
 */
export function AiPrepRoadmapModal({
  postingId,
  postingTitle,
  companyName,
  onClose,
}: AiPrepRoadmapModalProps) {
  const [customDays, setCustomDays] = useState<number | undefined>(undefined)
  const [roadmap, setRoadmap] = useState<AiPrepRoadmapDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setCustomDays(undefined)
  }, [postingId])

  useEffect(() => {
    if (!postingId) {
      setRoadmap(null)
      setError(null)
      return
    }
    let active = true
    setLoading(true)
    setError(null)
    studentApi
      .getAiRoadmap(postingId, customDays)
      .then((data) => {
        if (!active) return
        setRoadmap(data)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof ApiError ? err.message : 'Unable to generate AI preparation roadmap')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [postingId, customDays])

  return (
    <AnimatePresence>
      {postingId !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-roadmap-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.22 }}
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl"
          >
            <SpotlightCard className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b hairline pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3 py-0.5 text-xs font-medium text-teal">
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {roadmap ? roadmap.engineUsed : 'Gemini AI Prep Planner'}
                    </span>
                    {roadmap && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-3 py-0.5 font-mono text-xs font-medium tabular-nums',
                          roadmap.planMode === 'SHORT_SPRINT'
                            ? 'border-saffron-border bg-saffron-soft text-saffron-deep'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        )}
                      >
                        <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Deadline {formatDate(roadmap.applicationDeadline)} · {roadmap.daysRemaining}d left
                      </span>
                    )}
                  </div>

                  <BlurText
                    as="h2"
                    text={
                      roadmap
                        ? `${roadmap.postingTitle} · ${roadmap.companyName}`
                        : `${postingTitle || 'Job'} Preparation Roadmap`
                    }
                    className="mt-2.5 text-xl font-semibold text-navy sm:text-2xl"
                  />
                  {companyName && !roadmap && (
                    <p className="mt-0.5 text-xs text-navy-secondary">{companyName}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close AI roadmap modal"
                  className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted hover:text-navy"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              {/* Deadline horizon selector (Posting deadline vs Short sprint vs Long mastery) */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border hairline bg-surface-canvas px-4 py-3 text-xs">
                <span className="font-medium text-navy-secondary">
                  Adapt timetable by deadline horizon:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCustomDays(undefined)}
                    className={cn(
                      'focus-ring rounded-full border px-3 py-1 font-medium transition-colors',
                      customDays === undefined
                        ? 'border-navy bg-navy text-white'
                        : 'hairline bg-surface-card text-navy-secondary hover:bg-surface-muted'
                    )}
                  >
                    Role deadline
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomDays(4)}
                    className={cn(
                      'focus-ring rounded-full border px-3 py-1 font-medium transition-colors',
                      customDays === 4
                        ? 'border-saffron bg-saffron text-white'
                        : 'hairline bg-surface-card text-navy-secondary hover:bg-surface-muted'
                    )}
                  >
                    Short (4d Essential Sprint)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomDays(21)}
                    className={cn(
                      'focus-ring rounded-full border px-3 py-1 font-medium transition-colors',
                      customDays === 21
                        ? 'border-teal bg-teal text-white'
                        : 'hairline bg-surface-card text-navy-secondary hover:bg-surface-muted'
                    )}
                  >
                    Long (21d Deep Mastery)
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-12">
                  <LoadingState label="Generating JD-grounded deadline preparation timetable" />
                </div>
              ) : error ? (
                <div className="mt-5">
                  <ErrorBanner message={error} />
                </div>
              ) : roadmap ? (
                <div className="mt-5 space-y-6">
                  {/* Strategy Banner */}
                  <div
                    className={cn(
                      'rounded-3xl border p-5',
                      roadmap.planMode === 'SHORT_SPRINT'
                        ? 'border-saffron-border bg-saffron-soft/65'
                        : 'border-teal-border bg-teal-soft/55'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-white',
                          roadmap.planMode === 'SHORT_SPRINT' ? 'bg-saffron' : 'bg-teal'
                        )}
                      >
                        {roadmap.planMode === 'SHORT_SPRINT' ? (
                          <Zap className="h-4 w-4" strokeWidth={1.8} />
                        ) : (
                          <BookOpen className="h-4 w-4" strokeWidth={1.8} />
                        )}
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-navy">
                          {roadmap.strategyTitle}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-navy-secondary">
                          {roadmap.timelineSubtitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Skills Strictly Extracted from Job Description */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-navy">
                        <Target className="h-4 w-4 text-teal" strokeWidth={1.7} />
                        Skills required in this job description ({roadmap.jdSkills.length})
                      </h3>
                      <span className="text-[11px] text-navy-muted">
                        Scoped strictly to this posting&apos;s JD
                      </span>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {roadmap.jdSkills.map((skill) => (
                        <div
                          key={skill.name}
                          className="rounded-2xl border hairline bg-surface-canvas p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-navy">{skill.name}</span>
                            <span
                              className={cn(
                                'rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                                skill.priority === 'Essential'
                                  ? 'border-saffron-border bg-saffron-soft text-saffron-deep'
                                  : 'border-teal-border bg-teal-soft text-teal'
                              )}
                            >
                              {skill.priority}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-navy-secondary">{skill.rationale}</p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {skill.keyConcepts.map((c, cIdx) => (
                              <span
                                key={cIdx}
                                className="rounded-full border hairline bg-surface-card px-2.5 py-0.5 text-[11px] text-navy-secondary"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Day-Wise Preparation Timetable */}
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-navy">
                      <Clock className="h-4 w-4 text-saffron-deep" strokeWidth={1.7} />
                      Day-by-day preparation timetable
                    </h3>

                    <ol className="mt-3 space-y-3">
                      {roadmap.dailySchedule.map((day, idx) => (
                        <li
                          key={`${day.dayLabel}-${idx}`}
                          className="rounded-2xl border hairline bg-surface-canvas p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-full bg-navy px-3 py-0.5 font-mono text-xs font-medium text-white tabular-nums">
                                {day.dayLabel}
                              </span>
                              <h4 className="text-sm font-semibold text-navy">{day.title}</h4>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="rounded-full border border-teal-border bg-teal-soft px-2.5 py-0.5 text-[11px] font-medium text-teal">
                                {day.intensity}
                              </span>
                              <span className="font-mono text-xs text-navy-muted tabular-nums">
                                ~{day.studyHours}h/day
                              </span>
                            </div>
                          </div>

                          <p className="mt-2 text-xs leading-relaxed text-navy-secondary">
                            {day.focusSummary}
                          </p>

                          <ul className="mt-3 space-y-1.5">
                            {day.topics.map((topic, tIdx) => (
                              <li
                                key={tIdx}
                                className="flex items-start gap-2 text-xs text-navy"
                              >
                                <CheckCircle2
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal"
                                  strokeWidth={1.8}
                                />
                                <span>{topic}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-3 rounded-xl border border-saffron-border/70 bg-saffron-soft/50 px-3 py-2 text-xs text-navy">
                            <span className="font-semibold text-saffron-deep">Daily deliverable: </span>
                            {day.practiceTask}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="flex justify-end border-t hairline pt-4">
                    <ShimmerButton type="button" onClick={onClose} className="rounded-full">
                      Close roadmap
                    </ShimmerButton>
                  </div>
                </div>
              ) : null}
            </SpotlightCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
