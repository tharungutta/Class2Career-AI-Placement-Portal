import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { BlurText } from '@/components/ui/BlurText'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ErrorBanner, LoadingState } from '@/components/ui/States'
import { cn } from '@/lib/utils'
import type { SkillDto, SkillQuizDto, SkillQuizResultDto, StudentProfileDto } from '@/types/api'

interface SkillQuizModalProps {
  skill: SkillDto | null
  onClose: () => void
  onProfileUpdated: (profile: StudentProfileDto, unlockedSkillName?: string) => void
}

const LETTERS = ['A', 'B', 'C', 'D']

/**
 * Interactive 10-MCQ assessment modal combining Motion Primitives step transitions,
 * Magic UI score ring & shimmer submit, and 21st.dev clean quiz navigation.
 */
export function SkillQuizModal({ skill, onClose, onProfileUpdated }: SkillQuizModalProps) {
  const [quiz, setQuiz] = useState<SkillQuizDto | null>(null)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SkillQuizResultDto | null>(null)

  useEffect(() => {
    if (!skill) {
      setQuiz(null)
      setResult(null)
      setError(null)
      return
    }
    let active = true
    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentIndex(0)
    studentApi
      .getSkillQuiz(skill.id)
      .then((data) => {
        if (!active) return
        setQuiz(data)
        setAnswers(Array(data.questions.length).fill(null))
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof ApiError ? err.message : 'Unable to load skill assessment')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [skill])

  if (!skill) return null

  const answeredCount = answers.filter((a) => a !== null).length
  const currentQuestion = quiz?.questions[currentIndex]

  const selectOption = (optIdx: number) => {
    setAnswers((prev) => {
      const next = [...prev]
      next[currentIndex] = optIdx
      return next
    })
  }

  const handleRetake = () => {
    if (!quiz) return
    setResult(null)
    setError(null)
    setCurrentIndex(0)
    setAnswers(Array(quiz.questions.length).fill(null))
  }

  const handleSubmit = async () => {
    if (!quiz) return
    const firstMissing = answers.findIndex((a) => a === null)
    if (firstMissing !== -1) {
      setCurrentIndex(firstMissing)
      setError(`Please answer Question ${firstMissing + 1} before submitting.`)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const res = await studentApi.submitSkillQuiz(
        quiz.skillId,
        answers.map((a) => a ?? 0)
      )
      setResult(res)
      onProfileUpdated(res.updatedProfile, res.passed ? res.skillName : undefined)
      window.dispatchEvent(new Event('pp-profile-updated'))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not grade assessment')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-quiz-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl"
      >
        <SpotlightCard className="relative p-6 sm:p-7">
          <BorderBeam duration={10} />

          <div className="flex items-start justify-between gap-4 border-b hairline pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-saffron-border bg-saffron-soft px-2.5 py-0.5 text-xs font-medium text-saffron-deep">
                  <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                  {skill.category} · 10-MCQ Assessment
                </span>
                {quiz && (
                  <span className="font-mono text-xs text-navy-muted tabular-nums">
                    Pass threshold: {quiz.passingScore}/{quiz.totalQuestions}
                  </span>
                )}
              </div>
              <BlurText
                as="h2"
                text={`${skill.name} skill verification`}
                className="mt-2 text-xl font-medium text-navy"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close skill test modal"
              className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted hover:text-navy"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {error && (
            <div className="mt-4">
              <ErrorBanner message={error} />
            </div>
          )}

          {loading ? (
            <div className="py-12">
              <LoadingState label={`Preparing 10 ${skill.name} questions`} />
            </div>
          ) : result ? (
            <div className="mt-5 space-y-6">
              <div className="flex flex-col items-center gap-5 rounded-2xl border hairline bg-surface-canvas p-6 text-center sm:flex-row sm:text-left">
                <AnimatedCircularProgressBar
                  value={Math.round((result.score / result.totalQuestions) * 100)}
                  matchedCount={result.score}
                  requiredCount={result.totalQuestions}
                  size={132}
                />
                <div className="flex-1 space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium">
                    {result.passed ? (
                      <span className="inline-flex items-center gap-1.5 text-teal">
                        <Award className="h-4 w-4" strokeWidth={1.75} />
                        Passed · {result.skillName} added to your verified profile!
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-saffron-deep">
                        <XCircle className="h-4 w-4" strokeWidth={1.75} />
                        Score {result.score}/{result.totalQuestions} — Need at least {result.passingScore}/{result.totalQuestions} to verify
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-navy-secondary">
                    {result.passed
                      ? `Your ${result.skillName} skill is now active across eligibility and company match scores.`
                      : `Review the explanations below and retake the 10-question assessment anytime.`}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
                    {!result.passed && (
                      <button
                        type="button"
                        onClick={handleRetake}
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-saffron-border bg-saffron-soft px-3.5 text-xs font-medium text-saffron-deep hover:bg-saffron/20"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Retake test
                      </button>
                    )}
                    <ShimmerButton type="button" onClick={onClose}>
                      {result.passed ? 'Done & return to profile' : 'Close'}
                    </ShimmerButton>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium text-navy">Answer review ({result.score}/10 correct)</h3>
                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {result.feedback.map((item) => (
                    <div
                      key={item.questionId}
                      className={cn(
                        'rounded-xl border p-3.5 text-xs',
                        item.correct
                          ? 'border-teal-border bg-teal-soft/40'
                          : 'border-amber-200 bg-amber-50/70'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-navy">
                          {item.questionId}. {item.prompt}
                        </p>
                        {item.correct ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal" strokeWidth={1.8} />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.8} />
                        )}
                      </div>
                      <p className="mt-1.5 text-navy-secondary">
                        Correct answer:{' '}
                        <span className="font-medium text-navy">{item.options[item.correctIndex]}</span>
                        {!item.correct && (
                          <span className="text-amber-800">
                            {' '}
                            · Your choice: {item.options[item.selectedIndex]}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-navy-muted">{item.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : quiz && currentQuestion ? (
            <div className="mt-5 space-y-5">
              {/* Progress bar + question pills */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-medium text-navy tabular-nums">
                    Question {currentIndex + 1} of {quiz.questions.length}
                  </span>
                  <span className="font-mono text-navy-secondary tabular-nums">
                    {answeredCount}/{quiz.questions.length} answered
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal to-saffron transition-all duration-300"
                    style={{ width: `${(answeredCount / quiz.questions.length) * 100}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quiz.questions.map((q, idx) => {
                    const isCurrent = idx === currentIndex
                    const isAnswered = answers[idx] !== null
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={cn(
                          'focus-ring h-8 w-8 rounded-lg border font-mono text-xs font-medium tabular-nums transition-colors',
                          isCurrent
                            ? 'border-navy bg-navy text-white'
                            : isAnswered
                            ? 'border-teal-border bg-teal-soft text-teal'
                            : 'hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted'
                        )}
                      >
                        {idx + 1}
                      </button>
                    )
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentQuestion.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-2xl border hairline bg-surface-canvas p-5"
                >
                  <span className="inline-block rounded-full border border-teal-border bg-teal-soft px-2.5 py-0.5 text-[11px] font-medium text-teal">
                    {currentQuestion.topic}
                  </span>
                  <h3 className="mt-2.5 text-base font-medium leading-snug text-navy">
                    {currentQuestion.id}. {currentQuestion.prompt}
                  </h3>

                  <div className="mt-4 space-y-2.5">
                    {currentQuestion.options.map((opt, optIdx) => {
                      const selected = answers[currentIndex] === optIdx
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => selectOption(optIdx)}
                          aria-pressed={selected}
                          className={cn(
                            'focus-ring flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-sm transition-all',
                            selected
                              ? 'border-teal bg-teal-soft/80 text-navy shadow-sm'
                              : 'hairline bg-surface-card text-navy-secondary hover:border-saffron/50 hover:bg-surface-muted hover:text-navy'
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-medium',
                              selected
                                ? 'border-teal bg-teal text-white'
                                : 'hairline bg-surface-canvas text-navy-muted'
                            )}
                          >
                            {LETTERS[optIdx]}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-4 text-sm font-medium text-navy hover:bg-surface-muted disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
                  Previous
                </button>

                <div className="flex items-center gap-2.5">
                  {currentIndex < quiz.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((i) => Math.min(quiz.questions.length - 1, i + 1))}
                      className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-xl bg-navy px-4 text-sm font-medium text-white hover:bg-navy/90"
                    >
                      Next question
                      <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  ) : (
                    <ShimmerButton
                      type="button"
                      disabled={submitting || answeredCount < quiz.questions.length}
                      onClick={handleSubmit}
                    >
                      {submitting
                        ? 'Grading assessment...'
                        : `Submit ${quiz.skillName} test (${answeredCount}/10)`}
                    </ShimmerButton>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </SpotlightCard>
      </motion.div>
    </div>
  )
}
