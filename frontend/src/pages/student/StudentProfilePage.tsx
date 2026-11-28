import React, { useCallback, useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { skillApi, studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn } from '@/lib/utils'
import type { SkillDto } from '@/types/api'

export function StudentProfilePage() {
  const [fullName, setFullName] = useState('')
  const [department, setDepartment] = useState('')
  const [graduationYear, setGraduationYear] = useState('')
  const [cgpa, setCgpa] = useState('')
  const [bio, setBio] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])
  const [catalog, setCatalog] = useState<SkillDto[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [profile, skills] = await Promise.all([
        studentApi.getProfile(),
        skillApi.list(),
      ])
      setFullName(profile.fullName)
      setDepartment(profile.department ?? '')
      setGraduationYear(profile.graduationYear ? String(profile.graduationYear) : '')
      setCgpa(profile.cgpa !== null ? String(profile.cgpa) : '')
      setBio(profile.bio ?? '')
      setSelectedSkillIds(profile.skills.map((s) => s.id))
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
      setSelectedSkillIds(updated.skills.map((s) => s.id))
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
      subtitle="Update your academic details and verified skills from the shared catalog."
    >
      {loading ? (
        <LoadingState label="Loading profile and skill catalog" />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={load} />}
          {success && <SuccessBanner message={success} />}

          <section className="rounded-2xl border hairline bg-surface-card p-6">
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
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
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
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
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
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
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
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy tabular-nums"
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
                  className="focus-ring mt-1.5 w-full rounded-lg border hairline bg-surface-canvas p-3 text-sm text-navy"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border hairline bg-surface-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-medium text-navy">Skill catalog</h2>
                <p className="mt-1 text-xs text-navy-secondary">
                  Select skills you can demonstrate in technical interviews.
                </p>
              </div>
              <span className="font-mono text-xs font-medium text-teal tabular-nums">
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
                </div>
              ))}
            </div>
          </section>

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="focus-ring inline-flex h-10 items-center rounded-lg bg-teal px-5 text-sm font-medium text-white transition-colors hover:bg-teal-hover disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save profile & skills'}
            </button>
          </div>
        </form>
      )}
    </AppShell>
  )
}
