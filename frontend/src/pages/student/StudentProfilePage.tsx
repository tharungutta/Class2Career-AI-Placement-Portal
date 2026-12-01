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
import { AppShell } from '@/components/layout/AppShell'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { InViewFade } from '@/components/ui/InViewFade'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SkillQuizModal } from '@/components/ui/SkillQuizModal'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn, formatDateTime, isMobileQuizBlocked } from '@/lib/utils'
import type { SkillAttemptHistoryGroupDto, SkillDto, StudentProfileDto } from '@/types/api'

export function StudentProfilePage() {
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
              updated.atsEligibleToApply ? 'Apply unlocked!' : 'needs > 80% to apply'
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
      setSuccess(`Passed 20-MCQ proctored test (>=75%)! "${unlockedName}" is now verified on your profile.`)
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
      setSuccess('Profile and skills saved. Opportunity match scores have been recalculated.')
      setSavedFeedback(true)
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current)
      }
      savedTimerRef.current = window.setTimeout(() => {
        setSavedFeedback(false)
      }, 3600)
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
    <AppShell
      title="Profile & skills"
      subtitle="Upload your photo and resume, update academic details, and select verified catalog skills."
    >
      {loading || !profile ? (
        <LoadingState label="Loading profile and skill catalog" />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={load} />}
          {success && <SuccessBanner message={success} />}

          <InViewFade>
            <SpotlightCard className="relative p-6">
              <BorderBeam duration={10} />
              <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
                <div className="flex flex-wrap items-center gap-5 lg:col-span-6">
                  <ProfileAvatar
                    name={profile.fullName}
                    hasPhoto={profile.hasPhoto}
                    photoUrl={profile.photoUrl}
                    size="xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-saffron-deep">Student profile photo</p>
                    <h2 className="mt-0.5 truncate text-lg font-medium text-navy">
                      {profile.fullName}
                    </h2>
                    <p className="text-xs text-navy-secondary">
                      PNG, JPG, or WEBP up to 2 MB. Displayed in your profile and dashboard.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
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
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-4 text-xs font-medium text-teal transition-colors hover:bg-teal hover:text-white disabled:opacity-50"
                      >
                        <Camera className="h-3.5 w-3.5" strokeWidth={1.6} />
                        {uploadingPhoto
                          ? 'Uploading...'
                          : profile.hasPhoto
                          ? 'Change photo'
                          : 'Add photo'}
                      </button>
                      {profile.hasPhoto && (
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={handleDeletePhoto}
                          className="focus-ring inline-flex h-9 items-center gap-1 rounded-full border hairline bg-surface-canvas px-3.5 text-xs font-medium text-navy-secondary hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border hairline bg-surface-canvas/85 p-5 lg:col-span-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-saffron-border bg-saffron-soft text-saffron-deep">
                        <FileText className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-navy">Resume / CV &amp; ATS Readiness</p>
                          {profile.hasResume && profile.atsScore !== null && (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                                profile.atsEligibleToApply
                                  ? 'border-teal-border bg-teal-soft text-teal'
                                  : 'border-saffron-border bg-saffron-soft text-saffron-deep'
                              )}
                            >
                              {profile.atsEligibleToApply ? (
                                <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                              ) : (
                                <Lock className="h-3 w-3" strokeWidth={1.75} />
                              )}
                              ATS {Number(profile.atsScore).toFixed(1)}%
                            </span>
                          )}
                        </div>
                        {profile.hasResume && profile.resumeFilename ? (
                          <div className="mt-0.5 space-y-0.5">
                            <p className="text-xs font-medium text-teal">{profile.resumeFilename}</p>
                            <p className="font-mono text-[11px] text-navy-muted tabular-nums">
                              Uploaded {formatDateTime(profile.resumeUpdatedAt)} · Score above 80% unlocks apply
                            </p>
                          </div>
                        ) : (
                          <p className="mt-0.5 text-xs text-navy-secondary">
                            Attach a PDF, DOC, or DOCX resume (max 5 MB) and score &gt; 80% in ATS Checker to apply.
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

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingResume}
                      onClick={() => resumeInputRef.current?.click()}
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full bg-navy px-4 text-xs font-medium text-white transition-colors hover:bg-navy/90 disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                      {uploadingResume
                        ? 'Uploading...'
                        : profile.hasResume
                        ? 'Replace resume'
                        : 'Add resume'}
                    </button>

                    <Link
                      to="/student/ats-checker"
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-4 text-xs font-medium text-saffron-deep transition-colors hover:bg-saffron/20"
                    >
                      <FileSearch className="h-3.5 w-3.5" strokeWidth={1.6} />
                      ATS Checker
                    </Link>

                    {profile.hasResume && profile.resumeUrl && (
                      <>
                        <a
                          href={profile.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border hairline bg-surface-card px-3.5 text-xs font-medium text-teal hover:bg-teal-soft/50"
                        >
                          View resume
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </a>
                        <button
                          type="button"
                          disabled={uploadingResume}
                          onClick={handleDeleteResume}
                          className="focus-ring inline-flex h-9 items-center gap-1 rounded-full border hairline bg-surface-card px-3.5 text-xs font-medium text-navy-secondary hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </InViewFade>

          <form onSubmit={handleSubmit} className="space-y-6">
            <InViewFade delay={0.05}>
              <SpotlightCard className="p-6">
                <h2 className="text-base font-medium text-navy">Academic details</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-name" className="block text-sm font-medium text-navy">
                      Full name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="focus-ring mt-1.5 h-10 w-full rounded-2xl border hairline bg-surface-canvas px-3.5 text-sm text-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="prof-dept" className="block text-sm font-medium text-navy">
                      Department
                    </label>
                    <input
                      id="prof-dept"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Computer Science"
                      className="focus-ring mt-1.5 h-10 w-full rounded-2xl border hairline bg-surface-canvas px-3.5 text-sm text-navy"
                    />
                  </div>

                  <div>
                    <label htmlFor="prof-year" className="block text-sm font-medium text-navy">
                      Graduation year
                    </label>
                    <input
                      id="prof-year"
                      type="number"
                      min={2020}
                      max={2035}
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      className="focus-ring mt-1.5 h-10 w-full rounded-2xl border hairline bg-surface-canvas px-3.5 text-sm text-navy tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="prof-cgpa" className="block text-sm font-medium text-navy">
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
                      className="focus-ring mt-1.5 h-10 w-full rounded-2xl border hairline bg-surface-canvas px-3.5 text-sm text-navy tabular-nums"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="prof-bio" className="block text-sm font-medium text-navy">
                      Summary / coursework focus
                    </label>
                    <textarea
                      id="prof-bio"
                      rows={3}
                      maxLength={1000}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="focus-ring mt-1.5 w-full rounded-2xl border hairline bg-surface-canvas p-3.5 text-sm text-navy"
                    />
                  </div>
                </div>
              </SpotlightCard>
            </InViewFade>

            <InViewFade delay={0.1}>
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-medium text-navy">
                      Skill catalog (20-MCQ proctored verified)
                    </h2>
                    <p className="mt-1 text-xs text-navy-secondary">
                      Click any unverified skill to launch a fullscreen camera-monitored 20-question exam (score &ge; 75% / 15 of 20 to verify).
                    </p>
                  </div>
                  <span className="rounded-full border border-saffron-border bg-saffron-soft px-3 py-1 font-mono text-xs font-medium text-saffron-deep tabular-nums">
                    {selectedSkillIds.length} verified
                  </span>
                </div>

                {mobileQuizBlocked && (
                  <div
                    role="status"
                    className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 text-amber-950"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                      <Laptop className="h-4.5 w-4.5" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-950">
                        Laptop required for Skill Catalog MCQ tests
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
                        20-MCQ proctored skill tests are blocked on mobile screens. Open Class to Career on a laptop or desktop browser to launch and verify new skills.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-5 space-y-5">
                  {Object.entries(groupedSkills).map(([category, list]) => (
                    <div key={category}>
                      <h3 className="text-xs font-medium text-navy-muted">{category}</h3>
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
                                'focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
                                active
                                  ? 'border-teal bg-teal-soft text-teal shadow-sm'
                                  : blockedUnverified
                                  ? 'cursor-not-allowed border-amber-200 bg-amber-50/50 text-navy-muted opacity-75'
                                  : 'hairline bg-surface-canvas text-navy-secondary hover:border-saffron/50 hover:bg-surface-muted hover:text-navy'
                              )}
                            >
                              {active ? (
                                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                              ) : blockedUnverified ? (
                                <Laptop className="h-3.5 w-3.5 text-amber-700" strokeWidth={1.75} />
                              ) : (
                                <Sparkles className="h-3 w-3 text-saffron-deep" strokeWidth={1.75} />
                              )}
                              {skill.name}
                              {!active && (
                                <span
                                  className={cn(
                                    'ml-0.5 rounded-full px-2 py-0.5 font-mono text-[10px]',
                                    blockedUnverified
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-surface-muted text-navy-muted'
                                  )}
                                >
                                  {blockedUnverified ? 'Laptop req.' : '20 MCQ'}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </InViewFade>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <AnimatePresence>
                {savedFeedback && (
                  <motion.div
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0, scale: 0.92, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className="inline-flex items-center gap-2.5 rounded-full border border-teal-border bg-teal-soft px-4 py-2 text-xs font-medium text-teal shadow-sm"
                  >
                    <motion.span
                      initial={{ scale: 0, rotate: -45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 18, delay: 0.05 }}
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-teal text-white"
                    >
                      <Check className="h-3 w-3" strokeWidth={2.6} />
                    </motion.span>
                    <span>Saved successfully · Match scores refreshed</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <ShimmerButton
                type="submit"
                disabled={saving}
                className={cn(
                  'transition-all duration-300',
                  savedFeedback && '!bg-teal ring-2 ring-teal/25'
                )}
              >
                {saving ? (
                  'Saving...'
                ) : savedFeedback ? (
                  <motion.span
                    key="saved"
                    initial={{ scale: 0.88, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 20 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2.2} />
                    Saved successfully
                  </motion.span>
                ) : (
                  'Save academic details'
                )}
              </ShimmerButton>
            </div>
          </form>

          {skillHistory.length > 0 && (
            <InViewFade delay={0.12}>
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-teal" strokeWidth={1.7} />
                    <h2 className="text-base font-medium text-navy">
                      Skill test cooldown &amp; breakdown history
                    </h2>
                  </div>
                  <span className="text-xs text-navy-muted">
                    Missed concepts link directly to curated V2 study guides before non-repeating retakes
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  {skillHistory.map((group) => {
                    const catalogSkill = catalog.find((c) => c.id === group.skillId)
                    return (
                      <div
                        key={group.skillId}
                        className="rounded-2xl border hairline bg-surface-canvas p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-navy">{group.skillName}</h3>
                              <span className="rounded-full border hairline bg-surface-card px-2 py-0.5 text-[11px] text-navy-muted">
                                {group.category}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                                  group.verified
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-amber-200 bg-amber-50 text-amber-800'
                                )}
                              >
                                {group.verified ? 'Verified' : 'Retake required (<75%)'}
                              </span>
                              {group.cooldownSecondsRemaining > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-saffron-border bg-saffron-soft px-2.5 py-0.5 font-mono text-[11px] font-medium text-saffron-deep tabular-nums">
                                  <Clock className="h-3 w-3" strokeWidth={1.7} />
                                  Cooldown: {group.cooldownSecondsRemaining}s
                                </span>
                              )}
                            </div>
                            <p className="mt-1 font-mono text-xs text-navy-secondary tabular-nums">
                              Best score: {group.bestScore}/{group.attempts[0]?.totalQuestions ?? 20} ({group.bestPercentage}%) · {group.attempts.length} attempt{group.attempts.length === 1 ? '' : 's'}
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
                              className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border border-saffron-border bg-saffron-soft px-3.5 text-xs font-medium text-saffron-deep hover:bg-saffron/20 disabled:cursor-not-allowed disabled:opacity-55"
                            >
                              {mobileQuizBlocked ? (
                                <Laptop className="h-3.5 w-3.5" strokeWidth={1.7} />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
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
                            <p className="text-[11px] font-medium text-navy-muted">
                              Concepts missed in latest attempt:
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {group.latestMissedTopics.map((topic) => (
                                <span
                                  key={topic}
                                  className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800"
                                >
                                  {topic}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {group.recommendedResources.length > 0 && (
                          <div className="mt-3">
                            <p className="text-[11px] font-medium text-navy-muted">
                              Guided V2 learning resources for {group.skillName}:
                            </p>
                            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                              {group.recommendedResources.map((res) => (
                                <a
                                  key={res.id}
                                  href={res.resourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="focus-ring flex items-center justify-between gap-2 rounded-xl border hairline bg-surface-card px-3 py-2 text-xs transition-colors hover:border-teal-border hover:bg-teal-soft/25"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-navy">{res.title}</p>
                                    <p className="truncate text-[11px] text-navy-muted">
                                      {res.provider} · {res.estimatedMinutes} min
                                    </p>
                                  </div>
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-teal" strokeWidth={1.6} />
                                </a>
                              ))}
                            </div>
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
                                    att.passed ? 'text-green-700' : 'text-saffron-deep'
                                  )}
                                >
                                  {att.score}/{att.totalQuestions} ({att.percentage}%)
                                </span>
                                <span className="text-navy-muted">
                                  {att.passed ? 'Passed' : 'Not passed'}
                                </span>
                                {att.missedTopics.length > 0 && (
                                  <span className="text-[11px] text-navy-secondary">
                                    · Missed: {att.missedTopics.slice(0, 3).join(', ')}
                                    {att.missedTopics.length > 3 ? ` +${att.missedTopics.length - 3}` : ''}
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-[11px] text-navy-muted tabular-nums">
                                {formatDateTime(att.attemptedAt)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </SpotlightCard>
            </InViewFade>
          )}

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
    </AppShell>
  )
}
