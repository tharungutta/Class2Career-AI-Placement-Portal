import { Link } from 'react-router-dom'
import { MessageSquareText, Sparkles } from 'lucide-react'
import { PostingTypeLabel } from '@/components/ui/StatusBadge'
import { cn, formatDate } from '@/lib/utils'
import type { ApplicationStatus, StudentApplicationDto } from '@/types/api'

interface StageStep {
  key: string
  label: string
  state: 'completed' | 'active' | 'rejected' | 'pending'
  dateText?: string
  pillLabel?: string
  note?: string | null
}

function buildSteps(app: StudentApplicationDto): StageStep[] {
  const findEvent = (target: ApplicationStatus) =>
    app.history.find((h) => h.toStatus === target)

  const appliedEvt = findEvent('APPLIED')
  const shortlistedEvt = findEvent('SHORTLISTED')
  const selectedEvt = findEvent('SELECTED')
  const rejectedEvt = findEvent('REJECTED')

  const customRounds = app.hiringRounds && app.hiringRounds.length > 0 ? app.hiringRounds : null
  if (customRounds) {
    const idx = Math.max(0, Math.min(app.currentRoundIndex ?? 0, customRounds.length - 1))
    const roundSteps: StageStep[] = [
      {
        key: 'applied',
        label: 'Applied',
        state: 'completed',
        dateText: formatDate(appliedEvt?.changedAt ?? app.appliedAt),
      },
    ]

    customRounds.forEach((roundName, rIdx) => {
      if (app.status === 'SELECTED') {
        const isLast = rIdx === customRounds.length - 1
        roundSteps.push({
          key: `round-${rIdx}`,
          label: `Round ${rIdx + 1}: ${roundName}`,
          state: 'completed',
          pillLabel: isLast ? 'Selected' : undefined,
          dateText: isLast ? formatDate(selectedEvt?.changedAt ?? app.updatedAt) : undefined,
          note: isLast ? selectedEvt?.note : undefined,
        })
      } else if (app.status === 'REJECTED') {
        if (rIdx < idx) {
          roundSteps.push({
            key: `round-${rIdx}`,
            label: `Round ${rIdx + 1}: ${roundName}`,
            state: 'completed',
          })
        } else if (rIdx === idx) {
          roundSteps.push({
            key: `round-${rIdx}`,
            label: `Round ${rIdx + 1}: ${roundName}`,
            state: 'rejected',
            pillLabel: 'Rejected',
            dateText: formatDate(rejectedEvt?.changedAt ?? app.updatedAt),
            note: rejectedEvt?.note,
          })
        } else {
          roundSteps.push({
            key: `round-${rIdx}`,
            label: `Round ${rIdx + 1}: ${roundName}`,
            state: 'pending',
          })
        }
      } else if (app.status === 'SHORTLISTED') {
        roundSteps.push({
          key: `round-${rIdx}`,
          label: `Round ${rIdx + 1}: ${roundName}`,
          state: rIdx < idx ? 'completed' : rIdx === idx ? 'active' : 'pending',
          pillLabel: rIdx === idx ? 'Current round' : undefined,
          dateText: rIdx === idx ? formatDate(app.updatedAt) : undefined,
          note: rIdx === idx ? shortlistedEvt?.note : undefined,
        })
      } else {
        roundSteps.push({
          key: `round-${rIdx}`,
          label: `Round ${rIdx + 1}: ${roundName}`,
          state: rIdx === 0 ? 'active' : 'pending',
          pillLabel: rIdx === 0 ? 'In review' : undefined,
        })
      }
    })
    return roundSteps
  }

  if (app.status === 'REJECTED') {
    const steps: StageStep[] = [
      {
        key: 'applied',
        label: 'Applied',
        state: 'completed',
        dateText: formatDate(appliedEvt?.changedAt ?? app.appliedAt),
      },
    ]
    if (shortlistedEvt) {
      steps.push({
        key: 'shortlisted',
        label: 'Shortlisted — Application Screening',
        state: 'completed',
        dateText: formatDate(shortlistedEvt.changedAt),
        note: shortlistedEvt.note,
      })
    } else {
      steps.push({
        key: 'screening',
        label: 'Application Screening',
        state: 'completed',
        dateText: formatDate(rejectedEvt?.changedAt ?? app.updatedAt),
      })
    }
    steps.push({
      key: 'outcome',
      label: 'Offer Rollout',
      state: 'rejected',
      pillLabel: 'Rejected',
      dateText: formatDate(rejectedEvt?.changedAt ?? app.updatedAt),
      note: rejectedEvt?.note,
    })
    return steps
  }

  if (app.status === 'SELECTED') {
    return [
      {
        key: 'applied',
        label: 'Applied',
        state: 'completed',
        dateText: formatDate(appliedEvt?.changedAt ?? app.appliedAt),
      },
      {
        key: 'shortlisted',
        label: 'Shortlisted — Interview Evaluation',
        state: 'completed',
        dateText: formatDate(shortlistedEvt?.changedAt ?? selectedEvt?.changedAt ?? app.updatedAt),
        note: shortlistedEvt?.note,
      },
      {
        key: 'selected',
        label: 'Offer Rollout',
        state: 'completed',
        pillLabel: 'Selected',
        dateText: formatDate(selectedEvt?.changedAt ?? app.updatedAt),
        note: selectedEvt?.note,
      },
    ]
  }

  if (app.status === 'SHORTLISTED') {
    return [
      {
        key: 'applied',
        label: 'Applied',
        state: 'completed',
        dateText: formatDate(appliedEvt?.changedAt ?? app.appliedAt),
      },
      {
        key: 'shortlisted',
        label: 'Shortlisted for Evaluation',
        state: 'completed',
        pillLabel: 'Shortlisted',
        dateText: formatDate(shortlistedEvt?.changedAt ?? app.updatedAt),
        note: shortlistedEvt?.note,
      },
      {
        key: 'offer',
        label: 'Awaiting Offer / Final Decision',
        state: 'active',
      },
    ]
  }

  return [
    {
      key: 'applied',
      label: 'Applied',
      state: 'completed',
      dateText: formatDate(appliedEvt?.changedAt ?? app.appliedAt),
    },
    {
      key: 'review',
      label: 'Application Screening',
      state: 'active',
      pillLabel: 'In review',
    },
    {
      key: 'awaiting',
      label: 'Awaiting Recruiter Action',
      state: 'pending',
    },
  ]
}

