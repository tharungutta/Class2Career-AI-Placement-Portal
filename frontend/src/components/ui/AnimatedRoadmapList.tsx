import { motion, useReducedMotion } from 'motion/react'
import { CheckCircle2, Circle, Clock, ExternalLink, BookOpen } from 'lucide-react'
import type { LearningRoadmapDto } from '@/types/api'
import { cn } from '@/lib/utils'

/**
 * Local accessible AnimatedRoadmapList inspired by React Bits' AnimatedList pattern
 * (substituted with accessible local Motion code because React Bits AnimatedList is Pro-tier).
 */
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
      <div className="rounded-xl border hairline bg-surface-muted/60 p-6 text-sm text-navy-secondary">
        All required skills for this opening are already in your profile.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border hairline bg-surface-muted/70 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-navy">Roadmap progress</p>
          <p className="text-xs text-navy-secondary">
            Complete practice tasks below or add the skill directly to your profile once ready.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2 w-28 overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-teal transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${roadmap.progressPercentage}%` }}
            />
          </div>
          <span className="font-mono text-xs font-medium text-navy tabular-nums">
            {roadmap.completedTasks}/{roadmap.totalTasks} tasks ({roadmap.progressPercentage}%)
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {roadmap.items.map((item, idx) => (
          <motion.div
            key={item.skillId}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.28,
              delay: reducedMotion ? 0 : Math.min(idx, 5) * 0.05,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="rounded-2xl border hairline bg-surface-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-soft font-mono text-xs font-medium text-teal tabular-nums">
                  {idx + 1}
                </span>
                <h4 className="text-base font-medium text-navy">{item.skillName}</h4>
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs text-navy-secondary">
                  {item.category}
                </span>
              </div>
              <span className="font-mono text-xs text-navy-muted tabular-nums">
                {item.resources.filter((r) => r.completed).length}/{item.resources.length} complete
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {item.resources.map((resource) => {
                const isUpdating = updatingResourceId === resource.id
                return (
                  <div
                    key={resource.id}
                    className={cn(
                      'rounded-lg border hairline p-3.5 transition-colors',
                      resource.completed ? 'bg-teal-soft/45' : 'bg-surface-canvas/70'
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
                        className="focus-ring mt-0.5 shrink-0 rounded-full text-teal transition-colors hover:text-teal-hover disabled:cursor-default disabled:opacity-60"
                      >
                        {resource.completed ? (
                          <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
                        ) : (
                          <Circle className="h-5 w-5 text-navy-muted" strokeWidth={1.5} />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'text-sm font-medium',
                                resource.completed ? 'text-navy-secondary line-through' : 'text-navy'
                              )}
                            >
                              {resource.title}
                            </span>
                            <span className="text-xs text-navy-muted">
                              {resource.provider}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-navy-muted">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                              {resource.estimatedMinutes} min
                            </span>
                            <a
                              href={resource.resourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="focus-ring inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-teal hover:underline"
                            >
                              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
                              Resource
                              <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                            </a>
                          </div>
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-navy-secondary">
                          <span className="font-medium text-navy">Practice task:</span>{' '}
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
