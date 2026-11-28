import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSearch,
  FileText,
  Lightbulb,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { AppShell } from '@/components/layout/AppShell'
import { AtsScoreGauge } from '@/components/ui/AtsScoreGauge'
import { BlurText } from '@/components/ui/BlurText'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { InViewFade } from '@/components/ui/InViewFade'
import { NumberTicker } from '@/components/ui/NumberTicker'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { SubtleHeroGrid } from '@/components/ui/SubtleHeroGrid'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { cn, formatDateTime } from '@/lib/utils'
import type { AtsReportDto, StudentProfileDto } from '@/types/api'

export function AtsCheckerPage() {
  const [profile, setProfile] = useState<StudentProfileDto | null>(null)
  const [report, setReport] = useState<AtsReportDto | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const prof = await studentApi.getProfile()
      setProfile(prof)
      if (prof.hasResume) {
        const rep = await studentApi.getAtsReport()
        setReport(rep)
      } else {
        setReport(null)
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load ATS audit')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleUploadAndScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setScanning(true)
    setError(null)
    setSuccess(null)
    try {
      const rep = await studentApi.uploadAndCheckAts(file)
      setReport(rep)
      const prof = await studentApi.getProfile()
      setProfile(prof)
      setSelectedCategory('ALL')
      window.dispatchEvent(new Event('pp-profile-updated'))
      setSuccess(
        rep.eligibleToApply
          ? `Resume scanned (${rep.score}%). Company applications are now unlocked!`
          : `Resume scanned (${rep.score}%). Improve high-impact areas above 80% to unlock applications.`
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to analyze uploaded resume')
    } finally {
      setScanning(false)
    }
  }

  const handleRescanStored = async () => {
    setScanning(true)
    setError(null)
    setSuccess(null)
    try {
      const rep = await studentApi.runAtsCheck()
      setReport(rep)
      const prof = await studentApi.getProfile()
      setProfile(prof)
      window.dispatchEvent(new Event('pp-profile-updated'))
      setSuccess(`Re-evaluated ${rep.resumeFilename}: ATS Score ${rep.score}% (${rep.grade}).`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to re-scan resume')
    } finally {
      setScanning(false)
    }
  }

  const copyKeyword = (kw: string) => {
    navigator.clipboard?.writeText(kw).catch(() => {})
    setCopiedKeyword(kw)
    setTimeout(() => setCopiedKeyword(null), 1400)
  }

  const filteredDeficits =
    report?.deficits.filter(
      (d) => selectedCategory === 'ALL' || d.categoryKey === selectedCategory
    ) ?? []

  return (
    <AppShell
      title="ATS Audit Report"
      subtitle="Deep compatibility check for PDF and Word resumes — a score above 80% unlocks one-click company applications."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/student/dashboard"
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3 text-sm font-medium text-navy hover:bg-surface-muted"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            Dashboard
          </Link>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleUploadAndScan}
            className="sr-only"
            aria-label="Upload resume for ATS audit"
          />
          {report && (
            <button
              type="button"
              disabled={scanning}
              onClick={handleRescanStored}
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-3 text-sm font-medium text-navy hover:bg-surface-muted disabled:opacity-50"
            >
              <RefreshCw className={cn('h-3.5 w-3.5 text-teal', scanning && 'animate-spin')} />
              Re-scan
            </button>
          )}
          <ShimmerButton
            type="button"
            disabled={scanning}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-4 text-xs sm:text-sm"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.7} />
            {scanning ? 'Analyzing...' : report ? 'Upload revised resume' : 'Upload & scan resume'}
          </ShimmerButton>
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Running ATS compatibility parser and keyword audit" />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={loadAll} />}
          {success && <SuccessBanner message={success} />}

          {!report ? (
            <InViewFade>
              <SpotlightCard className="relative overflow-hidden p-0">
                <BorderBeam duration={10} />
                <SubtleHeroGrid>
                  <div className="mx-auto max-w-xl p-8 text-center sm:p-12">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-saffron-border bg-saffron-soft text-saffron-deep">
                    <FileSearch className="h-6 w-6" strokeWidth={1.6} />
                  </div>
                  <BlurText
                    as="h2"
                    text="Scan your resume before applying to companies"
                    className="mt-4 justify-center text-2xl font-medium text-navy"
                  />
                  <p className="mt-2.5 text-sm leading-relaxed text-navy-secondary">
                    PlacementPath parses your PDF or Word resume across 8 recruiter categories
                    (keywords, projects, experience, formatting, certifications, impact metrics) and
                    unlocks applications once your ATS compatibility exceeds{' '}
                    <span className="font-mono font-medium text-navy">80.0%</span>.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <ShimmerButton
                      type="button"
                      disabled={scanning}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" strokeWidth={1.7} />
                      {scanning ? 'Analyzing resume...' : 'Upload PDF / DOCX & run ATS check'}
                    </ShimmerButton>
                    <Link
                      to="/student/profile"
                      className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-xl border hairline bg-surface-card px-4 text-sm font-medium text-navy hover:bg-surface-muted"
                    >
                      Manage profile &amp; skills
                    </Link>
                  </div>
                  </div>
                </SubtleHeroGrid>
              </SpotlightCard>
            </InViewFade>
          ) : (
            <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
              {/* Left + Center Main Report (9 cols on xl) */}
              <div className="space-y-6 xl:col-span-9">
                {/* Resume Health Summary Card */}
                <InViewFade>
                  <SpotlightCard className="relative overflow-hidden p-0">
                    <BorderBeam duration={12} />
                    <SubtleHeroGrid>
                      <div className="space-y-5 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-medium text-navy">Resume Health Summary</h2>
                          <p className="text-xs text-navy-secondary">
                            Overall audit across ATS parsing, keyword coverage, and campus eligibility readiness
                          </p>
                        </div>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium',
                            report.eligibleToApply
                              ? 'border-teal-border bg-teal-soft text-teal'
                              : 'border-saffron-border bg-saffron-soft text-saffron-deep'
                          )}
                        >
                          {report.eligibleToApply ? (
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                          ) : (
                            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                          )}
                          {report.eligibleToApply
                            ? 'Apply gate unlocked (> 80%)'
                            : 'Score > 80% required to apply'}
                        </span>
                      </div>

                      {/* 4 aligned KPI Summary Tiles */}
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div
                          className={cn(
                            'rounded-2xl border p-4 text-white shadow-sm',
                            report.eligibleToApply
                              ? 'border-teal bg-gradient-to-br from-navy via-navy to-teal-hover'
                              : 'border-navy bg-gradient-to-br from-navy to-slate-800'
                          )}
                        >
                          <p className="text-xs font-medium text-white/80">ATS Score</p>
                          <div className="mt-1.5 flex items-baseline gap-1">
                            <NumberTicker
                              value={report.score}
                              decimals={1}
                              className="text-3xl font-semibold text-white"
                            />
                            <span className="font-mono text-xs text-white/75">/ 100</span>
                          </div>
                          <p className="mt-1 text-[11px] text-white/80">
                            {report.eligibleToApply
                              ? 'Passes > 80% requirement'
                              : `Needs ${(80.1 - report.score).toFixed(1)} more pts`}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-amber-200 bg-amber-50/75 p-4">
                          <p className="text-xs font-medium text-amber-900">Issues Found</p>
                          <div className="mt-1.5">
                            <NumberTicker
                              value={report.issuesFound}
                              className="text-3xl font-semibold text-amber-800"
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-amber-800/80">
                            Optimization items detected
                          </p>
                        </div>

                        <div className="rounded-2xl border border-saffron-border bg-saffron-soft/75 p-4">
                          <p className="text-xs font-medium text-saffron-deep">Points Deducted</p>
                          <div className="mt-1.5 flex items-baseline font-mono text-3xl font-semibold text-saffron-deep tabular-nums">
                            -{report.pointsDeducted.toFixed(1)}
                          </div>
                          <p className="mt-1 text-[11px] text-saffron-deep/85">
                            Recoverable with targeted edits
                          </p>
                        </div>

                        <div className="rounded-2xl border border-teal-border bg-teal-soft/75 p-4">
                          <p className="text-xs font-medium text-teal">Current Grade</p>
                          <p className="mt-1.5 font-mono text-3xl font-semibold text-teal tabular-nums">
                            {report.grade}
                          </p>
                          <p className="mt-1 text-[11px] text-teal/85">
                            {report.eligibleToApply ? 'Recruiter ready' : 'Needs refinement'}
                          </p>
                        </div>
                      </div>

                      {/* AI Verdict Callout */}
                      <div
                        className={cn(
                          'flex items-start gap-3 rounded-2xl border p-4',
                          report.eligibleToApply
                            ? 'border-teal-border bg-teal-soft/50 text-navy'
                            : 'border-saffron-border bg-saffron-soft/60 text-navy'
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white',
                            report.eligibleToApply ? 'bg-teal' : 'bg-saffron'
                          )}
                        >
                          <Sparkles className="h-4 w-4" strokeWidth={1.7} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold uppercase tracking-wide text-navy-muted">
                            ATS Assessment Verdict
                          </p>
                          <p className="mt-0.5 text-sm font-medium text-navy">{report.verdict}</p>
                        </div>
                        {report.eligibleToApply && (
                          <Link
                            to="/opportunities"
                            className="focus-ring hidden shrink-0 items-center gap-1 rounded-xl bg-teal px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-hover sm:inline-flex"
                          >
                            Apply now
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                      </div>
                    </SubtleHeroGrid>
                  </SpotlightCard>
                </InViewFade>

                {/* High-Impact Action Items */}
                {report.topFixes.length > 0 && (
                  <InViewFade delay={0.05}>
                    <SpotlightCard className="border-saffron-border/70 p-6">
                      <div className="flex items-center gap-2 border-b hairline pb-3">
                        <Lightbulb className="h-4 w-4 text-saffron-deep" strokeWidth={1.75} />
                        <h3 className="text-sm font-semibold text-navy">
                          High-Impact Action Items (Top Fixes)
                        </h3>
                      </div>
                      <ol className="mt-4 space-y-2.5">
                        {report.topFixes.map((fix, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 rounded-xl border hairline bg-surface-canvas px-3.5 py-2.5 text-sm text-navy-secondary"
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-saffron-soft font-mono text-xs font-semibold text-saffron-deep">
                              {idx + 1}
                            </span>
                            <span>{fix}</span>
                          </li>
                        ))}
                      </ol>
                    </SpotlightCard>
                  </InViewFade>
                )}

                {/* Category Filter Rail + Detailed Deficit & Keyword Studio */}
                <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                  {/* Left Category Sidebar (4 cols) */}
                  <div className="space-y-2 lg:col-span-4">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('ALL')}
                      className={cn(
                        'focus-ring flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all',
                        selectedCategory === 'ALL'
                          ? 'border-navy bg-navy text-white shadow-sm'
                          : 'hairline bg-surface-card text-navy hover:bg-surface-muted'
                      )}
                    >
                      <span>All categories</span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 font-mono text-xs tabular-nums',
                          selectedCategory === 'ALL'
                            ? 'bg-white/20 text-white'
                            : 'bg-saffron-soft text-saffron-deep'
                        )}
                      >
                        {report.issuesFound} issues
                      </span>
                    </button>

                    {report.categories.map((cat) => {
                      const pct = Math.max(0, Math.min(100, (cat.score / cat.maxScore) * 100))
                      const active = selectedCategory === cat.key
                      const barColor =
                        cat.status === 'GOOD'
                          ? 'bg-teal'
                          : cat.status === 'WARN'
                          ? 'bg-saffron'
                          : 'bg-amber-700'
                      return (
                        <button
                          key={cat.key}
                          type="button"
                          onClick={() => setSelectedCategory(cat.key)}
                          className={cn(
                            'focus-ring w-full rounded-2xl border p-3.5 text-left transition-all',
                            active
                              ? 'border-teal bg-teal-soft/50 shadow-sm'
                              : 'hairline bg-surface-card hover:border-saffron/40 hover:bg-surface-muted/60'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-navy">{cat.label}</span>
                            <span className="rounded-full border hairline bg-surface-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-navy tabular-nums">
                              {cat.score}/{cat.maxScore}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                            <div
                              className={cn('h-full rounded-full transition-all duration-500', barColor)}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {/* Detailed Deficit Report + Keyword Studio (8 cols) */}
                  <div className="space-y-6 lg:col-span-8">
                    <SpotlightCard className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                        <div>
                          <h3 className="text-base font-medium text-navy">
                            Detailed Deficit Report
                          </h3>
                          <p className="text-xs text-navy-secondary">
                            {selectedCategory === 'ALL'
                              ? `Showing all ${filteredDeficits.length} actionable suggestions across categories.`
                              : `Filtered to ${report.categories.find((c) => c.key === selectedCategory)?.label ?? selectedCategory}.`}
                          </p>
                        </div>
                        {selectedCategory !== 'ALL' && (
                          <button
                            type="button"
                            onClick={() => setSelectedCategory('ALL')}
                            className="focus-ring text-xs font-medium text-teal hover:underline"
                          >
                            Show all categories
                          </button>
                        )}
                      </div>

                      {filteredDeficits.length === 0 ? (
                        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-teal-border bg-teal-soft/40 p-4 text-sm text-teal">
                          <CheckCircle2 className="h-5 w-5 shrink-0" strokeWidth={1.8} />
                          <span>
                            No deductions found in this category — strong ATS formatting and keywords!
                          </span>
                        </div>
                      ) : (
                        <div className="mt-4 space-y-3.5">
                          {filteredDeficits.map((def, idx) => (
                            <div
                              key={`${def.categoryKey}-${idx}`}
                              className="rounded-2xl border border-amber-200/80 bg-surface-canvas p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5">
                                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-saffron-border bg-saffron-soft font-mono text-[11px] font-semibold text-saffron-deep">
                                    {idx + 1}
                                  </span>
                                  <div>
                                    <span className="text-[11px] font-medium uppercase tracking-wide text-navy-muted">
                                      {def.categoryLabel}
                                    </span>
                                    <p className="text-sm font-medium text-navy">{def.title}</p>
                                  </div>
                                </div>
                                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-800 tabular-nums">
                                  -{def.pointsDeducted} pts
                                </span>
                              </div>

                              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-teal-border/70 bg-teal-soft/50 px-3 py-2 text-xs text-teal">
                                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                                <span>{def.suggestion}</span>
                              </div>

                              <div className="mt-2.5 flex items-center justify-between">
                                <span className="rounded-full border border-saffron-border bg-saffron-soft px-2.5 py-0.5 text-[11px] font-medium text-saffron-deep">
                                  {def.impact}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </SpotlightCard>

                    {/* Recommended Keywords Card */}
                    <SpotlightCard className="p-6">
                      <h3 className="text-base font-medium text-navy">
                        Keywords &amp; ATS Optimization Tags
                      </h3>
                      <p className="mt-1 text-xs text-navy-secondary">
                        Detected technical terms from your resume vs missing high-signal keywords requested by campus recruiters.
                      </p>

                      <div className="mt-5 space-y-4">
                        <div>
                          <p className="text-xs font-medium text-teal">
                            Detected in your resume ({report.matchedKeywords.length})
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {report.matchedKeywords.length === 0 ? (
                              <span className="text-xs text-navy-muted">
                                No technical catalog keywords parsed yet.
                              </span>
                            ) : (
                              report.matchedKeywords.map((kw) => (
                                <span
                                  key={kw}
                                  className="inline-flex items-center gap-1 rounded-lg border border-teal-border bg-teal-soft px-2.5 py-1 text-xs font-medium text-teal"
                                >
                                  <Check className="h-3 w-3" strokeWidth={2} />
                                  {kw}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-saffron-deep">
                            Recommended keywords to add ({report.recommendedKeywords.length}) — click to copy
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {report.recommendedKeywords.map((kw) => (
                              <button
                                key={kw}
                                type="button"
                                onClick={() => copyKeyword(kw)}
                                className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-dashed border-saffron-border bg-saffron-soft/70 px-2.5 py-1 text-xs font-medium text-saffron-deep transition-colors hover:bg-saffron-soft"
                              >
                                {copiedKeyword === kw ? (
                                  <Check className="h-3 w-3 text-teal" strokeWidth={2} />
                                ) : (
                                  <Copy className="h-3 w-3" strokeWidth={1.6} />
                                )}
                                {copiedKeyword === kw ? `Copied "${kw}"` : kw}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </SpotlightCard>
                  </div>
                </div>
              </div>

              {/* Right Sticky Panel (3 cols on xl) */}
              <div className="space-y-6 xl:sticky xl:top-6 xl:col-span-3">
                <InViewFade delay={0.08}>
                  <SpotlightCard className="relative p-5">
                    <BorderBeam duration={14} />
                    <h3 className="text-center text-sm font-semibold text-navy">Your ATS Score</h3>
                    <div className="mt-4 flex justify-center">
                      <AtsScoreGauge score={report.score} grade={report.grade} />
                    </div>

                    <div className="mt-5 space-y-2.5 border-t hairline pt-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-navy-secondary">Resume file</span>
                        <span className="max-w-[140px] truncate font-medium text-navy">
                          {report.resumeFilename}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-navy-secondary">Words parsed</span>
                        <span className="font-mono font-medium text-navy tabular-nums">
                          {report.wordCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-navy-secondary">Sections found</span>
                        <span className="font-mono font-medium text-navy tabular-nums">
                          {report.detectedSections.length}/6
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-navy-secondary">Last audited</span>
                        <span className="font-mono text-[11px] text-navy-muted tabular-nums">
                          {formatDateTime(report.analyzedAt)}
                        </span>
                      </div>
                    </div>

                    {profile?.resumeUrl && (
                      <a
                        href={profile.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border hairline bg-surface-canvas text-xs font-medium text-teal hover:bg-teal-soft/50"
                      >
                        <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
                        View uploaded file
                        <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                      </a>
                    )}
                  </SpotlightCard>
                </InViewFade>

                <InViewFade delay={0.12}>
                  <SpotlightCard className="p-5">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-navy-muted">
                      Parsed text preview
                    </h4>
                    <p className="mt-1 text-[11px] text-navy-secondary">
                      Confirm ATS bots can read clean selectable text from your document:
                    </p>
                    <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border hairline bg-surface-canvas p-3 font-mono text-[11px] leading-relaxed text-navy-secondary">
                      {report.extractedPreview}
                    </pre>
                    {!report.eligibleToApply && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          Update your PDF/DOCX using the fixes and upload a revised version above to
                          exceed 80%.
                        </span>
                      </div>
                    )}
                  </SpotlightCard>
                </InViewFade>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  )
}
