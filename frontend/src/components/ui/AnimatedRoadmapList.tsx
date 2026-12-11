import { motion, useReducedMotion } from 'motion/react'
import { BookOpen, CheckCircle2, Circle, Clock, ExternalLink } from 'lucide-react'
import type { LearningRoadmapDto } from '@/types/api'
import { cn } from '@/lib/utils'

interface AnimatedRoadmapListProps {
  roadmap: LearningRoadmapDto
  updatingResourceId: number | null
  onToggleTask: (skillId: number, resourceId: number, nextCompleted: boolean) => void
  readOnly?: boolean
}

export function AnimatedRoadmapList({
  roadmap,
  updatingResourceId,
  onToggleTask,
  readOnly = false,
}: AnimatedRoadmapListProps) {
  const reducedMotion = useReducedMotion()

  if (roadmap.items.length === 0) {
    return (
      <div className="rounded-xl border hairline bg-paper-muted p-5 text-sm text-ink-secondary">
        All required skills for this opening are already verified in your profile.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border hairline bg-paper-muted px-4 py-3">
        <div>
          <p className="text-sm font-medium text-ink">Missing-skill preparation progress</p>
          <p className="text-xs text-ink-secondary">
            Complete practice tasks below and verify each skill in your profile vault.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2 w-28 overflow-hidden rounded-full bg-paper-subtle">
            <div
              className="h-full rounded-full bg-cobalt transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${roadmap.progressPercentage}%` }}
            />
          </div>
          <span className="font-mono text-xs font-medium text-ink tabular-nums">
            {roadmap.completedTasks}/{roadmap.totalTasks} ({roadmap.progressPercentage}%)
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {roadmap.items.map((item, idx) => (
          <motion.div
            key={item.skillId}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.24,
              delay: reducedMotion ? 0 : Math.min(idx, 5) * 0.04,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="panel-surface rounded-xl p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-cobalt-soft font-mono text-xs font-semibold text-cobalt tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h4 className="text-sm font-semibold text-ink">{item.skillName}</h4>
                <span className="rounded-md bg-paper-muted px-2 py-0.5 text-xs text-ink-secondary">
                  {item.category}
                </span>
              </div>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {item.resources.filter((r) => r.completed).length}/{item.resources.length} complete
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {item.resources.map((resource) => {
                const isUpdating = updatingResourceId === resource.id
                return (
                  <div
                    key={resource.id}
                    className={cn(
                      'rounded-lg border hairline p-3.5 transition-colors',
                      resource.completed
                        ? 'border-signal-emerald-border bg-signal-emerald-soft/50'
                        : 'bg-paper'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        disabled={readOnly || isUpdating}
                        onClick={() =>
                          onToggleTask(item.skillId, resource.id, !resource.completed)
                        }
                        aria-label={
                          resource.completed
                            ? `Mark ${resource.title} incomplete`
                            : `Mark ${resource.title} complete`
                        }
                        className="focus-ring mt-0.5 shrink-0 rounded-full text-cobalt transition-colors hover:text-cobalt-hover disabled:cursor-default disabled:opacity-60"
                      >
                        {resource.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-signal-emerald" strokeWidth={1.7} />
                        ) : (
                          <Circle className="h-5 w-5 text-ink-muted" strokeWidth={1.5} />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'text-sm font-medium',
                                resource.completed ? 'text-ink-secondary line-through' : 'text-ink'
                              )}
                            >
                              {resource.title}
                            </span>
                            <span className="text-xs text-ink-muted">{resource.provider}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-ink-muted">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                              {resource.estimatedMinutes} min
                            </span>
                            <a
                              href={resource.resourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="focus-ring inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-cobalt hover:underline"
                            >
                              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
                              Resource
                              <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                            </a>
                          </div>
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                          <span className="font-medium text-ink">Practice task:</span>{' '}
                          {resource.practiceTask}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
