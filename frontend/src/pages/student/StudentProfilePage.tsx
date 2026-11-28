import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Check, ExternalLink, FileText, Trash2, Upload } from 'lucide-react'
import { skillApi, studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AppShell } from '@/components/layout/AppShell'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { InViewFade } from '@/components/ui/InViewFade'
import { ProfileAvatar } from '@/components/ui/ProfileAvatar'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn, formatDateTime } from '@/lib/utils'
import type { SkillDto, StudentProfileDto } from '@/types/api'

export function StudentProfilePage() {
  const [profile, setProfile] = useState<StudentProfileDto | null>(null)
  const [fullName, setFullName] = useState('')
  const [department, setDepartment] = useState('')
  const [graduationYear, setGraduationYear] = useState('')
  const [cgpa, setCgpa] = useState('')
  const [bio, setBio] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])
  const [catalog, setCatalog] = useState<SkillDto[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadingResume, setUploadingResume] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const resumeInputRef = useRef<HTMLInputElement | null>(null)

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
      const [prof, skills] = await Promise.all([studentApi.getProfile(), skillApi.list()])
      syncProfile(prof)
      setCatalog(skills)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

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
      setSuccess(`Resume "${updated.resumeFilename}" uploaded and linked to your profile.`)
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
      setSuccess('Resume removed from profile.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to remove resume')
    } finally {
      setUploadingResume(false)
    }
  }

  const toggleSkill = (skillId: number) => {
    setSuccess(null)
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    )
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
                        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-teal-border bg-teal-soft px-3.5 text-xs font-medium text-teal transition-colors hover:bg-teal hover:text-white disabled:opacity-50"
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
                          className="focus-ring inline-flex h-9 items-center gap-1 rounded-xl border hairline bg-surface-canvas px-3 text-xs font-medium text-navy-secondary hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border hairline bg-surface-canvas/85 p-4 lg:col-span-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-saffron-border bg-saffron-soft text-saffron-deep">
                        <FileText className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-navy">Resume / CV</p>
                        {profile.hasResume && profile.resumeFilename ? (
                          <div className="mt-0.5 space-y-0.5">
                            <p className="text-xs font-medium text-teal">{profile.resumeFilename}</p>
                            <p className="font-mono text-[11px] text-navy-muted tabular-nums">
                              Uploaded {formatDateTime(profile.resumeUpdatedAt)}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-0.5 text-xs text-navy-secondary">
                            Attach a PDF, DOC, or DOCX resume (max 5 MB) for recruiters reviewing your applications.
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

                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingResume}
                      onClick={() => resumeInputRef.current?.click()}
                      className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-xs font-medium text-white transition-colors hover:bg-navy/90 disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                      {uploadingResume
                        ? 'Uploading...'
                        : profile.hasResume
                        ? 'Replace resume'
                        : 'Add resume'}
                    </button>

                    {profile.hasResume && profile.resumeUrl && (
                      <>
                        <a
                          href={profile.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3 text-xs font-medium text-teal hover:bg-teal-soft/50"
                        >
                          View resume
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </a>
                        <button
                          type="button"
                          disabled={uploadingResume}
                          onClick={handleDeleteResume}
                          className="focus-ring inline-flex h-9 items-center gap-1 rounded-xl border hairline bg-surface-card px-3 text-xs font-medium text-navy-secondary hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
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
                      className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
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
                      className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy"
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
                      className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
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
                      className="focus-ring mt-1.5 h-10 w-full rounded-xl border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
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
                      className="focus-ring mt-1.5 w-full rounded-xl border hairline bg-surface-canvas p-3 text-sm text-navy"
                    />
                  </div>
                </div>
              </SpotlightCard>
            </InViewFade>

            <InViewFade delay={0.1}>
              <SpotlightCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-medium text-navy">Skill catalog</h2>
                    <p className="mt-1 text-xs text-navy-secondary">
                      Select skills you can demonstrate in technical interviews.
                    </p>
                  </div>
                  <span className="rounded-lg border border-saffron-border bg-saffron-soft px-2.5 py-1 font-mono text-xs font-medium text-saffron-deep tabular-nums">
                    {selectedSkillIds.length} selected
                  </span>
                </div>

                <div className="mt-5 space-y-5">
                  {Object.entries(groupedSkills).map(([category, list]) => (
                    <div key={category}>
                      <h3 className="text-xs font-medium text-navy-muted">{category}</h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {list.map((skill) => {
                          const active = selectedSkillIds.includes(skill.id)
                          return (
                            <button
                              key={skill.id}
                              type="button"
                              onClick={() => toggleSkill(skill.id)}
                              aria-pressed={active}
                              className={cn(
                                'focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors',
                                active
                                  ? 'border-teal bg-teal-soft text-teal shadow-sm'
                                  : 'hairline bg-surface-canvas text-navy-secondary hover:border-saffron/40 hover:bg-surface-muted hover:text-navy'
                              )}
                            >
                              {active && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                              {skill.name}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </InViewFade>

            <div className="flex items-center justify-end">
              <ShimmerButton type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save profile & skills'}
              </ShimmerButton>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  )
}
