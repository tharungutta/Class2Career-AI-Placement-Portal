import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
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
  Upload,
} from 'lucide-react'
import { studentApi } from '@/api/endpoints'
import { ApiError } from '@/api/client'
import { WorkspaceShell } from '@/components/layout/WorkspaceShell'
import { AtsScoreGauge } from '@/components/ui/AtsScoreGauge'
import { BorderBeamBar } from '@/components/ui/MagicPrimitives'
import { AccordionItem, NumberTicker } from '@/components/ui/MotionPrimitives'
import { ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui/States'
import { UndrawAuditIllustration } from '@/assets/illustrations/Illustrations'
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
          ? `Resume scanned (${rep.score}%). Company applications are now unlocked.`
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
    <WorkspaceShell
      title="ATS resume audit"
      subtitle="8-category parser for PDF and Word resumes — exceeding 80% unlocks company applications."
      actions={
        <div className="flex flex-wrap items-center gap-2">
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
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border hairline bg-paper-card px-3 text-xs font-medium text-ink hover:bg-paper-muted disabled:opacity-50"
            >
              <RefreshCw className={cn('h-3.5 w-3.5 text-cobalt', scanning && 'animate-spin')} />
              Re-scan stored
            </button>
          )}
          <button
            type="button"
            disabled={scanning}
            onClick={() => fileInputRef.current?.click()}
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-cobalt px-4 text-xs font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.7} />
            {scanning ? 'Analyzing...' : report ? 'Upload revised resume' : 'Upload & scan resume'}
          </button>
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
            <div className="panel-surface grid gap-8 rounded-2xl p-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-cobalt-border bg-cobalt-soft px-2.5 py-1 font-mono text-xs font-medium text-cobalt">
                  <FileSearch className="h-3.5 w-3.5" />
                  Gate threshold &gt; 80.0%
                </span>
                <h2 className="font-display text-3xl font-bold tracking-tight text-ink">
                  Audit your resume before submitting applications
                </h2>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  Your PDF or DOCX resume is scored across keywords, contact headers, education,
                  experience, quantified impact, formatting, certifications, and action verbs.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => fileInputRef.current?.click()}
                    className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-cobalt px-5 text-sm font-medium text-white hover:bg-cobalt-hover disabled:opacity-50"
                  >
                    <Upload className="h-4 w-4" />
                    {scanning ? 'Analyzing resume...' : 'Upload PDF / DOCX & scan'}
                  </button>
                  <Link
                    to="/student/profile"
                    className="focus-ring inline-flex h-10 items-center rounded-lg border hairline bg-paper px-4 text-sm font-medium text-ink hover:bg-paper-muted"
                  >
                    Manage profile
                  </Link>
                </div>
              </div>
              <div className="flex justify-center lg:col-span-5">
                <UndrawAuditIllustration className="max-w-[260px]" />
              </div>
            </div>
          ) : (
            <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
              {/* Left 8 cols: Diagnostic Breakdown */}
              <div className="space-y-6 xl:col-span-8">
                {/* Inline Score Summary Strip */}
                <div className="panel-surface grid divide-y hairline overflow-hidden rounded-xl sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="bg-paper-muted/70 p-4 text-ink">
                    <p className="font-mono text-xs font-medium text-ink-muted">ATS score</p>
                    <p className="mt-1 text-2xl font-bold text-ink">
                      <NumberTicker value={report.score} decimals={1} suffix="%" />
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">
                      {report.eligibleToApply
                        ? 'Passes > 80% gate'
                        : `Needs ${(80.1 - report.score).toFixed(1)} pts`}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-ink-muted">Grade</p>
                    <p className="mt-1 font-mono text-2xl font-semibold text-ink">{report.grade}</p>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">
                      {report.eligibleToApply ? 'Application ready' : 'Refinement needed'}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-ink-muted">Issues found</p>
                    <p className="mt-1 text-2xl font-semibold text-signal-ochre">
                      <NumberTicker value={report.issuesFound} />
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">Diagnostic items</p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-ink-muted">Deducted</p>
                    <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                      -{report.pointsDeducted.toFixed(1)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">Recoverable points</p>
                  </div>
                </div>

                {/* Verdict Callout */}
                <div
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm',
                    report.eligibleToApply
                      ? 'border-signal-emerald-border bg-signal-emerald-soft'
                      : 'border-signal-ochre-border bg-signal-ochre-soft'
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {report.eligibleToApply ? (
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-signal-emerald" />
                    ) : (
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-signal-ochre" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-ink">Assessment verdict</p>
                      <p className="mt-0.5 text-sm text-ink-secondary">{report.verdict}</p>
                    </div>
                  </div>
                  {report.eligibleToApply && (
                    <Link
                      to="/opportunities"
                      className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg bg-obsidian px-3 text-xs font-medium text-white hover:bg-obsidian-muted"
                    >
                      Apply to roles
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>

                {/* Top Fixes Accordion */}
                {report.topFixes.length > 0 && (
                  <AccordionItem
                    defaultOpen
                    title="High-impact action items (Top fixes)"
                    meta={
                      <span className="font-mono text-xs text-signal-ochre">
                        {report.topFixes.length} fixes
                      </span>
                    }
                  >
                    <ol className="space-y-2">
                      {report.topFixes.map((fix, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-cobalt-soft font-mono text-[11px] font-semibold text-cobalt">
                            {idx + 1}
                          </span>
                          <span>{fix}</span>
                        </li>
                      ))}
                    </ol>
                  </AccordionItem>
                )}

                {/* Category Filter + Deficits */}
                <div className="panel-surface rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                    <div>
                      <h2 className="text-base font-semibold text-ink">Category diagnostics</h2>
                      <p className="text-xs text-ink-secondary">
                        Select any category bar to isolate its specific deductions
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('ALL')}
                      className={cn(
                        'focus-ring rounded-lg border px-3 py-1 text-xs font-medium',
                        selectedCategory === 'ALL'
                          ? 'border-obsidian bg-obsidian text-white'
                          : 'hairline bg-paper text-ink-secondary hover:bg-paper-muted'
                      )}
                    >
                      All ({report.issuesFound})
                    </button>
                  </div>

                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {report.categories.map((cat) => {
                      const pct = Math.max(0, Math.min(100, (cat.score / cat.maxScore) * 100))
                      const active = selectedCategory === cat.key
                      const barColor =
                        cat.status === 'GOOD'
                          ? 'bg-signal-emerald'
                          : cat.status === 'WARN'
                          ? 'bg-signal-ochre'
                          : 'bg-signal-crimson'
                      return (
                        <button
                          key={cat.key}
                          type="button"
                          onClick={() => setSelectedCategory(active ? 'ALL' : cat.key)}
                          className={cn(
                            'focus-ring rounded-lg border p-3 text-left transition-colors',
                            active
                              ? 'border-cobalt-border bg-cobalt-soft/55'
                              : 'hairline bg-paper hover:bg-paper-muted/70'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-ink">{cat.label}</span>
                            <span className="font-mono text-ink-secondary tabular-nums">
                              {cat.score}/{cat.maxScore}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-subtle">
                            <div
                              className={cn('h-full rounded-full', barColor)}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <div className="mt-6 space-y-3 border-t hairline pt-5">
                    {filteredDeficits.length === 0 ? (
                      <div className="flex items-center gap-2.5 rounded-lg border border-signal-emerald-border bg-signal-emerald-soft p-3.5 text-xs text-signal-emerald">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>No deductions found in this category.</span>
                      </div>
                    ) : (
                      filteredDeficits.map((def, idx) => (
                        <div
                          key={`${def.categoryKey}-${idx}`}
                          className="rounded-xl border hairline bg-paper p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-[11px] text-ink-muted">
                                {def.categoryLabel} · {def.impact}
                              </span>
                              <p className="mt-0.5 text-sm font-medium text-ink">{def.title}</p>
                            </div>
                            <span className="rounded-md border border-signal-ochre-border bg-signal-ochre-soft px-2 py-0.5 font-mono text-xs font-medium text-signal-ochre tabular-nums">
                              -{def.pointsDeducted} pts
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-cobalt-border/60 bg-cobalt-soft/50 px-3 py-2 text-xs text-ink">
                            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cobalt" />
                            <span>{def.suggestion}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Keyword Optimization Panel */}
                <div className="panel-surface rounded-xl p-6">
                  <h2 className="font-display text-base font-bold text-ink">Keyword coverage</h2>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-signal-emerald">
                        Detected in resume ({report.matchedKeywords.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {report.matchedKeywords.length === 0 ? (
                          <span className="text-xs text-ink-muted">No catalog keywords parsed yet.</span>
                        ) : (
                          report.matchedKeywords.map((kw) => (
                            <span
                              key={kw}
                              className="inline-flex items-center gap-1 rounded-md border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 text-xs font-medium text-signal-emerald"
                            >
                              <Check className="h-3 w-3" />
                              {kw}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-signal-ochre">
                        Recommended to add ({report.recommendedKeywords.length}) — click to copy
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {report.recommendedKeywords.map((kw) => (
                          <button
                            key={kw}
                            type="button"
                            onClick={() => copyKeyword(kw)}
                            className="focus-ring inline-flex items-center gap-1 rounded-md border border-dashed border-signal-ochre-border bg-signal-ochre-soft px-2 py-0.5 text-xs font-medium text-signal-ochre hover:opacity-90"
                          >
                            {copiedKeyword === kw ? (
                              <Check className="h-3 w-3 text-signal-emerald" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedKeyword === kw ? `Copied "${kw}"` : kw}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* RAG Benchmark Evidence Panel */}
                {(report.ragSummary || (report.ragSources && report.ragSources.length > 0)) && (
                  <div className="panel-surface rounded-xl p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3.5">
                      <div>
                        <h2 className="font-display text-base font-bold text-ink">
                          RAG benchmark evidence
                        </h2>
                        <p className="text-xs text-ink-secondary">
                          Retrieved domain rubrics matched against your parsed resume content
                        </p>
                      </div>
                      {report.ragEngine && (
                        <span className="rounded border hairline bg-paper px-2.5 py-0.5 font-mono text-[11px] font-medium text-cobalt">
                          {report.ragEngine}
                        </span>
                      )}
                    </div>

                    {report.ragSummary && (
                      <p className="mt-4 rounded-xl border hairline bg-paper p-3.5 text-xs leading-relaxed text-ink-secondary">
                        {report.ragSummary}
                      </p>
                    )}

                    {report.ragSources && report.ragSources.length > 0 && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {report.ragSources.map((src, idx) => (
                          <div
                            key={`${src.title}-${idx}`}
                            className="rounded-xl border hairline bg-paper p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                                {src.sourceType}
                              </span>
                              <span className="rounded border border-cobalt-border bg-cobalt-soft px-1.5 py-0.5 font-mono text-[11px] font-semibold text-cobalt tabular-nums">
                                {Math.round(src.relevancePercent)}% match
                              </span>
                            </div>
                            <h3 className="mt-1 font-display text-sm font-bold text-ink">
                              {src.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                              {src.excerpt}
                            </p>
                            {(src.matchedTerms.length > 0 || src.missingTerms.length > 0) && (
                              <div className="mt-3 flex flex-wrap gap-1">
                                {src.matchedTerms.slice(0, 4).map((t) => (
                                  <span
                                    key={`m-${t}`}
                                    className="rounded border border-signal-emerald-border bg-signal-emerald-soft px-1.5 py-0.5 font-mono text-[10px] text-signal-emerald"
                                  >
                                    +{t}
                                  </span>
                                ))}
                                {src.missingTerms.slice(0, 4).map((t) => (
                                  <span
                                    key={`x-${t}`}
                                    className="rounded border border-signal-ochre-border bg-signal-ochre-soft px-1.5 py-0.5 font-mono text-[10px] text-signal-ochre"
                                  >
                                    -{t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right 4 cols: Sticky Porcelain Score Gauge & Parsed Text */}
              <aside className="space-y-5 xl:sticky xl:top-20 xl:col-span-4">
                <div className="panel-elevated overflow-hidden rounded-2xl">
                  <BorderBeamBar />
                  <div className="p-5">
                    <h3 className="text-center font-display text-sm font-bold text-ink">
                      ATS compatibility score
                    </h3>
                    <div className="mt-4 flex justify-center">
                      <AtsScoreGauge score={report.score} grade={report.grade} />
                    </div>

                    <div className="mt-5 space-y-2 border-t hairline pt-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-ink-secondary">File</span>
                        <span className="max-w-[160px] truncate font-medium text-ink">
                          {report.resumeFilename}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-ink-secondary">Words parsed</span>
                        <span className="font-mono font-medium text-ink tabular-nums">
                          {report.wordCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-ink-secondary">Sections detected</span>
                        <span className="font-mono font-medium text-ink tabular-nums">
                          {report.detectedSections.length}/6
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-ink-secondary">Last audited</span>
                        <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {formatDateTime(report.analyzedAt)}
                        </span>
                      </div>
                    </div>

                    {profile?.resumeUrl && (
                      <a
                        href={profile.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="focus-ring mt-4 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border hairline bg-paper text-xs font-medium text-cobalt hover:bg-cobalt-soft"
                      >
                        <FileText className="h-3.5 w-3.5 text-cobalt" />
                        Open uploaded file
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="panel-surface rounded-xl p-5">
                  <h3 className="text-xs font-semibold text-ink">Extracted plain-text preview</h3>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Verify ATS parsers can read selectable text cleanly from your file.
                  </p>
                  <pre className="mt-3 max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border hairline bg-paper p-3 font-mono text-[11px] leading-relaxed text-ink-secondary">
                    {report.extractedPreview}
                  </pre>
                  {!report.eligibleToApply && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-signal-ochre-border bg-signal-ochre-soft p-2.5 text-[11px] text-signal-ochre">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>Upload a revised PDF or DOCX above to pass 80%.</span>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  )
}
