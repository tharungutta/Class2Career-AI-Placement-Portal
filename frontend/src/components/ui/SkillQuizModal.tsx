import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  AlertTriangle,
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
  Laptop,
  Maximize2,
  Mic,
  MicOff,
  RotateCcw,
  ScanFace,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { AnimatedTabs } from '@/components/ui/AnimatedTabs'
import { BlurText } from '@/components/ui/BlurText'
import { NumberTicker } from '@/components/ui/NumberTicker'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ErrorBanner, LoadingState } from '@/components/ui/States'
import { cn, isMobileQuizBlocked } from '@/lib/utils'
import type {
  ProctoringEventDto,
  SkillDto,
  SkillQuizDto,
  SkillQuizResultDto,
  StudentProfileDto,
} from '@/types/api'

function getFullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null }
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}

async function enterFullscreenStrict(el: HTMLElement | null): Promise<boolean> {
  const targets = [el, document.documentElement].filter((t): t is HTMLElement => Boolean(t))
  for (const target of targets) {
    try {
      const anyTarget = target as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
      if (typeof target.requestFullscreen === 'function') {
        await target.requestFullscreen()
      } else if (typeof anyTarget.webkitRequestFullscreen === 'function') {
        await anyTarget.webkitRequestFullscreen()
      }
      if (getFullscreenElement()) {
        return true
      }
    } catch {
      // Try next fallback element
    }
  }
  return Boolean(getFullscreenElement())
}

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
  const [mobileBlocked, setMobileBlocked] = useState<boolean>(() => isMobileQuizBlocked())
  const [fullscreenRetryNeeded, setFullscreenRetryNeeded] = useState(false)
  const [reportTab, setReportTab] = useState<'SUMMARY' | 'CONCEPTS' | 'REVIEW'>('SUMMARY')
  const [timeTakenSeconds, setTimeTakenSeconds] = useState(0)
  const [aiStatusLabel, setAiStatusLabel] = useState('AI Vision Warming Up...')
  const [warningPopup, setWarningPopup] = useState<{
    kind: 'OUT_OF_SCREEN' | 'MULTI_PERSON' | 'MOBILE_PHONE'
    title: string
    message: string
    strikeText: string
  } | null>(null)
  const proctoringEventsRef = useRef<ProctoringEventDto[]>([])
  const examStartAtRef = useRef<number | null>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const aiModelRef = useRef<{
    detect: (input: HTMLVideoElement, maxNumBoxes?: number, minScore?: number) => Promise<Array<{ class: string; score: number; bbox: [number, number, number, number] }>>
  } | null>(null)
  const strikesRef = useRef({ outOfScreen: 0, multiPerson: 0, mobilePhone: 0 })
  const lastStrikeAtRef = useRef({ outOfScreen: 0, multiPerson: 0, mobilePhone: 0 })

  const snapshotCountRef = useRef(0)

  const announceProctorWarning = useCallback((spokenText: string) => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(spokenText)
        utterance.rate = 1.0
        utterance.pitch = 1.0
        window.speechSynthesis.speak(utterance)
      }
    } catch {
      // Ignore if speech synthesis blocked by browser policy
    }
  }, [])

  const captureEvidenceSnapshot = useCallback((): string | null => {
    if (snapshotCountRef.current >= 3) return null
    const video = videoRef.current
    if (!video || video.readyState < 2 || video.videoWidth === 0) return null
    try {
      const cap = document.createElement('canvas')
      cap.width = 240
      cap.height = 135
      const cctx = cap.getContext('2d')
      if (!cctx) return null
      cctx.drawImage(video, 0, 0, cap.width, cap.height)
      if (overlayCanvasRef.current) {
        cctx.drawImage(overlayCanvasRef.current, 0, 0, cap.width, cap.height)
      }
      snapshotCountRef.current += 1
      return cap.toDataURL('image/jpeg', 0.5)
    } catch {
      return null
    }
  }, [])

  const recordProctoringEvent = useCallback(
    (eventType: string, detail: string, includeSnapshot = false) => {
      const snapshotDataUrl = includeSnapshot ? captureEvidenceSnapshot() : null
      proctoringEventsRef.current = [
        ...proctoringEventsRef.current,
        { eventType, detail, timestamp: new Date().toISOString(), snapshotDataUrl },
      ]
    },
    [captureEvidenceSnapshot]
  )

  useEffect(() => {
    const syncViewport = () => setMobileBlocked(isMobileQuizBlocked())
    syncViewport()
    window.addEventListener('resize', syncViewport)
    return () => window.removeEventListener('resize', syncViewport)
  }, [])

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
    if (getFullscreenElement()) {
      document.exitFullscreen().catch(() => {})
    }
  }, [])

  const submitAssessment = useCallback(
    async (autoReason: string | null) => {
      const activeQuiz = quizRef.current
      if (!activeQuiz || autoSubmitTriggeredRef.current) return
      autoSubmitTriggeredRef.current = true
      strictArmedRef.current = false
      setWarningPopup(null)

      const elapsed = examStartAtRef.current
        ? Math.max(1, Math.min(EXAM_DURATION_SECONDS, Math.round((Date.now() - examStartAtRef.current) / 1000)))
        : 0
      setTimeTakenSeconds(elapsed)

      if (autoReason) {
        recordProctoringEvent('AUTO_SUBMITTED', autoReason, true)
        announceProctorWarning(`Assessment auto submitted. ${autoReason}`)
      }

      setSubmitting(true)
      setError(null)
      const latestAnswers = answersRef.current.map((a) => (a === null ? -1 : a))

      try {
        const res = await studentApi.submitSkillQuiz(
          activeQuiz.skillId,
          latestAnswers,
          activeQuiz.quizSessionToken,
          autoReason,
          proctoringEventsRef.current
        )
        stopProctoringMedia()
        exitFullscreenSafe()
        setExamStarted(false)
        setReportTab('SUMMARY')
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
    [stopProctoringMedia, exitFullscreenSafe, onProfileUpdated, recordProctoringEvent]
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
    if (isMobileQuizBlocked()) {
      setMobileBlocked(true)
      stopProctoringMedia()
      exitFullscreenSafe()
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
      const active = Boolean(getFullscreenElement())
      setIsFullscreen(active)
      if (!active && strictArmedRef.current) {
        recordProctoringEvent('FULLSCREEN_EXIT', 'Exited fullscreen mode')
        submitAssessment('Exited fullscreen mode during assessment — exam auto-submitted.')
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden && strictArmedRef.current) {
        recordProctoringEvent('TAB_SWITCH', 'Switched browser tab')
        submitAssessment('Tab switch detected during assessment — exam auto-submitted.')
      }
    }

    const onWindowBlur = () => {
      if (strictArmedRef.current) {
        recordProctoringEvent('WINDOW_BLUR', 'Window or popup focus lost')
        submitAssessment('Popup or external window focus detected — exam auto-submitted.')
      }
    }

    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('webkitfullscreenchange', onFullscreenChange)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onWindowBlur)
    const fsWatchdog = window.setInterval(() => {
      if (strictArmedRef.current && enteredFullscreenRef.current && !getFullscreenElement()) {
        recordProctoringEvent('FULLSCREEN_EXIT', 'Fullscreen watchdog detected exit')
        submitAssessment('Exited fullscreen mode during assessment — exam auto-submitted.')
      }
    }, 600)
    return () => {
      window.clearInterval(fsWatchdog)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [examStarted, result, submitAssessment, recordProctoringEvent])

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

    // Lazy-load TensorFlow COCO-SSD AI detector for Face/Person & Mobile Phone detection
    if (!aiModelRef.current) {
      Promise.all([import('@tensorflow/tfjs'), import('@tensorflow-models/coco-ssd')])
        .then(async ([tf, cocoSsd]) => {
          await tf.ready()
          const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' })
          aiModelRef.current = model
          setAiStatusLabel('AI Face Tracking Active')
        })
        .catch(() => {
          setAiStatusLabel('AI Heuristic Guard Active')
        })
    } else {
      setAiStatusLabel('AI Face Tracking Active')
    }

    // AI Face/Presence + Multiple People + Mobile Phone Vision Monitor & Live Overlay Canvas
    const sampleCanvas = document.createElement('canvas')
    sampleCanvas.width = 64
    sampleCanvas.height = 36
    const ctx2d = sampleCanvas.getContext('2d', { willReadFrequently: true })
    let scanPhase = 0
    let busyDetect = false

    cameraCheckRef.current = window.setInterval(async () => {
      const video = videoRef.current
      if (!video || video.readyState < 2 || busyDetect) return
      if (!vTrack.enabled || vTrack.muted || vTrack.readyState !== 'live') {
        if (strictArmedRef.current) {
          recordProctoringEvent('CAMERA_BLOCKED', 'Camera feed disabled or disconnected')
          submitAssessment('Camera blocked or disabled — assessment auto-submitted.')
        }
        return
      }

      busyDetect = true
      try {
        let darkFrame = false
        if (ctx2d) {
          ctx2d.drawImage(video, 0, 0, sampleCanvas.width, sampleCanvas.height)
          const pixels = ctx2d.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data
          const count = sampleCanvas.width * sampleCanvas.height
          let sum = 0
          let sumSq = 0
          for (let i = 0; i < pixels.length; i += 4) {
            const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]
            sum += lum
            sumSq += lum * lum
          }
          const mean = sum / count
          const stdDev = Math.sqrt(Math.max(0, sumSq / count - mean * mean))
          darkFrame = mean < 14 || stdDev < 3.5
        }

        const predictions = aiModelRef.current
          ? await aiModelRef.current.detect(video, 8, 0.38).catch(() => [])
          : []
        const persons = predictions.filter((p) => p.class === 'person' && p.score >= 0.42)
        const phones = predictions.filter((p) => (p.class === 'cell phone' || p.class === 'remote') && p.score >= 0.40)

        // Draw animated AI face tracking reticle & bounding boxes over camera preview
        const overlay = overlayCanvasRef.current
        if (overlay && video.videoWidth > 0 && video.videoHeight > 0) {
          overlay.width = video.videoWidth
          overlay.height = video.videoHeight
          const octx = overlay.getContext('2d')
          if (octx) {
            octx.clearRect(0, 0, overlay.width, overlay.height)
            scanPhase = (scanPhase + 18) % overlay.height

            // Subtle sweeping horizontal AI scanner line
            const scanGrad = octx.createLinearGradient(0, scanPhase - 12, 0, scanPhase + 12)
            scanGrad.addColorStop(0, 'rgba(16, 185, 129, 0)')
            scanGrad.addColorStop(0.5, phones.length > 0 || persons.length !== 1 ? 'rgba(245, 158, 11, 0.45)' : 'rgba(16, 185, 129, 0.42)')
            scanGrad.addColorStop(1, 'rgba(16, 185, 129, 0)')
            octx.fillStyle = scanGrad
            octx.fillRect(0, Math.max(0, scanPhase - 12), overlay.width, 24)

            persons.forEach((p, idx) => {
              const [bx, by, bw, bh] = p.bbox
              // Upper region inside person bbox tracks face/head area cleanly
              const fx = bx + bw * 0.18
              const fy = by + bh * 0.04
              const fw = bw * 0.64
              const fh = Math.min(bh * 0.46, fw * 1.18)
              const color = idx === 0 && persons.length === 1 ? '#10B981' : '#EF4444'
              const corner = Math.max(10, Math.min(22, fw * 0.22))

              octx.strokeStyle = color
              octx.lineWidth = 2.5
              // 4 corner tracking brackets around face
              octx.beginPath()
              octx.moveTo(fx, fy + corner); octx.lineTo(fx, fy); octx.lineTo(fx + corner, fy)
              octx.moveTo(fx + fw - corner, fy); octx.lineTo(fx + fw, fy); octx.lineTo(fx + fw, fy + corner)
              octx.moveTo(fx, fy + fh - corner); octx.lineTo(fx, fy + fh); octx.lineTo(fx + corner, fy + fh)
              octx.moveTo(fx + fw - corner, fy + fh); octx.lineTo(fx + fw, fy + fh); octx.lineTo(fx + fw, fy + fh - corner)
              octx.stroke()

              // Center face reticle dot
              octx.fillStyle = color
              octx.beginPath()
              octx.arc(fx + fw / 2, fy + fh / 2, 2.5, 0, Math.PI * 2)
              octx.fill()

              octx.font = '600 12px ui-monospace, monospace'
              const label = idx === 0 ? `FACE TRACKED ${Math.round(p.score * 100)}%` : `EXTRA MEMBER`
              octx.fillText(label, fx, Math.max(16, fy - 6))
            })

            phones.forEach((ph) => {
              const [px, py, pw, phh] = ph.bbox
              octx.strokeStyle = '#EF4444'
              octx.lineWidth = 3
              octx.strokeRect(px, py, pw, phh)
              octx.fillStyle = '#EF4444'
              octx.font = '700 13px ui-monospace, monospace'
              octx.fillText(`MOBILE DETECTED`, px, Math.max(18, py - 6))
            })
          }
        }

        if (!strictArmedRef.current) return
        const now = Date.now()
        const STRIKE_GAP_MS = 4000

        // 1. Mobile Phone Rule (1st warning -> "Do not use mobile", 2nd -> Auto-submit)
        if (phones.length > 0) {
          setCameraWarning('Mobile phone detected on screen! Put your phone away immediately.')
          setAiStatusLabel('Mobile Phone Detected')
          if (now - lastStrikeAtRef.current.mobilePhone >= STRIKE_GAP_MS) {
            lastStrikeAtRef.current.mobilePhone = now
            strikesRef.current.mobilePhone += 1
            const count = strikesRef.current.mobilePhone
            recordProctoringEvent('MOBILE_DETECTED', `Mobile phone detected on screen (strike ${count}/2)`, true)
            if (count >= 2) {
              submitAssessment('Mobile phone detected twice on screen — exam auto-submitted.')
              return
            }
            announceProctorWarning('Warning! Mobile phone detected. Do not use a mobile phone during the exam.')
            setWarningPopup({
              kind: 'MOBILE_PHONE',
              title: 'Do Not Use Mobile Phone',
              message: 'A mobile device appeared in your camera frame. Remove any phone from the exam desk — a second detection will auto-submit your test.',
              strikeText: 'Warning 1 of 2 · Next detection auto-submits',
            })
          }
          return
        }

        // 2. Multiple Members Rule (>=2 persons: 1st & 2nd warning, 3rd -> Auto-submit)
        if (persons.length >= 2) {
          setCameraWarning('More than one person detected in the frame.')
          setAiStatusLabel('Multiple People Detected')
          if (now - lastStrikeAtRef.current.multiPerson >= STRIKE_GAP_MS) {
            lastStrikeAtRef.current.multiPerson = now
            strikesRef.current.multiPerson += 1
            const count = strikesRef.current.multiPerson
            recordProctoringEvent('MULTI_PERSON_DETECTED', `${persons.length} people on screen (strike ${count}/3)`, true)
            if (count >= 3) {
              submitAssessment('More members detected on screen 3 times — exam auto-submitted.')
              return
            }
            announceProctorWarning(`Warning ${count} of 3! Someone else detected on screen. Please remain alone.`)
            setWarningPopup({
              kind: 'MULTI_PERSON',
              title: 'Another Person Detected on Screen',
              message: 'Someone else appeared in your camera view. Ensure you are completely alone during the proctored test.',
              strikeText: `Warning ${count} of 3 · Auto-submits on 3rd occurrence`,
            })
          }
          return
        }

        // 3. Out of Screen / Camera Obstructed Rule (0 persons when AI model active, or dark frame)
        const modelLoaded = Boolean(aiModelRef.current)
        const noStudentVisible = darkFrame || (modelLoaded && persons.length === 0)
        if (noStudentVisible) {
          setCameraWarning('Please be in the screen — your face must remain clearly visible.')
          setAiStatusLabel('Student Out of Screen')
          if (now - lastStrikeAtRef.current.outOfScreen >= STRIKE_GAP_MS) {
            lastStrikeAtRef.current.outOfScreen = now
            strikesRef.current.outOfScreen += 1
            const count = strikesRef.current.outOfScreen
            recordProctoringEvent('OUT_OF_SCREEN', `Student face out of frame (strike ${count}/3)`, true)
            if (count >= 3) {
              submitAssessment('Out of screen 3 times during assessment — exam auto-submitted.')
              return
            }
            announceProctorWarning(`Warning ${count} of 3! Please be on the screen.`)
            setWarningPopup({
              kind: 'OUT_OF_SCREEN',
              title: 'Please Stay in the Screen',
              message: 'Your face was not detected in front of the camera. Stay centered and well-lit inside the exam frame.',
              strikeText: `Warning ${count} of 3 · Auto-submits on 3rd occurrence`,
            })
          }
          return
        }

        // All clear — student face cleanly tracked!
        darkFramesCountRef.current = 0
        setCameraWarning(null)
        setAiStatusLabel(modelLoaded ? 'AI Face Tracked' : 'Camera Verified')
      } finally {
        busyDetect = false
      }
    }, 950)

    return true
  }

  const handleStartExam = async () => {
    if (cooldownLeft > 0 || startingExam) return
    setStartingExam(true)
    setError(null)
    setFullscreenRetryNeeded(false)
    autoSubmitTriggeredRef.current = false
    strictArmedRef.current = false

    const hasActiveStream = Boolean(
      streamRef.current &&
      streamRef.current.getVideoTracks().some((t) => t.readyState === 'live') &&
      streamRef.current.getAudioTracks().some((t) => t.readyState === 'live')
    )

    if (!hasActiveStream) {
      const mediaOk = await startProctoringMedia()
      if (!mediaOk) {
        exitFullscreenSafe()
        setStartingExam(false)
        return
      }
    }

    const fsOk = await enterFullscreenStrict(containerRef.current)
    if (!fsOk) {
      enteredFullscreenRef.current = false
      setIsFullscreen(false)
      setFullscreenRetryNeeded(true)
      setStartingExam(false)
      return
    }

    enteredFullscreenRef.current = true
    setIsFullscreen(true)
    strikesRef.current = { outOfScreen: 0, multiPerson: 0, mobilePhone: 0 }
    lastStrikeAtRef.current = { outOfScreen: 0, multiPerson: 0, mobilePhone: 0 }
    snapshotCountRef.current = 0
    examStartAtRef.current = Date.now()
    setWarningPopup(null)
    proctoringEventsRef.current = [
      {
        eventType: 'EXAM_STARTED',
        detail: 'Entered strict fullscreen with live AI camera & microphone monitoring',
        timestamp: new Date().toISOString(),
      },
    ]
    setExamSecondsLeft(EXAM_DURATION_SECONDS)
    setExamStarted(true)
    setStartingExam(false)

    // Brief settle delay after fullscreen transition before arming strict exit triggers
    armTimerRef.current = window.setTimeout(() => {
      strictArmedRef.current = true
    }, 900)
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

  const topicBreakdown = useMemo(() => {
    if (!result?.feedback?.length) return []
    const byTopic = new Map<string, { topic: string; correct: number; total: number }>()
    for (const item of result.feedback) {
      const key = item.topic || 'Core Concepts'
      const cur = byTopic.get(key) ?? { topic: key, correct: 0, total: 0 }
      cur.total += 1
      if (item.correct) cur.correct += 1
      byTopic.set(key, cur)
    }
    return Array.from(byTopic.values())
      .map((entry) => ({
        ...entry,
        accuracy: Math.round((entry.correct * 100) / Math.max(1, entry.total)),
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
  }, [result])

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

  if (mobileBlocked) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-surface-canvas/95 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-quiz-blocked-title"
      >
        <SpotlightCard className="w-full max-w-md p-6 text-center shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-800">
            <Laptop className="h-7 w-7" strokeWidth={1.75} />
          </div>
          <h2 id="mobile-quiz-blocked-title" className="mt-4 text-lg font-semibold text-navy">
            Laptop required
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-navy-secondary">
            The <span className="font-medium text-navy">{skill.name}</span> 20-MCQ proctored skill test is blocked on mobile devices because it requires a laptop or desktop browser with fullscreen and camera monitoring.
          </p>
          <div className="mt-5 flex justify-center">
            <ShimmerButton type="button" onClick={handleCloseModal}>
              Back to profile
            </ShimmerButton>
          </div>
        </SpotlightCard>
      </div>
    )
  }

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
              <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-xs font-medium text-rose-950 shadow-sm">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" strokeWidth={1.9} />
                <div>
                  <p className="text-sm font-semibold text-rose-900">
                    Assessment Auto-Submitted Due to Proctoring Violation
                  </p>
                  <p className="mt-0.5 text-xs text-rose-800">{result.autoSubmittedReason}</p>
                </div>
              </div>
            )}

            <SpotlightCard className="p-6 sm:p-7">
              <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
                <AnimatedCircularProgressBar
                  value={result.percentage}
                  matchedCount={result.score}
                  requiredCount={result.totalQuestions}
                  size={136}
                />
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium',
                        result.passed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-saffron-border bg-saffron-soft text-saffron-deep'
                      )}
                    >
                      {result.passed ? <Award className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {result.passed
                        ? `Passed (${result.percentage}%) · ${result.skillName} Verified!`
                        : `Not Passed (${result.percentage}%) · Need >= 75%`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border hairline bg-surface-canvas px-3 py-1 font-mono text-xs text-navy tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-teal" />
                      Time taken: {formatCountdown(timeTakenSeconds)}
                    </span>
                  </div>

                  {/* 4 Complete Report KPI Cards */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-xl border hairline bg-surface-canvas px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-navy-muted">Final Score</p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-navy tabular-nums">
                        <NumberTicker value={result.score} />/{result.totalQuestions}
                      </p>
                    </div>
                    <div className="rounded-xl border hairline bg-surface-canvas px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-navy-muted">Avg Pace</p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-teal tabular-nums">
                        {Math.max(1, Math.round(timeTakenSeconds / Math.max(1, result.totalQuestions)))}s / Q
                      </p>
                    </div>
                    <div className="rounded-xl border hairline bg-surface-canvas px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-navy-muted">Lagging Topics</p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-saffron-deep tabular-nums">
                        {topicBreakdown.filter((t) => t.accuracy < 75).length}
                      </p>
                    </div>
                    <div className="rounded-xl border hairline bg-surface-canvas px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-navy-muted">AI Proctor</p>
                      <p
                        className={cn(
                          'mt-0.5 text-xs font-semibold',
                          result.autoSubmittedReason ? 'text-rose-700' : 'text-emerald-700'
                        )}
                      >
                        {result.autoSubmittedReason ? 'Flagged / Auto' : 'Verified Clean'}
                      </p>
                    </div>
                  </div>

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

            <div className="flex flex-wrap items-center justify-between gap-2">
              <AnimatedTabs
                layoutGroupId="quiz-report-tabs"
                value={reportTab}
                onChange={setReportTab}
                tabs={[
                  { value: 'SUMMARY', label: 'Concept Performance Report' },
                  { value: 'CONCEPTS', label: `Lagging Concepts & Study Plan (${result.missedTopics.length})` },
                  { value: 'REVIEW', label: `Answer Review (${result.totalQuestions})` },
                ]}
              />
            </div>

            {reportTab === 'SUMMARY' && (
              <div className="grid gap-5 lg:grid-cols-12">
                <SpotlightCard className="p-6 lg:col-span-7">
                  <h3 className="text-sm font-semibold text-navy">
                    Topic-by-Topic Accuracy Breakdown
                  </h3>
                  <p className="mt-1 text-xs text-navy-muted">
                    Concepts below 75% accuracy appear in amber so you know exactly what to revise next.
                  </p>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topicBreakdown}
                        layout="vertical"
                        margin={{ top: 4, right: 18, left: 8, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 27, 45, 0.08)" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#66758B' }} />
                        <YAxis
                          type="category"
                          dataKey="topic"
                          width={125}
                          tick={{ fontSize: 11, fill: '#0F1B2D' }}
                        />
                        <Tooltip
                          formatter={(val: number) => [`${val}% accuracy`, 'Score']}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: 'rgba(15, 27, 45, 0.12)',
                            borderRadius: '10px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="accuracy" radius={[0, 6, 6, 0]}>
                          {topicBreakdown.map((entry) => (
                            <Cell
                              key={entry.topic}
                              fill={entry.accuracy >= 75 ? '#0F766E' : '#D97706'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </SpotlightCard>

                <SpotlightCard className="space-y-4 p-6 lg:col-span-5">
                  <div>
                    <h3 className="text-sm font-semibold text-navy">Exam Strength &amp; Lag Diagnostic</h3>
                    <p className="mt-1 text-xs text-navy-secondary">
                      Answered {result.feedback.filter((f) => f.selectedIndex >= 0).length} of {result.totalQuestions} questions in{' '}
                      <span className="font-mono font-semibold text-navy">{formatCountdown(timeTakenSeconds)}</span>.
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-teal">
                      Mastered Concepts (&gt;= 75%)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {topicBreakdown.filter((t) => t.accuracy >= 75).length === 0 ? (
                        <span className="text-xs text-navy-muted">None cleared &gt;=75% yet.</span>
                      ) : (
                        topicBreakdown
                          .filter((t) => t.accuracy >= 75)
                          .map((t) => (
                            <span
                              key={t.topic}
                              className="rounded-full border border-teal-border bg-teal-soft px-2.5 py-0.5 text-[11px] font-medium text-teal"
                            >
                              {t.topic} ({t.correct}/{t.total})
                            </span>
                          ))
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-saffron-deep">
                      Concepts Where You Lag (&lt; 75%)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {topicBreakdown.filter((t) => t.accuracy < 75).length === 0 ? (
                        <span className="text-xs text-emerald-700">Zero lagging concepts!</span>
                      ) : (
                        topicBreakdown
                          .filter((t) => t.accuracy < 75)
                          .map((t) => (
                            <span
                              key={t.topic}
                              className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800"
                            >
                              {t.topic} ({t.correct}/{t.total} · {t.accuracy}%)
                            </span>
                          ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border hairline bg-surface-canvas p-3.5 text-xs">
                    <p className="font-semibold text-navy">AI Proctoring Integrity Log</p>
                    <p className="mt-1 text-navy-secondary">
                      {proctoringEventsRef.current.length <= 1
                        ? 'No out-of-screen, multi-person, mobile phone, or focus warnings recorded.'
                        : `${proctoringEventsRef.current.length - 1} integrity event(s) logged and audited with the Placement Cell.`}
                    </p>
                  </div>
                </SpotlightCard>
              </div>
            )}

            {reportTab === 'CONCEPTS' && (
              <SpotlightCard className="p-6">
                <h3 className="text-sm font-semibold text-navy">
                  Missed concepts &amp; guided V2 study resources
                </h3>
                {result.missedTopics.length === 0 ? (
                  <p className="mt-2 text-xs text-emerald-700">
                    Perfect concept coverage! Zero weak topics flagged in this attempt.
                  </p>
                ) : (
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
                )}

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

            {reportTab === 'REVIEW' && (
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
            )}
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

              {fullscreenRetryNeeded && (
                <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-teal-border bg-teal-soft px-4 py-3 text-xs font-medium text-teal">
                  <Maximize2 className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                  Camera &amp; microphone verified! Click the button below once to lock Fullscreen and begin your 10-minute exam.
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
                    : fullscreenRetryNeeded
                    ? 'Lock Fullscreen & Begin Exam'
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
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                      <canvas
                        ref={overlayCanvasRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                      />
                      {!reducedMotion && (
                        <motion.div
                          aria-hidden="true"
                          initial={{ top: '6%' }}
                          animate={{ top: ['6%', '88%', '6%'] }}
                          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute inset-x-3 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent shadow-[0_0_8px_rgba(16,185,129,0.85)]"
                        />
                      )}
                    </>
                  ) : (
                    <div className="p-4 text-center text-xs text-white/75">
                      <CameraOff className="mx-auto mb-1.5 h-5 w-5 opacity-70" />
                      <p>Camera inactive</p>
                    </div>
                  )}
                  <span
                    className={cn(
                      'absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium backdrop-blur-sm',
                      cameraReady && !cameraWarning
                        ? 'bg-emerald-950/80 text-emerald-200'
                        : 'bg-red-950/85 text-red-200'
                    )}
                  >
                    <ScanFace className="h-3 w-3" />
                    {aiStatusLabel}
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

      <AnimatePresence>
        {warningPopup && examStarted && !result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/60 p-4 backdrop-blur-xs"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="proctor-warning-title"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border border-rose-200 bg-surface-card p-6 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600">
                {warningPopup.kind === 'MOBILE_PHONE' ? (
                  <Smartphone className="h-7 w-7" />
                ) : warningPopup.kind === 'MULTI_PERSON' ? (
                  <Users className="h-7 w-7" />
                ) : (
                  <AlertTriangle className="h-7 w-7" />
                )}
              </div>
              <span className="mt-3 inline-block rounded-full border border-rose-200 bg-rose-50 px-3 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
                {warningPopup.strikeText}
              </span>
              <h3 id="proctor-warning-title" className="mt-2.5 text-lg font-semibold text-navy">
                {warningPopup.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-navy-secondary">
                {warningPopup.message}
              </p>
              <div className="mt-5 flex justify-center">
                <ShimmerButton type="button" onClick={() => setWarningPopup(null)}>
                  Acknowledge &amp; Resume Exam
                </ShimmerButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
