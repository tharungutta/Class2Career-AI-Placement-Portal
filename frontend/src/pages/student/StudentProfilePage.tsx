import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileSearch,
  FileText,
  History,
  Laptop,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { skillApi, studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { BorderBeamBar } from '@/components/ui/MagicPrimitives'
import { AnimatedTabs, TransitionPanel } from '@/components/ui/MotionPrimitives'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { SkillQuizModal } from '@/components/ui/SkillQuizModal'
import { TextMorph } from '@/components/ui/TextEffects'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn, formatDateTime, isMobileQuizBlocked } from '@/lib/utils'
import type { SkillAttemptHistoryGroupDto, SkillDto, StudentProfileDto } from '@/types/api'

type ProfileStudioTab = 'OVERVIEW' | 'SKILLS' | 'HISTORY'

export function StudentProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileStudioTab>('OVERVIEW')
  const [profile, setProfile] = useState<StudentProfileDto | null>(null)
  const [fullName, setFullName] = useState('')
  const [department, setDepartment] = useState('')
  const [graduationYear, setGraduationYear] = useState('')
  const [cgpa, setCgpa] = useState('')
  const [bio, setBio] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])
  const [catalog, setCatalog] = useState<SkillDto[]>([])
  const [skillHistory, setSkillHistory] = useState<SkillAttemptHistoryGroupDto[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedFeedback, setSavedFeedback] = useState(false)
  const [mobileQuizBlocked, setMobileQuizBlocked] = useState<boolean>(() => isMobileQuizBlocked())
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadingResume, setUploadingResume] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [activeQuizSkill, setActiveQuizSkill] = useState<SkillDto | null>(null)
  const [skillToRemove, setSkillToRemove] = useState<SkillDto | null>(null)

  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const resumeInputRef = useRef<HTMLInputElement | null>(null)
  const savedTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const syncViewport = () => setMobileQuizBlocked(isMobileQuizBlocked())
    syncViewport()
    window.addEventListener('resize', syncViewport)
    return () => {
      window.removeEventListener('resize', syncViewport)
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current)
      }
    }
  }, [])

  const syncProfile = (p: StudentProfileDto) => {
    setProfile(p)
    setFullName(p.fullName)
    setDepartment(p.department ?? '')
    setGraduationYear(p.graduationYear ? String(p.graduationYear) : '')
    setCgpa(p.cgpa !== null ? String(p.cgpa) : '')
    setBio(p.bio ?? '')
    setSelectedSkillIds(p.skills.map((s) => s.id))
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [prof, skills, history] = await Promise.all([
        studentApi.getProfile(),
        skillApi.list(),
        studentApi.getSkillHistory().catch(() => []),
      ])
      syncProfile(prof)
      setCatalog(skills)
      setSkillHistory(history)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const hasCooldown = skillHistory.some((g) => g.cooldownSecondsRemaining > 0)
    if (!hasCooldown) return
    const timer = window.setInterval(() => {
      setSkillHistory((prev) =>
        prev.map((g) =>
          g.cooldownSecondsRemaining > 0
            ? { ...g, cooldownSecondsRemaining: Math.max(0, g.cooldownSecondsRemaining - 1) }
            : g
        )
      )
    }, 1000)
    return () => window.clearInterval(timer)
  }, [skillHistory])

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingPhoto(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await studentApi.uploadPhoto(file)
      syncProfile(updated)
      window.dispatchEvent(new Event('pp-profile-updated'))
      setSuccess('Profile photo updated.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to upload photo')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleDeletePhoto = async () => {
    setUploadingPhoto(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await studentApi.deletePhoto()
      syncProfile(updated)
      window.dispatchEvent(new Event('pp-profile-updated'))
      setSuccess('Profile photo removed.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to remove photo')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleResumeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingResume(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await studentApi.uploadResume(file)
      syncProfile(updated)
      window.dispatchEvent(new Event('pp-profile-updated'))
      const scoreInfo =
        updated.atsScore !== null
          ? ` ATS Score: ${Number(updated.atsScore).toFixed(1)}% (${
              updated.atsEligibleToApply ? 'Apply unlocked' : 'needs > 80% to apply'
            }).`
          : ''
      setSuccess(`Resume "${updated.resumeFilename}" uploaded and analyzed.${scoreInfo}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to upload resume')
    } finally {
      setUploadingResume(false)
    }
  }

  const handleDeleteResume = async () => {
    setUploadingResume(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await studentApi.deleteResume()
      syncProfile(updated)
      window.dispatchEvent(new Event('pp-profile-updated'))
      setSuccess('Resume removed from profile.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to remove resume')
    } finally {
      setUploadingResume(false)
    }
  }

  const handleSkillClick = (skill: SkillDto) => {
    setSuccess(null)
    if (selectedSkillIds.includes(skill.id)) {
      setSkillToRemove(skill)
    } else if (mobileQuizBlocked) {
      setError('Laptop required: 20-MCQ proctored skill tests cannot be opened on mobile devices.')
    } else {
      setActiveQuizSkill(skill)
    }
  }

  const confirmRemoveSkill = async () => {
    if (!skillToRemove) return
    const nextIds = selectedSkillIds.filter((id) => id !== skillToRemove.id)
    setSkillToRemove(null)
    try {
      const updated = await studentApi.updateSkills(nextIds)
      setProfile(updated)
      setSelectedSkillIds(updated.skills.map((s) => s.id))
      window.dispatchEvent(new Event('pp-profile-updated'))
      setSuccess(`Removed "${skillToRemove.name}" from your verified skill profile.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update skills')
    }
  }

  const handleQuizProfileUpdated = (updated: StudentProfileDto, unlockedName?: string) => {
    setProfile(updated)
    setSelectedSkillIds(updated.skills.map((s) => s.id))
    studentApi
      .getSkillHistory()
      .then(setSkillHistory)
      .catch(() => {})
    if (unlockedName) {
      setSuccess(`Passed 20-MCQ proctored test (>=75%). "${unlockedName}" is now verified on your profile.`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const updated = await studentApi.updateProfile({
        fullName,
        department: department.trim() || null,
        graduationYear: graduationYear ? Number(graduationYear) : null,
        cgpa: cgpa ? Number(cgpa) : null,
        bio: bio.trim() || null,
        skillIds: selectedSkillIds,
      })
      syncProfile(updated)
      window.dispatchEvent(new Event('pp-profile-updated'))
      setSuccess('Academic details saved. Opportunity match scores refreshed.')
      setSavedFeedback(true)
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current)
      }
      savedTimerRef.current = window.setTimeout(() => {
        setSavedFeedback(false)
      }, 3200)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save profile')
    } finally {
      setSaving(false)
    }
  }

  const groupedSkills = catalog.reduce<Record<string, SkillDto[]>>((acc, skill) => {
    acc[skill.category] = acc[skill.category] || []
    acc[skill.category].push(skill)
    return acc
  }, {})

  return (
    <WorkspaceShell
      title="Profile & verification studio"
      subtitle="Manage academic criteria, resume & portrait files, and 20-MCQ proctored skill badges."
      actions={
        <AnimatedTabs
          layoutGroupId="student-profile-studio-tabs"
          value={activeTab}
          onChange={setActiveTab}
          tabs={[
            { value: 'OVERVIEW', label: 'Photo, Resume & Academic Info' },
            { value: 'SKILLS', label: 'Skill Vault', badge: selectedSkillIds.length },
            { value: 'HISTORY', label: 'Quiz History', badge: skillHistory.length },
          ]}
        />
      }
    >
      {loading || !profile ? (
        <LoadingState label="Loading profile and skill catalog" />
      ) : (
        <div className="space-y-5">
          {error && <ErrorBanner message={error} onRetry={load} />}
          {success && <SuccessBanner message={success} />}

          <TransitionPanel activeKey={activeTab}>
            {activeTab === 'OVERVIEW' && (
              <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                {/* Left 5 cols: Photo Portrait + Resume & ATS Gate combined */}
                <div className="space-y-6 lg:col-span-5">
                  <div className="panel-surface flex items-center gap-5 rounded-2xl p-6">
                    <ProfileAvatar
                      name={profile.fullName}
                      hasPhoto={profile.hasPhoto}
                      photoUrl={profile.photoUrl}
                      size="xl"
                      className="ring-4 ring-paper-muted"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-ink-muted">Profile portrait</p>
                      <h2 className="mt-0.5 truncate font-display text-base font-bold text-ink">
                        {profile.fullName}
                      </h2>
                      <p className="mt-1 text-xs text-ink-secondary">
                        PNG, JPG, or WEBP up to 2 MB.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handlePhotoChange}
                          className="sr-only"
                          aria-label="Upload profile photo"
                        />
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={() => photoInputRef.current?.click()}
                          className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg bg-obsidian px-3 text-xs font-medium text-white hover:bg-obsidian-muted disabled:opacity-50"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          {uploadingPhoto ? 'Uploading...' : profile.hasPhoto ? 'Replace' : 'Upload'}
                        </button>
                        {profile.hasPhoto && (
                          <button
                            type="button"
                            disabled={uploadingPhoto}
                            onClick={handleDeletePhoto}
                            className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border hairline bg-paper px-3 text-xs font-medium text-ink-secondary hover:bg-signal-crimson-soft hover:text-signal-crimson"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="panel-surface rounded-2xl p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border hairline bg-paper text-cobalt">
                          <FileText className="h-4 w-4" strokeWidth={1.6} />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-base font-bold text-ink">
                              Resume &amp; ATS gate
                            </h2>
                            {profile.hasResume && profile.atsScore !== null && (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs font-medium tabular-nums',
                                  profile.atsEligibleToApply
                                    ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                                    : 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                                )}
                              >
                                {profile.atsEligibleToApply ? (
                                  <ShieldCheck className="h-3 w-3" />
                                ) : (
                                  <Lock className="h-3 w-3" />
                                )}
                                ATS {Number(profile.atsScore).toFixed(1)}%
                              </span>
                            )}
                          </div>
                          {profile.hasResume && profile.resumeFilename ? (
                            <p className="mt-1 font-mono text-xs text-ink-secondary">
                              {profile.resumeFilename} · Updated {formatDateTime(profile.resumeUpdatedAt)}
                            </p>
                          ) : (
                            <p className="mt-1 text-xs text-ink-secondary">
                              Upload a PDF, DOC, or DOCX resume (max 5 MB) and score &gt; 80% to apply.
                            </p>
                          )}
                        </div>
                      </div>

                      <input
                        ref={resumeInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleResumeChange}
                        className="sr-only"
                        aria-label="Upload resume file"
                      />
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={uploadingResume}
                        onClick={() => resumeInputRef.current?.click()}
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-obsidian px-4 text-xs font-medium text-white hover:bg-obsidian-muted disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingResume
                          ? 'Uploading...'
                          : profile.hasResume
                          ? 'Replace resume'
                          : 'Upload resume'}
                      </button>

                      <Link
                        to="/student/ats-checker"
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper px-3.5 text-xs font-medium text-ink hover:bg-paper-muted"
                      >
                        <FileSearch className="h-3.5 w-3.5 text-cobalt" />
                        Open ATS audit
                      </Link>

                      {profile.hasResume && profile.resumeUrl && (
                        <>
                          <a
                            href={profile.resumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper px-3.5 text-xs font-medium text-cobalt hover:bg-cobalt-soft"
                          >
                            View file
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled={uploadingResume}
                            onClick={handleDeleteResume}
                            className="focus-ring inline-flex h-9 items-center gap-1 rounded-lg border hairline bg-paper px-3.5 text-xs font-medium text-ink-secondary hover:bg-signal-crimson-soft hover:text-signal-crimson disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right 7 cols: Academic Profile & Eligibility Form with Save Animation */}
                <motion.form
                  onSubmit={handleSubmit}
                  animate={
                    savedFeedback
                      ? { scale: [1, 1.01, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'panel-elevated overflow-hidden rounded-2xl transition-all lg:col-span-7',
                    savedFeedback && 'ring-2 ring-signal-emerald/60'
                  )}
                >
                  <BorderBeamBar />
                  <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-ink">
                          Academic profile &amp; eligibility
                        </h2>
                        <p className="mt-1 text-xs text-ink-secondary">
                          Used independently from skill matching to determine campus eligibility.
                        </p>
                      </div>

                      <AnimatePresence>
                        {savedFeedback && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.85, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: -4 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-signal-emerald-border bg-signal-emerald-soft px-3 py-1 text-xs font-semibold text-signal-emerald shadow-sm"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                            Academic info synced
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="prof-name" className="block text-sm font-medium text-ink">
                          Full name
                        </label>
                        <input
                          id="prof-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                        />
                      </div>

                      <div>
                        <label htmlFor="prof-dept" className="block text-sm font-medium text-ink">
                          Department
                        </label>
                        <input
                          id="prof-dept"
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          placeholder="Computer Science"
                          className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                        />
                      </div>

                      <div>
                        <label htmlFor="prof-year" className="block text-sm font-medium text-ink">
                          Graduation year
                        </label>
                        <input
                          id="prof-year"
                          type="number"
                          min={2020}
                          max={2035}
                          value={graduationYear}
                          onChange={(e) => setGraduationYear(e.target.value)}
                          className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink tabular-nums"
                        />
                      </div>

                      <div>
                        <label htmlFor="prof-cgpa" className="block text-sm font-medium text-ink">
                          CGPA (0.00 to 10.00)
                        </label>
                        <input
                          id="prof-cgpa"
                          type="number"
                          step="0.01"
                          min={0}
                          max={10}
                          value={cgpa}
                          onChange={(e) => setCgpa(e.target.value)}
                          className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink tabular-nums"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="prof-bio" className="block text-sm font-medium text-ink">
                          Summary &amp; coursework focus
                        </label>
                        <textarea
                          id="prof-bio"
                          rows={3}
                          maxLength={1000}
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          className="focus-ring mt-1.5 w-full rounded-lg border hairline bg-paper p-3 text-sm text-ink"
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
                      <span className="text-xs text-ink-muted">
                        Changes immediately recalculate role eligibility across published openings.
                      </span>
                      <motion.button
                        type="submit"
                        disabled={saving}
                        whileTap={{ scale: 0.97 }}
                        className={cn(
                          'focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white transition-colors disabled:opacity-50',
                          savedFeedback ? 'bg-signal-emerald shadow-md shadow-emerald-500/20' : 'bg-cobalt hover:bg-cobalt-hover'
                        )}
                      >
                        {savedFeedback && <CheckCircle2 className="h-4 w-4" />}
                        <TextMorph>
                          {saving ? 'Saving...' : savedFeedback ? 'Saved!' : 'Save academic details'}
                        </TextMorph>
                      </motion.button>
                    </div>
                  </div>
                </motion.form>
              </div>
            )}

            {activeTab === 'SKILLS' && (
              <div className="panel-surface rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      18-skill catalog (20-MCQ proctored verified)
                    </h2>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Select an unverified skill to launch a fullscreen camera-monitored 20-question exam (pass at &ge; 75% / 15 of 20).
                    </p>
                  </div>
                  <span className="rounded-md border border-cobalt-border bg-cobalt-soft px-2.5 py-1 font-mono text-xs font-medium text-cobalt tabular-nums">
                    {selectedSkillIds.length} verified
                  </span>
                </div>

                {mobileQuizBlocked && (
                  <div
                    role="status"
                    className="mt-4 flex items-start gap-3 rounded-xl border border-signal-ochre-border bg-signal-ochre-soft p-3.5 text-ink"
                  >
                    <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-signal-ochre" strokeWidth={1.7} />
                    <div>
                      <p className="text-xs font-semibold">Laptop required for proctored exams</p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        20-MCQ proctored skill tests require a desktop or laptop browser with fullscreen and camera monitoring.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-5 space-y-5">
                  {Object.entries(groupedSkills).map(([category, list]) => (
                    <div key={category}>
                      <h3 className="text-xs font-medium text-ink-muted">{category}</h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {list.map((skill) => {
                          const active = selectedSkillIds.includes(skill.id)
                          const blockedUnverified = !active && mobileQuizBlocked
                          return (
                            <button
                              key={skill.id}
                              type="button"
                              disabled={blockedUnverified}
                              title={
                                blockedUnverified
                                  ? 'Laptop required to take 20-MCQ skill tests'
                                  : undefined
                              }
                              onClick={() => handleSkillClick(skill)}
                              aria-pressed={active}
                              className={cn(
                                'focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                                active
                                  ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                                  : blockedUnverified
                                  ? 'cursor-not-allowed border-signal-ochre-border bg-signal-ochre-soft/50 text-ink-muted opacity-75'
                                  : 'hairline bg-paper text-ink-secondary hover:border-cobalt-border hover:bg-cobalt-soft/50 hover:text-ink'
                              )}
                            >
                              {active ? (
                                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                              ) : blockedUnverified ? (
                                <Laptop className="h-3.5 w-3.5 text-signal-ochre" strokeWidth={1.6} />
                              ) : (
                                <Sparkles className="h-3 w-3 text-cobalt" strokeWidth={1.7} />
                              )}
                              <span>{skill.name}</span>
                              {!active && (
                                <span className="rounded border hairline bg-paper-card px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                                  {blockedUnverified ? 'Laptop' : '20 MCQ'}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'HISTORY' && (
              <div className="panel-surface rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                    <h2 className="text-base font-semibold text-ink">
                      Skill assessment cooldown &amp; attempt history
                    </h2>
                  </div>
                  <span className="text-xs text-ink-muted">
                    Missed topics link to targeted study guides before non-repeating retakes
                  </span>
                </div>

                {skillHistory.length === 0 ? (
                  <p className="mt-5 text-sm text-ink-secondary">
                    No skill assessments attempted yet. Open the Skill Vault tab to take your first 20-MCQ exam.
                  </p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {skillHistory.map((group) => {
                      const catalogSkill = catalog.find((c) => c.id === group.skillId)
                      return (
                        <div key={group.skillId} className="rounded-xl border hairline bg-paper p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-ink">{group.skillName}</h3>
                                <span className="rounded-md border hairline bg-paper-card px-2 py-0.5 text-[11px] text-ink-muted">
                                  {group.category}
                                </span>
                                <span
                                  className={cn(
                                    'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                                    group.verified
                                      ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                                      : 'border-signal-ochre-border bg-signal-ochre-soft text-signal-ochre'
                                  )}
                                >
                                  {group.verified ? 'Verified' : 'Retake required (<75%)'}
                                </span>
                                {group.cooldownSecondsRemaining > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-signal-ochre-border bg-signal-ochre-soft px-2 py-0.5 font-mono text-[11px] font-medium text-signal-ochre tabular-nums">
                                    <Clock className="h-3 w-3" />
                                    Cooldown {group.cooldownSecondsRemaining}s
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 font-mono text-xs text-ink-secondary tabular-nums">
                                Best: {group.bestScore}/{group.attempts[0]?.totalQuestions ?? 20} ({group.bestPercentage}%) · {group.attempts.length} attempt{group.attempts.length === 1 ? '' : 's'}
                              </p>
                            </div>

                            {!group.verified && catalogSkill && (
                              <button
                                type="button"
                                disabled={mobileQuizBlocked || group.cooldownSecondsRemaining > 0}
                                onClick={() =>
                                  mobileQuizBlocked
                                    ? setError('Laptop required: 20-MCQ proctored skill tests cannot be opened on mobile devices.')
                                    : setActiveQuizSkill(catalogSkill)
                                }
                                className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg bg-cobalt px-3 text-xs font-medium text-white hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {mobileQuizBlocked ? (
                                  <Laptop className="h-3.5 w-3.5" />
                                ) : (
                                  <RotateCcw className="h-3.5 w-3.5" />
                                )}
                                {mobileQuizBlocked
                                  ? 'Laptop required'
                                  : group.cooldownSecondsRemaining > 0
                                  ? `Wait ${group.cooldownSecondsRemaining}s`
                                  : 'Retake (20 new MCQs)'}
                              </button>
                            )}
                          </div>

                          {group.latestMissedTopics.length > 0 && (
                            <div className="mt-3">
                              <p className="text-[11px] font-medium text-ink-muted">
                                Missed concepts in latest attempt:
                              </p>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {group.latestMissedTopics.map((topic) => (
                                  <span
                                    key={topic}
                                    className="rounded-md border border-signal-ochre-border bg-signal-ochre-soft px-2 py-0.5 text-[11px] font-medium text-signal-ochre"
                                  >
                                    {topic}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {group.recommendedResources.length > 0 && (
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                              {group.recommendedResources.map((res) => (
                                <a
                                  key={res.id}
                                  href={res.resourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="focus-ring flex items-center justify-between gap-2 rounded-lg border hairline bg-paper-card px-3 py-2 text-xs hover:border-cobalt-border"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-ink">{res.title}</p>
                                    <p className="truncate text-[11px] text-ink-muted">
                                      {res.provider} · {res.estimatedMinutes} min
                                    </p>
                                  </div>
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-cobalt" />
                                </a>
                              ))}
                            </div>
                          )}

                          <div className="mt-3 space-y-1.5 border-t hairline pt-3">
                            {group.attempts.map((att) => (
                              <div
                                key={att.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={cn(
                                      'font-mono font-semibold tabular-nums',
                                      att.passed ? 'text-signal-emerald' : 'text-signal-ochre'
                                    )}
                                  >
                                    {att.score}/{att.totalQuestions} ({att.percentage}%)
                                  </span>
                                  <span className="text-ink-muted">
                                    {att.passed ? 'Passed' : 'Not passed'}
                                  </span>
                                  {att.missedTopics.length > 0 && (
                                    <span className="text-[11px] text-ink-secondary">
                                      · Missed: {att.missedTopics.slice(0, 3).join(', ')}
                                      {att.missedTopics.length > 3 ? ` +${att.missedTopics.length - 3}` : ''}
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                  {formatDateTime(att.attemptedAt)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </TransitionPanel>

          <AnimatePresence>
            {activeQuizSkill && (
              <SkillQuizModal
                skill={activeQuizSkill}
                onClose={() => setActiveQuizSkill(null)}
                onProfileUpdated={handleQuizProfileUpdated}
              />
            )}
          </AnimatePresence>

          <ConfirmDialog
            open={Boolean(skillToRemove)}
            title={skillToRemove ? `Remove ${skillToRemove.name}?` : 'Remove skill?'}
            description="Removing a verified skill means you will need to retake and pass the 20-question proctored assessment (>=75%) to re-add it."
            confirmLabel="Remove skill"
            onConfirm={confirmRemoveSkill}
            onClose={() => setSkillToRemove(null)}
          />
        </div>
      )}
    </WorkspaceShell>
  )
}
