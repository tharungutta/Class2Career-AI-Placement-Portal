import React, { useCallback, useEffect, useState } from 'react'
import { CalendarDays, MapPin, Trash2 } from 'lucide-react'
import { recruiterApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { formatDateTime } from '@/lib/utils'
import type { PlacementDriveDto, PostingSummaryDto } from '@/types/api'

export function RecruiterDrivesPage() {
  const [drives, setDrives] = useState<PlacementDriveDto[]>([])
  const [postings, setPostings] = useState<PostingSummaryDto[]>([])
  const [postingId, setPostingId] = useState('')
  const [title, setTitle] = useState('')
  const [driveDateLocal, setDriveDateLocal] = useState('')
  const [locationOrMode, setLocationOrMode] = useState('')
  const [instructions, setInstructions] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PlacementDriveDto | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [d, p] = await Promise.all([
        recruiterApi.listDrives(),
        recruiterApi.listPostings(),
      ])
      setDrives(d)
      const published = p.filter((item) => item.status === 'PUBLISHED')
      setPostings(published)
      if (published.length > 0 && !postingId) {
        setPostingId(String(published[0].id))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load placement drives')
    } finally {
      setLoading(false)
    }
  }, [postingId])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!postingId || !driveDateLocal) return
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      const created = await recruiterApi.createDrive({
        postingId: Number(postingId),
        title,
        driveDate: new Date(driveDateLocal).toISOString(),
        locationOrMode,
        instructions: instructions.trim() || null,
      })
      setDrives((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.driveDate).getTime() - new Date(b.driveDate).getTime()
        )
      )
      setTitle('')
      setDriveDateLocal('')
      setLocationOrMode('')
      setInstructions('')
      setMessage(`Scheduled drive "${created.title}".`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to schedule placement drive')
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await recruiterApi.deleteDrive(deleteTarget.id)
      setDrives((prev) => prev.filter((d) => d.id !== deleteTarget.id))
      setMessage(`Removed "${deleteTarget.title}".`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete placement drive')
    }
  }

  return (
    <WorkspaceShell
      title="Drive calendar"
      subtitle="Schedule assessment or interview drives for your published postings."
    >
      {loading ? (
        <LoadingState label="Loading drive schedule" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form onSubmit={handleCreate} className="panel-surface space-y-4 rounded-xl p-6">
              <h2 className="text-base font-semibold text-ink">Schedule new drive</h2>
              {error && <ErrorBanner message={error} />}
              {message && <SuccessBanner message={message} />}

              <div>
                <label htmlFor="drv-posting" className="block text-sm font-medium text-ink">
                  Published posting
                </label>
                <select
                  id="drv-posting"
                  required
                  value={postingId}
                  onChange={(e) => setPostingId(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                >
                  {postings.length === 0 ? (
                    <option value="">Publish a posting first</option>
                  ) : (
                    postings.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="drv-title" className="block text-sm font-medium text-ink">
                  Drive title
                </label>
                <input
                  id="drv-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Technical Coding Round & Interviews"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="drv-date" className="block text-sm font-medium text-ink">
                  Date &amp; time
                </label>
                <input
                  id="drv-date"
                  type="datetime-local"
                  required
                  value={driveDateLocal}
                  onChange={(e) => setDriveDateLocal(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="drv-mode" className="block text-sm font-medium text-ink">
                  Location or online link
                </label>
                <input
                  id="drv-mode"
                  type="text"
                  required
                  value={locationOrMode}
                  onChange={(e) => setLocationOrMode(e.target.value)}
                  placeholder="Placement Seminar Hall 2 / Zoom"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label htmlFor="drv-notes" className="block text-sm font-medium text-ink">
                  Candidate instructions
                </label>
                <textarea
                  id="drv-notes"
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="focus-ring mt-1.5 w-full rounded-lg border hairline bg-paper p-3 text-sm text-ink"
                />
              </div>

              <button
                type="submit"
                disabled={saving || postings.length === 0}
                className="focus-ring flex h-10 w-full items-center justify-center rounded-lg bg-cobalt px-4 text-sm font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
              >
                {saving ? 'Scheduling...' : 'Schedule placement drive'}
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {drives.length === 0 ? (
              <EmptyState
                title="No drives scheduled"
                description="Scheduled drives for your published postings appear here and on student calendars."
              />
            ) : (
              <div className="panel-surface divide-y hairline overflow-hidden rounded-xl">
                {drives.map((drive) => (
                  <article key={drive.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-ink">{drive.title}</h3>
                        <p className="mt-1 text-xs text-ink-secondary">{drive.postingTitle}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-cobalt-border bg-cobalt-soft px-2.5 py-1 font-mono text-xs font-medium text-cobalt tabular-nums">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatDateTime(drive.driveDate)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(drive)}
                          aria-label={`Remove ${drive.title}`}
                          className="focus-ring rounded-lg p-1.5 text-ink-muted hover:bg-signal-crimson-soft hover:text-signal-crimson"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                      <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                      {drive.locationOrMode}
                    </p>
                    {drive.instructions && (
                      <p className="mt-2 text-xs text-ink-secondary">{drive.instructions}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Cancel scheduled drive"
        description={
          deleteTarget ? `Remove "${deleteTarget.title}" from the placement calendar?` : ''
        }
        confirmLabel="Remove drive"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </WorkspaceShell>
  )
}