interface ApplicationStatusTrackerProps {
  application: StudentApplicationDto
  showHeader?: boolean
}

export function ApplicationStatusTracker({
  application,
  showHeader = true,
}: ApplicationStatusTrackerProps) {
  const steps = buildSteps(application)
  const initial = (application.companyName?.trim()[0] || 'C').toUpperCase()

  return (
    <div className="space-y-4">
      {showHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border hairline bg-obsidian font-mono text-sm font-semibold text-white"
              aria-hidden="true"
            >
              {initial}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold text-ink">
                  {application.companyName}
                </span>
                <PostingTypeLabel type={application.postingType} />
              </div>
              <Link
                to={`/opportunities/${application.postingId}`}
                className="focus-ring mt-0.5 block truncate rounded text-sm font-medium text-ink-secondary hover:text-cobalt"
              >
                {application.postingTitle} · {application.location}
              </Link>
              <span className="mt-1 inline-block font-mono text-[11px] text-ink-muted tabular-nums">
                Applied {formatDate(application.appliedAt)}
              </span>
            </div>
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-medium text-ink-muted">Application progression</p>

        <ol className="mt-3">
          {steps.map((step, idx) => {
            const isLast = idx === steps.length - 1
            const nextDone =
              !isLast && (steps[idx + 1].state === 'completed' || steps[idx + 1].state === 'active')

            return (
              <li key={step.key} className="relative flex items-start justify-between gap-4 pb-5 last:pb-0">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute bottom-0 left-[7px] top-[18px] w-[2px] rounded-full',
                      nextDone ? 'bg-signal-emerald' : 'bg-paper-subtle'
                    )}
                  />
                )}

                <div className="flex items-start gap-3">
                  <span className="relative z-10 mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                    {step.state === 'completed' ? (
                      <span className="h-3 w-3 rounded-full bg-signal-emerald" />
                    ) : step.state === 'active' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-cobalt bg-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-cobalt" />
                      </span>
                    ) : step.state === 'rejected' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-signal-crimson bg-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-signal-crimson" />
                      </span>
                    ) : (
                      <span className="h-3 w-3 rounded-full border-2 border-paper-subtle bg-white" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-sm leading-5',
                        step.state === 'pending' ? 'text-ink-muted' : 'font-medium text-ink'
                      )}
                    >
                      {step.label}
                    </p>
                    {step.note && (
                      <div
                        className={cn(
                          'mt-1.5 rounded-lg border px-3 py-2 text-xs',
                          step.state === 'rejected'
                            ? 'border-signal-crimson-border bg-signal-crimson-soft text-ink'
                            : 'border-cobalt-border bg-cobalt-soft text-ink'
                        )}
                      >
                        <p className="inline-flex items-center gap-1.5 font-medium">
                          <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-ink-secondary" strokeWidth={1.6} aria-hidden="true" />
                          <span>Recruiter note:</span>
                          <span className="font-normal text-ink-secondary">{step.note}</span>
                        </p>
                        {step.state === 'rejected' && (
                          <div className="mt-1">
                            <Link
                              to={`/opportunities/${application.postingId}`}
                              className="focus-ring inline-flex items-center gap-1 text-[11px] font-medium text-cobalt hover:underline"
                            >
                              <Sparkles className="h-3 w-3" strokeWidth={1.6} />
                              Inspect skill gap &amp; AI Prep roadmap
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 text-right">
                  {step.pillLabel && (
                    <span
                      className={cn(
                        'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
                        step.state === 'rejected'
                          ? 'border-signal-crimson-border bg-signal-crimson-soft text-signal-crimson'
                          : step.pillLabel === 'Selected'
                          ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                          : step.pillLabel === 'Shortlisted'
                          ? 'border-cobalt-border bg-cobalt-soft text-cobalt'
                          : 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                      )}
                    >
                      {step.pillLabel}
                    </span>
                  )}
                  {step.dateText && (
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                      {step.dateText}
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
