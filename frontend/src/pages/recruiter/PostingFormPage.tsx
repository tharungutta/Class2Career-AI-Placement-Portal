import React, { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, ListOrdered } from 'lucide-react'
import { postingApi, recruiterApi, skillApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { ErrorBanner, LoadingState } from '@/components/ui/States'
import { cn } from '@/lib/utils'
import type { PostingType, SkillDto } from '@/types/api'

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
    <WorkspaceShell
      title={isEdit ? 'Edit posting' : 'New job or internship posting'}
      subtitle="Configure role scope, required verified skills, hiring rounds, and academic eligibility."
      actions={
        <Link
          to="/recruiter/postings"
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to postings
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading skill catalog" />
      ) : (
        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
          {error && <ErrorBanner message={error} />}

          <div className="panel-surface space-y-4 rounded-xl p-6">
            <h2 className="text-base font-semibold text-ink">Role details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="post-title" className="block text-sm font-medium text-ink">
                  Role title
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Java Developer Internship"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="post-type" className="block text-sm font-medium text-ink">
                  Opportunity type
                </label>
                <select
                  id="post-type"
                  value={postingType}
                  onChange={(e) => setPostingType(e.target.value as PostingType)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                >
                  <option value="INTERNSHIP">Internship</option>
                  <option value="JOB">Full-time job</option>
                </select>
              </div>

              <div>
                <label htmlFor="post-location" className="block text-sm font-medium text-ink">
                  Location
                </label>
                <input
                  id="post-location"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Bengaluru (Hybrid)"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="post-comp" className="block text-sm font-medium text-ink">
                  Stipend or CTC (optional)
                </label>
                <input
                  id="post-comp"
                  type="text"
                  value={compensation}
                  onChange={(e) => setCompensation(e.target.value)}
                  placeholder="40,000 / month"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="post-deadline" className="block text-sm font-medium text-ink">
                  Application deadline
                </label>
                <input
                  id="post-deadline"
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="post-desc" className="block text-sm font-medium text-ink">
                  Description &amp; responsibilities
                </label>
                <textarea
                  id="post-desc"
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="focus-ring mt-1.5 w-full rounded-lg border hairline bg-paper p-3 text-sm text-ink"
                />
              </div>
            </div>
          </div>

          <div className="panel-surface rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">Required skills</h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  Drives candidate match scores and missing-skill study roadmaps.
                </p>
              </div>
              <span className="font-mono text-xs font-medium text-cobalt tabular-nums">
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
                        ? 'border-cobalt-border bg-cobalt-soft text-cobalt'
                        : 'hairline bg-paper text-ink-secondary hover:bg-paper-muted hover:text-ink'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                    {skill.name}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="panel-surface space-y-4 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ListOrdered className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
                  <h2 className="text-base font-semibold text-ink">
                    Hiring process &amp; interview rounds
                  </h2>
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  Students track these exact stages live in their Job Tracker.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="rounds-count" className="text-xs font-medium text-ink">
                  Rounds
                </label>
                <select
                  id="rounds-count"
                  value={roundsCount}
                  onChange={(e) => handleRoundsCountChange(Number(e.target.value))}
                  className="focus-ring h-9 rounded-lg border hairline bg-paper px-3 text-xs font-semibold text-ink tabular-nums"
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
                  <label htmlFor={`round-name-${idx}`} className="block text-xs font-medium text-ink">
                    Round {idx + 1}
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
                    className="focus-ring mt-1 h-9 w-full rounded-lg border hairline bg-paper px-3 text-xs text-ink"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="panel-surface space-y-4 rounded-xl p-6">
            <div>
              <h2 className="text-base font-semibold text-ink">Optional academic eligibility criteria</h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Evaluated independently from skill matching. Leave blank if open to all students.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="post-cgpa" className="block text-sm font-medium text-ink">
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
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="post-year" className="block text-sm font-medium text-ink">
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
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="post-depts" className="block text-sm font-medium text-ink">
                  Eligible departments
                </label>
                <input
                  id="post-depts"
                  type="text"
                  value={eligibleDepartmentsText}
                  onChange={(e) => setEligibleDepartmentsText(e.target.value)}
                  placeholder="Computer Science, IT"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>
            </div>
          </div>

          {!isEdit && (
            <label className="flex items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="h-4 w-4 rounded border hairline accent-cobalt"
              />
              Publish immediately so eligible students can inspect skill match and apply
            </label>
          )}

          <div className="flex justify-end gap-3">
            <Link
              to="/recruiter/postings"
              className="focus-ring inline-flex h-10 items-center rounded-lg border hairline bg-paper-card px-4 text-sm font-medium text-ink hover:bg-paper-muted"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="focus-ring inline-flex h-10 items-center rounded-lg bg-cobalt px-5 text-sm font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create posting'}
            </button>
          </div>
        </form>
      )}
    </WorkspaceShell>
  )
}
