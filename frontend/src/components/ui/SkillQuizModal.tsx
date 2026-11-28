import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  Award,
  Bookmark,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  ExternalLink,
  Maximize2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { BlurText } from '@/components/ui/BlurText'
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
const EXAM_DURATION_SECONDS = 10 * 60 // 10-minute exam countdown

function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds)
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/**
 * Full-page proctored 20-MCQ assessment experience (75% pass mark) with:
 * - 10:00 countdown auto-submit
 * - Right-side live webcam obstruction detection + animated volume equalizer mic button
 * - Right-side separate question summary (Total / Answered / Marked for Review / Unanswered) & 1-20 palette
 * - Strict auto-submit on timer expiry, mic mute, camera block, fullscreen exit, tab switch, or popup focus loss
 */
export function SkillQuizModal({ skill, onClose, onProfileUpdated }: SkillQuizModalProps) {
  const [quiz, setQuiz] = useState<SkillQuizDto | null>(null)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [markedIndices, setMarkedIndices] = useState<boolean[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [startingExam, setStartingExam] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SkillQuizResultDto | null>(null)

  const [examStarted, setExamStarted] = useState(false)
  const [cooldownLeft, setCooldownLeft] = useState(0)
  const [examSecondsLeft, setExamSecondsLeft] = useState(EXAM_DURATION_SECONDS)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const [cameraReady, setCameraReady] = useState(false)
  const [cameraWarning, setCameraWarning] = useState<string | null>(null)
  const [micAvailable, setMicAvailable] = useState(false)
  const [micMuted, setMicMuted] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const audioTimerRef = useRef<number | null>(null)
  const cameraCheckRef = useRef<number | null>(null)
  const armTimerRef = useRef<number | null>(null)

  const strictArmedRef = useRef(false)
  const enteredFullscreenRef = useRef(false)
  const autoSubmitTriggeredRef = useRef(false)
  const darkFramesCountRef = useRef(0)

  // Always hold fresh refs so async proctoring callbacks never submit stale closures
  const quizRef = useRef<SkillQuizDto | null>(null)
  const answersRef = useRef<(number | null)[]>([])
  quizRef.current = quiz
  answersRef.current = answers

  const stopProctoringMedia = useCallback(() => {
    strictArmedRef.current = false
    enteredFullscreenRef.current = false
    darkFramesCountRef.current = 0

    if (armTimerRef.current !== null) {
      window.clearTimeout(armTimerRef.current)
      armTimerRef.current = null
    }
    if (audioTimerRef.current !== null) {
      window.clearInterval(audioTimerRef.current)
      audioTimerRef.current = null
    }
    if (cameraCheckRef.current !== null) {
      window.clearInterval(cameraCheckRef.current)
      cameraCheckRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraReady(false)
    setCameraWarning(null)
    setMicAvailable(false)
    setAudioLevel(0)
  }, [])

  const exitFullscreenSafe = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
  }, [])

  const submitAssessment = useCallback(
    async (autoReason: string | null) => {
      const activeQuiz = quizRef.current
      if (!activeQuiz || autoSubmitTriggeredRef.current) return
      autoSubmitTriggeredRef.current = true
      strictArmedRef.current = false

      setSubmitting(true)
      setError(null)
      const latestAnswers = answersRef.current.map((a) => (a === null ? -1 : a))

      try {
        const res = await studentApi.submitSkillQuiz(
          activeQuiz.skillId,
          latestAnswers,
          activeQuiz.quizSessionToken,
          autoReason
        )
        stopProctoringMedia()
        exitFullscreenSafe()
        setExamStarted(false)
        setResult(res)
        setCooldownLeft(res.cooldownSecondsRemaining ?? 0)
        onProfileUpdated(res.updatedProfile, res.passed ? res.skillName : undefined)
        window.dispatchEvent(new Event('pp-profile-updated'))
      } catch (err) {
        autoSubmitTriggeredRef.current = false
        setError(err instanceof ApiError ? err.message : 'Could not submit assessment')
      } finally {
        setSubmitting(false)
      }
    },
    [stopProctoringMedia, exitFullscreenSafe, onProfileUpdated]
  )

  const fetchQuizSession = useCallback(async (targetSkill: SkillDto) => {
    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentIndex(0)
    setExamStarted(false)
    setExamSecondsLeft(EXAM_DURATION_SECONDS)
    autoSubmitTriggeredRef.current = false
    strictArmedRef.current = false

    try {
      const data = await studentApi.getSkillQuiz(targetSkill.id)
      setQuiz(data)
      setAnswers(Array(data.questions.length).fill(null))
      setMarkedIndices(Array(data.questions.length).fill(false))
      setCooldownLeft(data.cooldownSecondsRemaining ?? 0)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load skill assessment')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!skill) {
      stopProctoringMedia()
      exitFullscreenSafe()
      setQuiz(null)
      setResult(null)
      setError(null)
      setExamStarted(false)
      return
    }
    fetchQuizSession(skill)
    return () => {
      stopProctoringMedia()
      exitFullscreenSafe()
    }
  }, [skill, fetchQuizSession, stopProctoringMedia, exitFullscreenSafe])

  // Pre-exam cooldown ticker
  useEffect(() => {
    if (cooldownLeft <= 0) return
    const timer = window.setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldownLeft])

  // 10-minute active exam countdown -> auto-submit at 00:00
  useEffect(() => {
    if (!examStarted || result) return
    const timer = window.setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          submitAssessment('10-minute exam timer expired — assessment auto-submitted.')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [examStarted, result, submitAssessment])

  // Strict proctoring listeners: Fullscreen exit, Tab shift, Popup / Window focus loss
  useEffect(() => {
    if (!examStarted || result) return

    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement)
      setIsFullscreen(active)
      if (!active && enteredFullscreenRef.current && strictArmedRef.current) {
        submitAssessment('Exited fullscreen mode during assessment — exam auto-submitted.')
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden && strictArmedRef.current) {
        submitAssessment('Tab switch detected during assessment — exam auto-submitted.')
      }
    }

    const onWindowBlur = () => {
      if (strictArmedRef.current) {
        submitAssessment('Popup or external window focus detected — exam auto-submitted.')
      }
    }

    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onWindowBlur)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [examStarted, result, submitAssessment])

  // Bind webcam stream to <video> whenever active
  useEffect(() => {
    if (videoRef.current && streamRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {})
    }
  }, [examStarted, cameraReady])

  const startProctoringMedia = async (): Promise<boolean> => {
    stopProctoringMedia()
    setCameraWarning(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera and Microphone access via browser WebRTC is required for proctored exams.')
      return false
    }

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 360 } },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
    } catch {
      setError('Allow BOTH Camera and Microphone permissions to start this proctored exam.')
      return false
    }

    const videoTracks = stream.getVideoTracks()
    const audioTracks = stream.getAudioTracks()
    if (videoTracks.length === 0 || audioTracks.length === 0) {
      stream.getTracks().forEach((t) => t.stop())
      setError('Both an active camera and an unmuted microphone are required to begin the exam.')
      return false
    }

    streamRef.current = stream
    setCameraReady(true)
    setMicAvailable(true)
    setMicMuted(false)

    // Ensure audio & video tracks stay live and unmuted
    const vTrack = videoTracks[0]
    const aTrack = audioTracks[0]
    aTrack.enabled = true

    vTrack.onended = () => {
      if (strictArmedRef.current) {
        submitAssessment('Camera disconnected during exam — assessment auto-submitted.')
      }
    }
    vTrack.onmute = () => {
      if (strictArmedRef.current) {
        submitAssessment('Camera blocked or muted during exam — assessment auto-submitted.')
      }
    }
    aTrack.onended = () => {
      if (strictArmedRef.current) {
        submitAssessment('Microphone disconnected during exam — assessment auto-submitted.')
      }
    }
    aTrack.onmute = () => {
      if (strictArmedRef.current) {
        submitAssessment('Microphone muted at system level — assessment auto-submitted.')
      }
    }

    // Real-time Microphone RMS Volume Meter (moves smoothly up & down with voice)
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        const ctx = new AudioCtx()
        if (ctx.state === 'suspended') {
          await ctx.resume()
        }
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 512
        analyser.smoothingTimeConstant = 0.5
        source.connect(analyser)
        audioCtxRef.current = ctx
        const timeData = new Uint8Array(analyser.fftSize)

        audioTimerRef.current = window.setInterval(() => {
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {})
          }
          if (!aTrack.enabled || aTrack.muted || aTrack.readyState !== 'live') {
            setMicMuted(true)
            setAudioLevel(0)
            if (strictArmedRef.current) {
              submitAssessment('Microphone muted during exam — assessment auto-submitted.')
            }
            return
          }
          analyser.getByteTimeDomainData(timeData)
          let sumSquares = 0
          let peak = 0
          for (let i = 0; i < timeData.length; i++) {
            const norm = (timeData[i] - 128) / 128
            const absNorm = Math.abs(norm)
            if (absNorm > peak) peak = absNorm
            sumSquares += norm * norm
          }
          const rms = Math.sqrt(sumSquares / timeData.length)
          // Blend RMS & peak for lively responsive speech movement (5..100)
          const level = Math.min(100, Math.round(Math.max(rms * 420, peak * 190)))
          setAudioLevel(level)
        }, 80)
      }
    } catch {
      // Keep mic active even if visualizer context fails
    }

    // Periodic Camera Obstruction / Cover Detector (darkness or uniform flat covered frame)
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 36
    const ctx2d = canvas.getContext('2d', { willReadFrequently: true })
    cameraCheckRef.current = window.setInterval(() => {
      const video = videoRef.current
      if (!video || !ctx2d || video.readyState < 2) return
      if (!vTrack.enabled || vTrack.muted || vTrack.readyState !== 'live') {
        if (strictArmedRef.current) {
          submitAssessment('Camera blocked or disabled — assessment auto-submitted.')
        }
        return
      }
      ctx2d.drawImage(video, 0, 0, canvas.width, canvas.height)
      const pixels = ctx2d.getImageData(0, 0, canvas.width, canvas.height).data
      const count = canvas.width * canvas.height
      let sum = 0
      let sumSq = 0
      for (let i = 0; i < pixels.length; i += 4) {
        const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]
        sum += lum
        sumSq += lum * lum
      }
      const mean = sum / count
      const variance = Math.max(0, sumSq / count - mean * mean)
      const stdDev = Math.sqrt(variance)

      if (mean < 14 || stdDev < 3.5) {
        darkFramesCountRef.current += 1
        setCameraWarning(
          'Camera seems covered or obstructed — keep face visible or test will auto-submit.'
        )
        if (strictArmedRef.current && darkFramesCountRef.current >= 2) {
          submitAssessment('Camera was blocked or covered during exam — assessment auto-submitted.')
        }
      } else {
        darkFramesCountRef.current = 0
        setCameraWarning(null)
      }
    }, 1500)

    return true
  }

  const handleStartExam = async () => {
    if (cooldownLeft > 0 || startingExam) return
    setStartingExam(true)
    setError(null)
    autoSubmitTriggeredRef.current = false
    strictArmedRef.current = false
    enteredFullscreenRef.current = false

    // Trigger fullscreen synchronously in user gesture BEFORE async getUserMedia
    if (containerRef.current?.requestFullscreen && !document.fullscreenElement) {
      try {
        await containerRef.current.requestFullscreen()
        enteredFullscreenRef.current = true
        setIsFullscreen(true)
      } catch {
        enteredFullscreenRef.current = false
      }
    } else if (document.fullscreenElement) {
      enteredFullscreenRef.current = true
      setIsFullscreen(true)
    }

    const mediaOk = await startProctoringMedia()
    if (!mediaOk) {
      exitFullscreenSafe()
      setStartingExam(false)
      return
    }

    setExamSecondsLeft(EXAM_DURATION_SECONDS)
    setExamStarted(true)
    setStartingExam(false)

    // Brief 1.5s settle delay after permission/fullscreen transition before arming strict triggers
    armTimerRef.current = window.setTimeout(() => {
      strictArmedRef.current = true
    }, 1500)
  }

  const toggleMicrophone = () => {
    if (!streamRef.current) return
    const nextMuted = !micMuted
    streamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted
    })
    setMicMuted(nextMuted)
    if (nextMuted) {
      setAudioLevel(0)
      if (strictArmedRef.current) {
        submitAssessment('Microphone was muted during proctored exam — assessment auto-submitted.')
      }
    }
  }

  const handleCloseModal = () => {
    stopProctoringMedia()
    exitFullscreenSafe()
    onClose()
  }

  if (!skill) return null

  const totalCount = quiz?.totalQuestions ?? 20
  const answeredCount = answers.filter((a) => a !== null).length
  const markedCount = markedIndices.filter(Boolean).length
  const unansweredCount = totalCount - answeredCount
  const currentQuestion = quiz?.questions[currentIndex]
  const reducedMotion = useReducedMotion()

  const selectOption = useCallback((optIdx: number) => {
    setAnswers((prev) => {
      const next = [...prev]
      next[currentIndex] = optIdx
      return next
    })
  }, [currentIndex])

  const toggleMarkForReview = useCallback(() => {
    setMarkedIndices((prev) => {
      const next = [...prev]
      next[currentIndex] = !next[currentIndex]
      return next
    })
  }, [currentIndex])

  useEffect(() => {
    if (!examStarted || !quiz || result || submitting || startingExam) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

      if (e.key >= '1' && e.key <= '4') {
        const optIdx = Number(e.key) - 1
        if (quiz.questions[currentIndex]?.options[optIdx] !== undefined) {
          e.preventDefault()
          selectOption(optIdx)
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setCurrentIndex((prev) => Math.max(0, prev - 1))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setCurrentIndex((prev) => Math.min(quiz.totalQuestions - 1, prev + 1))
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        toggleMarkForReview()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [examStarted, quiz, result, submitting, startingExam, currentIndex, selectOption, toggleMarkForReview])

  const handleRetake = async () => {
    if (!skill || cooldownLeft > 0) return
    await fetchQuizSession(skill)
  }

  // Visual bar scales for the 5-bar animated microphone equalizer
  const equalizerHeights = micMuted
    ? [18, 18, 18, 18, 18]
    : [
        Math.max(22, Math.min(100, audioLevel * 0.72 + 18)),
        Math.max(26, Math.min(100, audioLevel * 0.96 + 22)),
        Math.max(30, Math.min(100, audioLevel * 1.15 + 24)),
        Math.max(24, Math.min(100, audioLevel * 0.88 + 20)),
        Math.max(20, Math.min(100, audioLevel * 0.68 + 16)),
      ]

  const timerUrgent = examSecondsLeft <= 60
  const timerWarn = examSecondsLeft > 60 && examSecondsLeft <= 120

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-surface-canvas"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-quiz-title"
    >
      {/* Full-Width Top Proctoring Bar */}
      <header className="shrink-0 border-b hairline bg-surface-card/95 px-4 py-3 backdrop-blur-sm sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-saffron-border bg-saffron-soft px-2.5 py-0.5 text-xs font-medium text-saffron-deep">
                <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                {skill.category} · 20-MCQ Proctored Exam
              </span>
              {quiz && (
                <span className="font-mono text-xs text-navy-muted tabular-nums">
                  Pass &ge; {quiz.passingPercentage}% ({quiz.passingScore}/{quiz.totalQuestions})
                </span>
              )}
              {examStarted && !isFullscreen && (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                  <ShieldAlert className="h-3 w-3" />
                  Windowed fallback
                </span>
              )}
            </div>
            <BlurText
              as="h2"
              text={`${skill.name} skill verification`}
              className="mt-1 truncate text-lg font-semibold text-navy sm:text-xl"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {examStarted && !result && (
              <>
                <div
                  aria-label="Remaining exam time"
                  className={cn(
                    'inline-flex h-10 items-center gap-2 rounded-full border px-4 font-mono text-sm font-semibold tabular-nums shadow-sm transition-colors',
                    timerUrgent
                      ? 'animate-pulse border-red-300 bg-red-50 text-red-700'
                      : timerWarn
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-teal-border bg-teal-soft text-teal'
                  )}
                >
                  <Clock className="h-4 w-4" strokeWidth={1.8} />
                  <span>{formatCountdown(examSecondsLeft)}</span>
                </div>

                <ShimmerButton
                  type="button"
                  disabled={submitting}
                  onClick={() => submitAssessment(null)}
                  className="h-10 rounded-full px-5 text-xs sm:text-sm"
                >
                  <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
                  {submitting ? 'Submitting...' : 'Submit Test'}
                </ShimmerButton>
              </>
            )}

            {!examStarted && (
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close skill test"
                className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border hairline bg-surface-canvas px-3.5 text-xs font-medium text-navy-secondary hover:bg-surface-muted hover:text-navy"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
                Close
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area fitted cleanly to viewport */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 lg:overflow-hidden">
        {error && (
          <div className="mx-auto mb-4 max-w-4xl">
            <ErrorBanner message={error} />
          </div>
        )}

        {loading ? (
          <div className="flex h-full items-center justify-center py-12">
            <LoadingState label={`Generating 20 unique ${skill.name} assessment questions`} />
          </div>
        ) : result ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-5xl space-y-5 overflow-y-auto pb-8 lg:h-full lg:pr-1"
          >
            {result.autoSubmittedReason && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.8} />
                <div>
                  <span className="font-semibold">Auto-submitted:</span> {result.autoSubmittedReason}
                </div>
              </div>
            )}

            <SpotlightCard className="p-6 sm:p-8">
              <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
                <AnimatedCircularProgressBar
                  value={result.percentage}
                  matchedCount={result.score}
                  requiredCount={result.totalQuestions}
                  size={140}
                />
                <div className="flex-1 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium">
                    {result.passed ? (
                      <span className="inline-flex items-center gap-1.5 text-green-700">
                        <Award className="h-4 w-4" strokeWidth={1.75} />
                        Passed ({result.percentage}%) · {result.skillName} verified on your profile!
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-saffron-deep">
                        <XCircle className="h-4 w-4" strokeWidth={1.75} />
                        Scored {result.score}/{result.totalQuestions} ({result.percentage}%) — Need &ge; 75% ({result.passingScore}/{result.totalQuestions})
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-navy-secondary">
                    {result.passed
                      ? `Your ${result.skillName} credential is verified and active across recruiter eligibility and match scores.`
                      : `Review the missed concepts and curated V2 learning resources below. Your next retake serves 20 brand-new questions.`}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1 sm:justify-start">
                    {!result.passed && (
                      <button
                        type="button"
                        disabled={cooldownLeft > 0}
                        onClick={handleRetake}
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-4 text-xs font-medium text-saffron-deep hover:bg-saffron/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {cooldownLeft > 0 ? (
                          <>
                            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Cooldown ({cooldownLeft}s)
                          </>
                        ) : (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Retake with 20 new questions
                          </>
                        )}
                      </button>
                    )}
                    <ShimmerButton type="button" onClick={handleCloseModal}>
                      {result.passed ? 'Done & return to profile' : 'Return to profile'}
                    </ShimmerButton>
                  </div>
                </div>
              </div>
            </SpotlightCard>

            {result.missedTopics.length > 0 && (
              <SpotlightCard className="p-6">
                <h3 className="text-sm font-semibold text-navy">
                  Missed concepts &amp; guided V2 study resources
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {result.missedTopics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                    >
                      {topic}
                    </span>
                  ))}
                </div>

                {result.recommendedResources.length > 0 && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {result.recommendedResources.map((res) => (
                      <a
                        key={res.id}
                        href={res.resourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring group flex flex-col justify-between rounded-2xl border hairline bg-surface-canvas p-4 transition-colors hover:border-teal-border hover:bg-teal-soft/25"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-teal">
                            <span>
                              {res.provider} · {res.resourceType}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                          </div>
                          <p className="mt-1 text-xs font-semibold text-navy group-hover:text-teal">
                            {res.title}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-navy-secondary">
                            {res.practiceTask}
                          </p>
                        </div>
                        <span className="mt-2 font-mono text-[10px] text-navy-muted">
                          Est. {res.estimatedMinutes} min
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </SpotlightCard>
            )}

            <SpotlightCard className="p-6">
              <h3 className="text-sm font-semibold text-navy">
                Detailed answer review ({result.score}/{result.totalQuestions} correct)
              </h3>
              <div className="mt-4 space-y-2.5">
                {result.feedback.map((item) => (
                  <div
                    key={item.questionId}
                    className={cn(
                      'rounded-2xl border p-4 text-xs',
                      item.correct
                        ? 'border-emerald-200 bg-emerald-50/45'
                        : 'border-amber-200 bg-amber-50/70'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full border hairline bg-white/70 px-2 py-0.5 text-[10px] font-medium text-navy-muted">
                          {item.topic}
                        </span>
                        <p className="mt-1.5 font-medium text-navy">
                          {item.questionId}. {item.prompt}
                        </p>
                      </div>
                      {item.correct ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" strokeWidth={1.8} />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.8} />
                      )}
                    </div>
                    <p className="mt-1.5 text-navy-secondary">
                      Your answer:{' '}
                      <span className="font-medium text-navy">
                        {item.selectedIndex >= 0
                          ? `${LETTERS[item.selectedIndex]}. ${item.options[item.selectedIndex]}`
                          : 'Unanswered'}
                      </span>{' '}
                      · Correct answer:{' '}
                      <span className="font-medium text-green-700">
                        {LETTERS[item.correctIndex]}. {item.options[item.correctIndex]}
                      </span>
                    </p>
                    <p className="mt-1 text-navy-muted">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </motion.div>
        ) : !examStarted && quiz ? (
          <div className="flex h-full items-center justify-center">
            <SpotlightCard className="w-full max-w-3xl p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.7} />
                Strict Proctored Skill Verification Briefing
              </div>
              <h3 className="mt-2 text-2xl font-semibold text-navy">
                {skill.name} — 20 Unique Question Exam (10:00 Timer)
              </h3>
              <p className="mt-2 text-sm text-navy-secondary">
                Questions are randomized uniquely for your account and never repeat previous attempts. Allow Camera &amp; Microphone when prompted to begin.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border hairline bg-surface-canvas p-4">
                  <p className="text-xs font-semibold text-navy">10-Minute Auto-Submit Timer &amp; 75% Pass</p>
                  <p className="mt-1 text-xs text-navy-secondary">
                    Score at least {quiz.passingScore}/{quiz.totalQuestions} (75%). Exam auto-submits automatically when 10:00 runs out.
                  </p>
                </div>
                <div className="rounded-2xl border hairline bg-surface-canvas p-4">
                  <p className="text-xs font-semibold text-navy">Mark for Review &amp; Question Palette</p>
                  <p className="mt-1 text-xs text-navy-secondary">
                    Track Answered, Marked for Review, and Unanswered questions in the right sidebar and jump to any question 1–20.
                  </p>
                </div>
                <div className="rounded-2xl border hairline bg-surface-canvas p-4">
                  <p className="text-xs font-semibold text-navy">Camera &amp; Microphone Integrity</p>
                  <p className="mt-1 text-xs text-navy-secondary">
                    Camera must stay unobstructed and microphone unmuted throughout; muting mic or blocking camera auto-submits immediately.
                  </p>
                </div>
                <div className="rounded-2xl border hairline bg-surface-canvas p-4">
                  <p className="text-xs font-semibold text-navy">Strict Fullscreen, Tab &amp; Popup Guard</p>
                  <p className="mt-1 text-xs text-navy-secondary">
                    Exiting fullscreen, switching tabs, or any external popup stealing focus automatically submits the test.
                  </p>
                </div>
              </div>

              {cooldownLeft > 0 && (
                <div className="mt-5 flex items-center gap-2 rounded-2xl border border-saffron-border bg-saffron-soft px-4 py-3 text-xs font-medium text-saffron-deep">
                  <Clock className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                  Study cooldown active from previous attempt: {cooldownLeft}s remaining.
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t hairline pt-5">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="focus-ring rounded-full border hairline bg-surface-canvas px-4 py-2 text-xs font-medium text-navy hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <ShimmerButton
                  type="button"
                  disabled={cooldownLeft > 0 || startingExam}
                  onClick={handleStartExam}
                >
                  <Maximize2 className="h-4 w-4" strokeWidth={1.7} />
                  {cooldownLeft > 0
                    ? `Wait ${cooldownLeft}s to start`
                    : startingExam
                    ? 'Starting Camera & Mic...'
                    : 'Enter Fullscreen & Start 10-Min Exam'}
                </ShimmerButton>
              </div>
            </SpotlightCard>
          </div>
        ) : quiz && currentQuestion ? (
          /* Full-Height 12-Column Responsive Exam Layout */
          <div className="grid h-full gap-4 lg:grid-cols-12">
            {/* LEFT 8 COLS: Spacious Question Stage filling height cleanly */}
            <SpotlightCard className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-8 lg:h-full lg:overflow-y-auto">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-navy px-3 py-1 font-mono text-xs font-semibold text-white tabular-nums">
                      Question {currentIndex + 1} / {quiz.totalQuestions}
                    </span>
                    <span className="rounded-full border border-teal-border bg-teal-soft px-3 py-1 text-xs font-medium text-teal">
                      {currentQuestion.topic}
                    </span>
                    {markedIndices[currentIndex] && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                        <Bookmark className="h-3 w-3 fill-current" />
                        Marked for review
                      </span>
                    )}
                  </div>

                  <span className="font-mono text-xs font-medium text-navy-secondary tabular-nums">
                    {answeredCount}/{quiz.totalQuestions} answered
                  </span>
                </div>

                <div className="mt-6">
                  <p className="text-base font-medium leading-relaxed text-navy sm:text-lg">
                    {currentIndex + 1}. {currentQuestion.prompt}
                  </p>

                  <div className="mt-5 space-y-3">
                    {currentQuestion.options.map((optionText, optIdx) => {
                      const selected = answers[currentIndex] === optIdx
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => selectOption(optIdx)}
                          aria-pressed={selected}
                          className={cn(
                            'focus-ring flex w-full items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left text-sm transition-all sm:text-base',
                            selected
                              ? 'border-green-600 bg-emerald-50/80 font-medium text-navy shadow-sm ring-1 ring-green-600/20'
                              : 'hairline bg-surface-canvas text-navy-secondary hover:border-teal/40 hover:bg-surface-muted/80 hover:text-navy'
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold',
                              selected
                                ? 'border-green-600 bg-green-600 text-white'
                                : 'hairline bg-surface-card text-navy-muted'
                            )}
                          >
                            {LETTERS[optIdx]}
                          </span>
                          <span className="flex-1 leading-snug">{optionText}</span>
                          {selected && (
                            <Check className="h-4 w-4 shrink-0 text-green-700" strokeWidth={2.2} aria-hidden="true" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2.5 border-t hairline pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                      className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full border hairline bg-surface-canvas px-4 text-xs font-medium text-navy hover:bg-surface-muted disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </button>

                    <button
                      type="button"
                      onClick={toggleMarkForReview}
                      aria-pressed={markedIndices[currentIndex]}
                      className={cn(
                        'focus-ring inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-medium transition-colors',
                        markedIndices[currentIndex]
                          ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted hover:text-navy'
                      )}
                    >
                      <Bookmark
                        className={cn('h-3.5 w-3.5', markedIndices[currentIndex] && 'fill-current')}
                        strokeWidth={1.7}
                      />
                      {markedIndices[currentIndex] ? 'Marked for Review' : 'Mark for Review'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {currentIndex < quiz.totalQuestions - 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentIndex((prev) => Math.min(quiz.totalQuestions - 1, prev + 1))
                        }
                        className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full bg-navy px-5 text-xs font-medium text-white hover:bg-navy/90"
                      >
                        Save &amp; Next
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}

                    <ShimmerButton
                      type="button"
                      disabled={submitting}
                      onClick={() => submitAssessment(null)}
                      className="h-10 rounded-full px-5 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
                      {submitting ? 'Submitting...' : 'Submit Test'}
                    </ShimmerButton>
                  </div>
                </div>
                <p className="text-[11px] text-navy-muted">
                  Shortcuts: <span className="font-mono">1–4</span> select option ·{' '}
                  <span className="font-mono">←/→</span> previous/next ·{' '}
                  <span className="font-mono">R</span> mark for review
                </p>
              </div>
            </SpotlightCard>

            {/* RIGHT 4 COLS: Camera + Live Equalizer Mic Controls + Separate Question Summary & 1-20 Palette */}
            <div className="flex flex-col gap-4 lg:col-span-4 lg:h-full lg:overflow-y-auto lg:pr-0.5">
              {/* Right Top Card: Live Camera + Microphone Button with Animated Equalizer */}
              <SpotlightCard className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 border-b hairline pb-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-navy-muted">
                    Camera &amp; Microphone
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-green-700">
                    <span
                      aria-hidden="true"
                      className={cn('h-1.5 w-1.5 rounded-full bg-green-600', !reducedMotion && 'animate-pulse')}
                    />
                    Active Proctor
                  </span>
                </div>

                <div className="mt-3 overflow-hidden rounded-2xl border hairline bg-navy/95 aspect-video flex items-center justify-center relative">
                  {cameraReady ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="p-4 text-center text-xs text-white/75">
                      <CameraOff className="mx-auto mb-1.5 h-5 w-5 opacity-70" />
                      <p>Camera inactive</p>
                    </div>
                  )}
                  <span
                    className={cn(
                      'absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm',
                      cameraReady && !cameraWarning
                        ? 'bg-emerald-950/75 text-emerald-200'
                        : 'bg-red-950/80 text-red-200'
                    )}
                  >
                    <Camera className="h-3 w-3" />
                    {cameraWarning ? 'Check camera' : 'Cam On'}
                  </span>
                </div>

                {cameraWarning && (
                  <p className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                    {cameraWarning}
                  </p>
                )}

                {/* Camera + Dynamic Equalizer Microphone Button Row */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div
                    className={cn(
                      'flex h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium',
                      cameraReady && !cameraWarning
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-700'
                    )}
                  >
                    {cameraReady ? (
                      <Camera className="h-4 w-4 text-green-600" strokeWidth={1.8} />
                    ) : (
                      <CameraOff className="h-4 w-4 text-red-600" strokeWidth={1.8} />
                    )}
                    <span>{cameraReady ? 'Camera On' : 'Cam Off'}</span>
                  </div>

                  <button
                    type="button"
                    disabled={!micAvailable}
                    onClick={toggleMicrophone}
                    title="Keep microphone unmuted for proctored verification (muting auto-submits)"
                    className={cn(
                      'focus-ring flex h-11 items-center justify-between gap-2 rounded-xl border px-3 text-xs font-medium transition-colors',
                      !micMuted && micAvailable
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        : 'border-red-200 bg-red-50 text-red-700'
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {!micMuted && micAvailable ? (
                        <Mic className="h-4 w-4 text-green-600" strokeWidth={1.8} />
                      ) : (
                        <MicOff className="h-4 w-4 text-red-600" strokeWidth={1.8} />
                      )}
                      <span>{!micMuted ? 'Mic Live' : 'Muted'}</span>
                    </span>

                    {/* 5 Vertical Audio Equalizer Bars Moving Dynamically With Speech Volume */}
                    <span
                      aria-hidden="true"
                      className="flex h-5 items-end gap-[2.5px]"
                    >
                      {equalizerHeights.map((pct, barIdx) => (
                        <span
                          key={barIdx}
                          className={cn(
                            'w-[3px] rounded-full',
                            reducedMotion ? 'transition-none' : 'transition-all duration-75',
                            !micMuted && micAvailable ? 'bg-green-600' : 'bg-red-300'
                          )}
                          style={{ height: `${reducedMotion ? 52 : pct}%` }}
                        />
                      ))}
                    </span>
                  </button>
                </div>

                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[10px] text-navy-muted">
                    <span>Voice input level (keep mic unmuted)</span>
                    <span className="font-mono tabular-nums">{audioLevel}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-green-600 transition-all duration-75"
                      style={{ width: `${micMuted ? 0 : Math.max(4, audioLevel)}%` }}
                    />
                  </div>
                </div>
              </SpotlightCard>

              {/* Right Bottom Card: Separate Question Summary + 1-20 Palette + Submit */}
              <SpotlightCard className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b hairline pb-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-navy-muted">
                      Question Summary
                    </span>
                    <span className="font-mono text-[11px] text-navy-muted tabular-nums">
                      Pass &ge; 75%
                    </span>
                  </div>

                  {/* 4 Explicit Summary Tiles */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border hairline bg-surface-canvas px-3 py-2">
                      <p className="text-[11px] text-navy-muted">Total questions</p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-navy tabular-nums">
                        {totalCount}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                      <p className="inline-flex items-center gap-1 text-[11px] text-emerald-800">
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        Answered
                      </p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-green-700 tabular-nums">
                        {answeredCount}
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2">
                      <p className="inline-flex items-center gap-1 text-[11px] text-amber-800">
                        <Bookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
                        Marked for review
                      </p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-amber-800 tabular-nums">
                        {markedCount}
                      </p>
                    </div>
                    <div className="rounded-xl border hairline bg-surface-muted/70 px-3 py-2">
                      <p className="inline-flex items-center gap-1 text-[11px] text-navy-muted">
                        <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        Unanswered
                      </p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-navy-secondary tabular-nums">
                        {unansweredCount}
                      </p>
                    </div>
                  </div>

                  {/* 1-20 Interactive Palette Grid */}
                  <div className="mt-4">
                    <p className="mb-2 text-[11px] font-medium text-navy-secondary">
                      Question Navigator (1–{totalCount})
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {quiz.questions.map((q, idx) => {
                        const isAnswered = answers[idx] !== null
                        const isMarked = markedIndices[idx]
                        const isCurrent = idx === currentIndex
                        const stateLabel =
                          isMarked && isAnswered
                            ? 'Answered and marked for review'
                            : isMarked
                            ? 'Marked for review'
                            : isAnswered
                            ? 'Answered'
                            : 'Unanswered'
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => setCurrentIndex(idx)}
                            aria-current={isCurrent ? 'step' : undefined}
                            aria-label={`Question ${idx + 1}, ${stateLabel}${isCurrent ? ', current question' : ''}`}
                            className={cn(
                              'relative flex h-8 items-center justify-center rounded-xl border font-mono text-xs font-semibold transition-all tabular-nums focus-ring',
                              isCurrent && 'ring-2 ring-navy ring-offset-1',
                              isMarked
                                ? 'border-amber-300 bg-amber-100 text-amber-900'
                                : isAnswered
                                ? 'border-green-600 bg-green-600 text-white'
                                : 'hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted'
                            )}
                          >
                            {idx + 1}
                            {isMarked && (
                              <Bookmark
                                aria-hidden="true"
                                className="absolute right-0.5 top-0.5 h-2.5 w-2.5 fill-amber-700 text-amber-800"
                              />
                            )}
                            {!isMarked && isAnswered && (
                              <Check
                                aria-hidden="true"
                                className="absolute right-0.5 top-0.5 h-2.5 w-2.5 text-white"
                                strokeWidth={2.5}
                              />
                            )}
                          </button>
                        )
                      })}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-navy-muted">
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-green-600 text-white">
                          <Check className="h-2 w-2" strokeWidth={3} aria-hidden="true" />
                        </span>
                        Answered
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-amber-400 text-amber-950">
                          <Bookmark className="h-2 w-2 fill-current" aria-hidden="true" />
                        </span>
                        Marked for Review
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Circle className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        Unanswered
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t hairline pt-3">
                  <ShimmerButton
                    type="button"
                    disabled={submitting}
                    onClick={() => submitAssessment(null)}
                    className="h-10 w-full rounded-full text-xs"
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
                    {submitting
                      ? 'Submitting Assessment...'
                      : `Submit Test (${answeredCount}/${totalCount} answered)`}
                  </ShimmerButton>
                </div>
              </SpotlightCard>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
