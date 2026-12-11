import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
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
import { ErrorBanner, LoadingState } from '@/components/ui/States'
import { cn, formatDate } from '@/lib/utils'
import type { AiPrepRoadmapDto } from '@/types/api'

interface AiPrepRoadmapModalProps {
  postingId: number | null
  postingTitle?: string
  companyName?: string
  onClose: () => void
}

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
  const reducedMotion = useReducedMotion()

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
        setError(err instanceof ApiError ? err.message : 'Unable to generate preparation roadmap')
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-roadmap-modal-title"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border hairline bg-paper-card p-6 shadow-2xl sm:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b hairline pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-cobalt-border bg-cobalt-soft px-2.5 py-0.5 text-xs font-medium text-cobalt">
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {roadmap ? roadmap.engineUsed : 'Gemini Prep Planner'}
                  </span>
                  {roadmap && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums',
                        roadmap.planMode === 'SHORT_SPRINT'
                          ? 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                          : 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                      )}
                    >
                      <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.6} />
                      Deadline {formatDate(roadmap.applicationDeadline)} · {roadmap.daysRemaining}d left
                    </span>
                  )}
                </div>

                <h2
                  id="ai-roadmap-modal-title"
                  className="mt-2.5 text-xl font-semibold tracking-tight text-ink sm:text-2xl"
                >
                  {roadmap
                    ? `${roadmap.postingTitle} — ${roadmap.companyName}`
                    : `${postingTitle || 'Role'} Preparation Timetable`}
                </h2>
                {companyName && !roadmap && (
                  <p className="mt-0.5 text-xs text-ink-secondary">{companyName}</p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close preparation roadmap"
                className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border hairline bg-paper text-ink-secondary hover:bg-paper-muted hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border hairline bg-paper px-4 py-3 text-xs">
              <span className="font-medium text-ink-secondary">
                Adapt schedule horizon
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomDays(undefined)}
                  className={cn(
                    'focus-ring rounded-lg border px-3 py-1 font-medium transition-colors',
                    customDays === undefined
                      ? 'border-obsidian bg-obsidian text-white'
                      : 'hairline bg-paper-card text-ink-secondary hover:bg-paper-muted'
                  )}
                >
                  Role deadline
                </button>
                <button
                  type="button"
                  onClick={() => setCustomDays(4)}
                  className={cn(
                    'focus-ring rounded-lg border px-3 py-1 font-medium transition-colors',
                    customDays === 4
                      ? 'border-signal-ochre bg-signal-ochre text-white'
                      : 'hairline bg-paper-card text-ink-secondary hover:bg-paper-muted'
                  )}
                >
                  4-day sprint
                </button>
                <button
                  type="button"
                  onClick={() => setCustomDays(21)}
                  className={cn(
                    'focus-ring rounded-lg border px-3 py-1 font-medium transition-colors',
                    customDays === 21
                      ? 'border-cobalt bg-cobalt text-white'
                      : 'hairline bg-paper-card text-ink-secondary hover:bg-paper-muted'
                  )}
                >
                  21-day mastery
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-10">
                <LoadingState label="Generating JD-grounded preparation timetable" />
              </div>
            ) : error ? (
              <div className="mt-5">
                <ErrorBanner message={error} />
              </div>
            ) : roadmap ? (
              <div className="mt-5 space-y-6">
                <div
                  className={cn(
                    'rounded-xl border p-4',
                    roadmap.planMode === 'SHORT_SPRINT'
                      ? 'border-signal-ochre-border bg-signal-ochre-soft/60'
                      : 'border-cobalt-border bg-cobalt-soft/60'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white',
                        roadmap.planMode === 'SHORT_SPRINT' ? 'bg-signal-ochre' : 'bg-cobalt'
                      )}
                    >
                      {roadmap.planMode === 'SHORT_SPRINT' ? (
                        <Zap className="h-4 w-4" strokeWidth={1.7} />
                      ) : (
                        <BookOpen className="h-4 w-4" strokeWidth={1.7} />
                      )}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{roadmap.strategyTitle}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {roadmap.timelineSubtitle}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <Target className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                      Skills extracted from this job description ({roadmap.jdSkills.length})
                    </h3>
                    <span className="text-xs text-ink-muted">Scoped to posting requirements</span>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {roadmap.jdSkills.map((skill) => (
                      <div key={skill.name} className="rounded-xl border hairline bg-paper p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-ink">{skill.name}</span>
                          <span
                            className={cn(
                              'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                              skill.priority === 'Essential'
                                ? 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                                : 'border-cobalt-border bg-cobalt-soft text-cobalt'
                            )}
                          >
                            {skill.priority}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-secondary">{skill.rationale}</p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {skill.keyConcepts.map((c, cIdx) => (
                            <span
                              key={cIdx}
                              className="rounded-md border hairline bg-paper-card px-2 py-0.5 text-[11px] text-ink-secondary"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Clock className="h-4 w-4 text-ink-secondary" strokeWidth={1.6} />
                    Day-by-day preparation timetable
                  </h3>

                  <ol className="mt-3 space-y-3">
                    {roadmap.dailySchedule.map((day, idx) => (
                      <li
                        key={`${day.dayLabel}-${idx}`}
                        className="rounded-xl border hairline bg-paper p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-md bg-obsidian px-2.5 py-0.5 font-mono text-xs font-medium text-white tabular-nums">
                              {day.dayLabel}
                            </span>
                            <h4 className="text-sm font-semibold text-ink">{day.title}</h4>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="rounded-md border border-cobalt-border bg-cobalt-soft px-2 py-0.5 text-[11px] font-medium text-cobalt">
                              {day.intensity}
                            </span>
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              ~{day.studyHours}h/day
                            </span>
                          </div>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                          {day.focusSummary}
                        </p>

                        <ul className="mt-2.5 space-y-1.5">
                          {day.topics.map((topic, tIdx) => (
                            <li key={tIdx} className="flex items-start gap-2 text-xs text-ink">
                              <CheckCircle2
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-emerald"
                                strokeWidth={1.7}
                              />
                              <span>{topic}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 rounded-lg border border-cobalt-border/60 bg-cobalt-soft/50 px-3 py-2 text-xs text-ink">
                          <span className="font-semibold text-cobalt">Deliverable: </span>
                          {day.practiceTask}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex justify-end border-t hairline pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="focus-ring h-9 rounded-lg bg-obsidian px-4 text-xs font-medium text-white hover:bg-obsidian-muted"
                  >
                    Close roadmap
                  </button>
                </div>
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
