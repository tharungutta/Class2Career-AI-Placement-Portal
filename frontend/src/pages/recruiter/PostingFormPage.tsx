import React, { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, ListOrdered } from 'lucide-react'
import { postingApi, recruiterApi, skillApi } from '@/api/endpoints'

const DEFAULT_ROUND_TEMPLATES = [
  'Resume & ATS Screening',
  'Online Coding / Aptitude Assessment',
  'Technical Interview 1',
  'System Design / Technical Round 2',
  'HR & Final Offer Discussion',
  'Director / Bar-Raiser Round',
  'Team Matching',
  'Offer Rollout',
]
import { ApiError } from '@/api/client'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBanner, LoadingState } from '@/components/ui/States'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { cn } from '@/lib/utils'
import type { PostingType, SkillDto } from '@/types/api'

export function PostingFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const postingId = Number(id)
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [postingType, setPostingType] = useState<PostingType>('INTERNSHIP')
  const [location, setLocation] = useState('')
  const [compensation, setCompensation] = useState('')
  const [description, setDescription] = useState('')
  const [minCgpa, setMinCgpa] = useState('')
  const [eligibleDepartmentsText, setEligibleDepartmentsText] = useState('')
  const [eligibleGraduationYear, setEligibleGraduationYear] = useState('')
  const [applicationDeadline, setApplicationDeadline] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])
  const [roundsCount, setRoundsCount] = useState(3)
  const [hiringRounds, setHiringRounds] = useState<string[]>([
    'Resume Screening',
    'Technical Interview',
    'HR & Final Offer',
  ])
  const [publishImmediately, setPublishImmediately] = useState(true)
  const [catalog, setCatalog] = useState<SkillDto[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const skills = await skillApi.list()
      setCatalog(skills)
      if (isEdit && Number.isFinite(postingId)) {
        const detail = await postingApi.detail(postingId)
        setTitle(detail.title)
        setPostingType(detail.postingType)
        setLocation(detail.location)
        setCompensation(detail.compensation || '')
        setDescription(detail.description)
        setMinCgpa(detail.minCgpa !== null ? String(detail.minCgpa) : '')
        setEligibleDepartmentsText(detail.eligibleDepartments.join(', '))
        setEligibleGraduationYear(
          detail.eligibleGraduationYear !== null ? String(detail.eligibleGraduationYear) : ''
        )
        setApplicationDeadline(detail.applicationDeadline ?? '')
        setSelectedSkillIds(detail.requiredSkills.map((s) => s.id))
        if (detail.hiringRounds && detail.hiringRounds.length > 0) {
          setRoundsCount(detail.hiringRounds.length)
          setHiringRounds(detail.hiringRounds)
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load form data')
    } finally {
      setLoading(false)
    }
  }, [isEdit, postingId])

  useEffect(() => {
    load()
  }, [load])

  const handleRoundsCountChange = (count: number) => {
    const safe = Math.max(1, Math.min(8, count))
    setRoundsCount(safe)
    setHiringRounds((prev) =>
      Array.from({ length: safe }, (_, idx) => prev[idx] || DEFAULT_ROUND_TEMPLATES[idx] || `Round ${idx + 1}`)
    )
  }

  const toggleSkill = (skillId: number) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((item) => item !== skillId) : [...prev, skillId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const departments = eligibleDepartmentsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      title,
      postingType,
      location,
      compensation: compensation.trim() || null,
      description,
      minCgpa: minCgpa.trim() ? Number(minCgpa) : null,
      eligibleDepartments: departments,
      eligibleGraduationYear: eligibleGraduationYear.trim()
        ? Number(eligibleGraduationYear)
        : null,
      applicationDeadline: applicationDeadline.trim() || null,
      requiredSkillIds: selectedSkillIds,
      hiringRounds: hiringRounds.map((r, i) => r.trim() || `Round ${i + 1}`),
      publishImmediately,
    }

    try {
      if (isEdit) {
        await recruiterApi.updatePosting(postingId, payload)
      } else {
        await recruiterApi.createPosting(payload)
      }
      navigate('/recruiter/postings')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save posting')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell
      title={isEdit ? 'Edit posting' : 'New job or internship posting'}
      subtitle="Define required catalog skills separately from optional academic eligibility rules."
      actions={
        <Link
          to="/recruiter/postings"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-surface-card px-3 text-sm font-medium text-navy hover:bg-surface-muted"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back to postings
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading skill catalog" />
      ) : (
        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
          {error && <ErrorBanner message={error} />}

          <SpotlightCard className="p-6 space-y-4">
            <h2 className="text-base font-medium text-navy">Role details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="post-title" className="block text-sm font-medium text-navy">
                  Role title
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Java Developer Internship"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="post-type" className="block text-sm font-medium text-navy">
                  Opportunity type
                </label>
                <select
                  id="post-type"
                  value={postingType}
                  onChange={(e) => setPostingType(e.target.value as PostingType)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                >
                  <option value="INTERNSHIP">Internship</option>
                  <option value="JOB">Full-time job</option>
                </select>
              </div>

              <div>
                <label htmlFor="post-location" className="block text-sm font-medium text-navy">
                  Location
                </label>
                <input
                  id="post-location"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Bengaluru (Hybrid)"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="post-comp" className="block text-sm font-medium text-navy">
                  Stipend or CTC (optional)
                </label>
                <input
                  id="post-comp"
                  type="text"
                  value={compensation}
                  onChange={(e) => setCompensation(e.target.value)}
                  placeholder="40,000 / month"
                  className="focus-ring mt-1.5 h-10 w-full rounded-2xl border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="post-deadline" className="block text-sm font-medium text-navy">
                  Application deadline (drives AI roadmap sprint vs mastery)
                </label>
                <input
                  id="post-deadline"
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-2xl border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="post-desc" className="block text-sm font-medium text-navy">
                  Description &amp; responsibilities
                </label>
                <textarea
                  id="post-desc"
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="focus-ring mt-1.5 w-full rounded-lg border hairline bg-surface-canvas p-3 text-sm text-navy"
                />
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-medium text-navy">Required skills</h2>
                <p className="mt-1 text-xs text-navy-secondary">
                  Used by the skill-gap engine to compute student match scores and missing-skill roadmaps.
                </p>
              </div>
              <span className="font-mono text-xs text-teal tabular-nums">
                {selectedSkillIds.length} selected
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {catalog.map((skill) => {
                const active = selectedSkillIds.includes(skill.id)
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill.id)}
                    aria-pressed={active}
                    className={cn(
                      'focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                      active
                        ? 'border-teal bg-teal-soft text-teal'
                        : 'hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted hover:text-navy'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                    {skill.name}
                  </button>
                )
              })}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ListOrdered className="h-4 w-4 text-teal" strokeWidth={1.7} />
                  <h2 className="text-base font-medium text-navy">
                    Hiring process &amp; interview rounds
                  </h2>
                </div>
                <p className="mt-1 text-xs text-navy-secondary">
                  Choose how many selection rounds this role has and name each stage — students see these exact steps live on their Application Status tracker.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="rounds-count" className="text-xs font-medium text-navy">
                  Number of rounds
                </label>
                <select
                  id="rounds-count"
                  value={roundsCount}
                  onChange={(e) => handleRoundsCountChange(Number(e.target.value))}
                  className="focus-ring h-9 rounded-xl border hairline bg-surface-canvas px-3 text-xs font-semibold text-navy tabular-nums"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Round' : 'Rounds'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {hiringRounds.map((roundName, idx) => (
                <div key={idx}>
                  <label htmlFor={`round-name-${idx}`} className="block text-xs font-medium text-navy">
                    Round {idx + 1} name
                  </label>
                  <input
                    id={`round-name-${idx}`}
                    type="text"
                    required
                    maxLength={80}
                    value={roundName}
                    onChange={(e) => {
                      const val = e.target.value
                      setHiringRounds((prev) => prev.map((r, rIdx) => (rIdx === idx ? val : r)))
                    }}
                    placeholder={DEFAULT_ROUND_TEMPLATES[idx] || `Round ${idx + 1}`}
                    className="focus-ring mt-1 h-9 w-full rounded-xl border hairline bg-surface-canvas px-3 text-xs text-navy"
                  />
                </div>
              ))}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6 space-y-4">
            <div>
              <h2 className="text-base font-medium text-navy">
                Optional academic eligibility criteria
              </h2>
              <p className="mt-1 text-xs text-navy-secondary">
                Evaluated independently from technical skill match. Leave blank if open to all students.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="post-cgpa" className="block text-sm font-medium text-navy">
                  Minimum CGPA
                </label>
                <input
                  id="post-cgpa"
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={minCgpa}
                  onChange={(e) => setMinCgpa(e.target.value)}
                  placeholder="7.50"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="post-year" className="block text-sm font-medium text-navy">
                  Graduation year
                </label>
                <input
                  id="post-year"
                  type="number"
                  min={2020}
                  max={2035}
                  value={eligibleGraduationYear}
                  onChange={(e) => setEligibleGraduationYear(e.target.value)}
                  placeholder="2026"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="post-depts" className="block text-sm font-medium text-navy">
                  Eligible departments
                </label>
                <input
                  id="post-depts"
                  type="text"
                  value={eligibleDepartmentsText}
                  onChange={(e) => setEligibleDepartmentsText(e.target.value)}
                  placeholder="Computer Science, Information Technology"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>
            </div>
          </SpotlightCard>

          {!isEdit && (
            <label className="flex items-center gap-2.5 text-sm text-navy">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="h-4 w-4 rounded border-navy/30 text-teal focus:ring-teal"
              />
              Publish immediately so students can view skill match and apply
            </label>
          )}

          <div className="flex justify-end gap-3">
            <Link
              to="/recruiter/postings"
              className="focus-ring inline-flex h-10 items-center rounded-lg border hairline bg-surface-card px-4 text-sm font-medium text-navy hover:bg-surface-muted"
            >
              Cancel
            </Link>
            <ShimmerButton type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create posting'}
            </ShimmerButton>
          </div>
        </form>
      )}
    </AppShell>
  )
}
