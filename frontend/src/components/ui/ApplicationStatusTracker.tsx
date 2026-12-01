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

function companyInitialTone(name: string): string {
  const palette = [
    'bg-gradient-to-br from-teal to-emerald-600 text-white',
    'bg-gradient-to-br from-saffron to-amber-600 text-white',
    'bg-gradient-to-br from-navy to-slate-700 text-white',
    'bg-gradient-to-br from-[#5C0645] to-[#F15B4C] text-white',
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0
  }
  return palette[Math.abs(hash) % palette.length]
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
        // APPLIED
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
        label: 'Shortlisted · Application Screening',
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
        label: 'Shortlisted · Interview Evaluation',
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

  // APPLIED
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
      label: 'Awaiting for Recruiter Action',
      state: 'pending',
    },
  ]
}

interface ApplicationStatusTrackerProps {
  application: StudentApplicationDto
  showHeader?: boolean
}

/**
 * Vertical milestone tracker modeled after clean campus placement job-tracker timelines.
 */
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
          <div className="flex items-start gap-3.5">
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-semibold shadow-sm',
                companyInitialTone(application.companyName)
              )}
              aria-hidden="true"
            >
              {initial}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold text-navy">
                  {application.companyName}
                </span>
                <PostingTypeLabel type={application.postingType} />
              </div>
              <Link
                to={`/opportunities/${application.postingId}`}
                className="focus-ring mt-0.5 block truncate rounded text-sm font-medium text-navy-secondary hover:text-teal"
              >
                {application.postingTitle} · {application.location}
              </Link>
              <span className="mt-1.5 inline-block rounded-full border hairline bg-surface-muted px-2.5 py-0.5 font-mono text-[11px] font-medium text-navy-muted tabular-nums">
                {formatDate(application.appliedAt)}
              </span>
            </div>
          </div>
        </div>
      )}

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-muted">
          Application status
        </p>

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
                      'absolute left-[7px] top-[18px] bottom-0 w-[2px] rounded-full',
                      nextDone ? 'bg-[#22C55E]' : 'bg-slate-200'
                    )}
                  />
                )}

                <div className="flex items-start gap-3">
                  <span className="relative z-10 mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                    {step.state === 'completed' ? (
                      <span className="h-3.5 w-3.5 rounded-full bg-[#16A34A] shadow-[0_0_0_3px_rgba(34,197,94,0.18)]" />
                    ) : step.state === 'active' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border-[2.5px] border-[#16A34A] bg-white shadow-[0_0_0_2px_rgba(34,197,94,0.14)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                      </span>
                    ) : step.state === 'rejected' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border-[2.5px] border-red-500 bg-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                      </span>
                    ) : (
                      <span className="h-3 w-3 rounded-full border-2 border-slate-300 bg-white" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-sm leading-5',
                        step.state === 'pending'
                          ? 'text-navy-muted'
                          : 'font-medium text-navy'
                      )}
                    >
                      {step.label}
                    </p>
                    {step.note && (
                      <div
                        className={cn(
                          'mt-1.5 rounded-xl border px-3 py-2 text-xs',
                          step.state === 'rejected'
                            ? 'border-red-200/80 bg-red-50/65 text-red-900'
                            : 'border-teal-border/80 bg-teal-soft/45 text-navy'
                        )}
                      >
                        <p className="inline-flex items-center gap-1.5 font-medium">
                          <MessageSquareText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                          <span>Recruiter note:</span>
                          <span className="font-normal text-navy-secondary">{step.note}</span>
                        </p>
                        {step.state === 'rejected' && (
                          <div className="mt-1">
                            <Link
                              to={`/opportunities/${application.postingId}`}
                              className="focus-ring inline-flex items-center gap-1 text-[11px] font-medium text-teal hover:underline"
                            >
                              <Sparkles className="h-3 w-3" strokeWidth={1.7} />
                              Inspect skill gap &amp; AI Prep roadmap →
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
                        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                        step.state === 'rejected'
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : step.pillLabel === 'Selected'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : step.pillLabel === 'Shortlisted'
                          ? 'border-teal-border bg-teal-soft text-teal'
                          : 'border-saffron-border bg-saffron-soft text-saffron-deep'
                      )}
                    >
                      {step.pillLabel}
                    </span>
                  )}
                  {step.dateText && (
                    <span className="font-mono text-xs text-navy-muted tabular-nums">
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
