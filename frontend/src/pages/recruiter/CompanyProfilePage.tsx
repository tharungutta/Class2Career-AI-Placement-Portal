import React, { useCallback, useEffect, useState } from 'react'
import { recruiterApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'

export function CompanyProfilePage() {
  const [companyName, setCompanyName] = useState('')
  const [industry, setIndustry] = useState('')
  const [website, setWebsite] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await recruiterApi.getCompany()
      setCompanyName(data.companyName || '')
      setIndustry(data.industry || '')
      setWebsite(data.website || '')
      setLocation(data.location || '')
      setDescription(data.description || '')
      setContactEmail(data.contactEmail || '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load company profile')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      await recruiterApi.updateCompany({
        companyName,
        industry: industry.trim() || null,
        website: website.trim() || null,
        location: location.trim() || null,
        description: description.trim() || null,
        contactEmail: contactEmail.trim() || null,
      })
      setSuccess('Company profile saved and updated in the placement directory.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save company profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell
      title="Company profile"
      subtitle="Displayed on your postings and in the placement cell company directory."
    >
      {loading ? (
        <LoadingState label="Loading company profile" />
      ) : (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
          {error && <ErrorBanner message={error} onRetry={load} />}
          {success && <SuccessBanner message={success} />}

          <div className="rounded-2xl border hairline bg-surface-card p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="comp-name" className="block text-sm font-medium text-navy">
                  Company name
                </label>
                <input
                  id="comp-name"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="comp-industry" className="block text-sm font-medium text-navy">
                  Industry
                </label>
                <input
                  id="comp-industry"
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="Enterprise Cloud Software"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="comp-location" className="block text-sm font-medium text-navy">
                  Headquarters / hiring hub
                </label>
                <input
                  id="comp-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div>
                <label htmlFor="comp-email" className="block text-sm font-medium text-navy">
                  Campus recruiting email
                </label>
                <input
                  id="comp-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="comp-website" className="block text-sm font-medium text-navy">
                  Website URL
                </label>
                <input
                  id="comp-website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://company.example.com"
                  className="focus-ring mt-1.5 h-10 w-full rounded-lg border hairline bg-surface-canvas px-3 text-sm text-navy"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="comp-desc" className="block text-sm font-medium text-navy">
                  Company overview
                </label>
                <textarea
                  id="comp-desc"
                  rows={4}
                  maxLength={1500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="focus-ring mt-1.5 w-full rounded-lg border hairline bg-surface-canvas p-3 text-sm text-navy"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="focus-ring inline-flex h-10 items-center rounded-lg bg-teal px-5 text-sm font-medium text-white transition-colors hover:bg-teal-hover disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save company profile'}
              </button>
            </div>
          </div>
        </form>
      )}
    </AppShell>
  )
}
