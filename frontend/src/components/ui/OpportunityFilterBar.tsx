import { Search, SlidersHorizontal, X } from 'lucide-react'
import type { PostingType, SkillDto } from '@/types/api'
import { cn } from '@/lib/utils'

/**
 * Adapted from 21st.dev faceted command/filter toolbar patterns (MIT License, https://21st.dev).
 * Connected directly to Opportunities filter state and /api/postings query parameters.
 */
interface OpportunityFilterBarProps {
  keyword: string
  onKeywordChange: (value: string) => void
  postingType: PostingType | ''
  onPostingTypeChange: (value: PostingType | '') => void
  location: string
  onLocationChange: (value: string) => void
  selectedSkillIds: number[]
  onToggleSkill: (skillId: number) => void
  skills: SkillDto[]
  onReset: () => void
  totalResults: number
}

export function OpportunityFilterBar({
  keyword,
  onKeywordChange,
  postingType,
  onPostingTypeChange,
  location,
  onLocationChange,
  selectedSkillIds,
  onToggleSkill,
  skills,
  onReset,
  totalResults,
}: OpportunityFilterBarProps) {
  const hasFilters =
    keyword.trim() !== '' ||
    postingType !== '' ||
    location.trim() !== '' ||
    selectedSkillIds.length > 0

  return (
    <section
      aria-label="Filter opportunities"
      className="rounded-2xl border hairline bg-surface-card p-5"
    >
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder="Search role or company"
            aria-label="Search opportunities by keyword"
            className="focus-ring h-10 w-full rounded-lg border hairline bg-surface-canvas pl-9 pr-3 text-sm text-navy placeholder:text-navy-muted"
          />
        </div>

        <div className="md:col-span-3">
          <input
            type="text"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="Location (e.g. Bengaluru, Remote)"
            aria-label="Filter by location"
            className="focus-ring h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy placeholder:text-navy-muted"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg border hairline bg-surface-canvas p-1 md:col-span-4">
          {(
            [
              { label: 'All', value: '' },
              { label: 'Jobs', value: 'JOB' },
              { label: 'Internships', value: 'INTERNSHIP' },
            ] as const
          ).map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => onPostingTypeChange(option.value)}
              className={cn(
                'focus-ring flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                postingType === option.value
                  ? 'bg-surface-card text-navy shadow-sm'
                  : 'text-navy-secondary hover:text-navy'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t hairline pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-navy-secondary">
            <SlidersHorizontal className="h-3.5 w-3.5 text-navy-muted" strokeWidth={1.5} />
            <span>Required skills</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-navy-muted tabular-nums">
              {totalResults} {totalResults === 1 ? 'opening' : 'openings'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={onReset}
                className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-teal hover:bg-teal-soft/60"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {skills.slice(0, 14).map((skill) => {
            const active = selectedSkillIds.includes(skill.id)
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => onToggleSkill(skill.id)}
                aria-pressed={active}
                className={cn(
                  'focus-ring rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'border-teal bg-teal-soft text-teal'
                    : 'hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted hover:text-navy'
                )}
              >
                {skill.name}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
