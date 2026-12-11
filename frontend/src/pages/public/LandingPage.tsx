import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Cpu,
  FileSearch,
  GraduationCap,
  Menu,
  ShieldCheck,
  Target,
  Users,
  X,
} from 'lucide-react'
import { useAuth, dashboardPathForRole } from '@/context/AuthContext'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { AnimeTrajectory } from '@/components/ui/AnimeTrajectory'
import {
  InteractiveDotCanvas,
  TiltedPerspectiveCard,
  TracingBeam,
} from '@/components/ui/AceternityPrimitives'
import {
  BentoCard,
  BentoGrid,
  BorderBeamBar,
  OrbitingSkillCluster,
} from '@/components/ui/MagicPrimitives'
import {
  AnimatedList,
  AnimatedTabs,
  Marquee,
  NumberTicker,
  TransitionPanel,
} from '@/components/ui/MotionPrimitives'
import { ScrollReveal } from '@/components/ui/TextEffects'
import { AtsScoreGauge } from '@/components/ui/AtsScoreGauge'
import {
  IsometricCredentialIcon,
  IsometricOfferBriefcaseIcon,
  IsometricResumeShieldIcon,
  OpenPeepsCareerScene,
  UndrawAuditIllustration,
} from '@/assets/illustrations/Illustrations'
import { cn } from '@/lib/utils'

const SIMULATOR_MODES = [
  { label: 'Student Match', value: 'STUDENT' },
  { label: 'Recruiter Triage', value: 'RECRUITER' },
  { label: 'Placement Cell', value: 'ADMIN' },
] as const

type SimulatorMode = (typeof SIMULATOR_MODES)[number]['value']

const ROLE_SHOWCASE = [
  {
    key: 'STUDENT',
    label: 'Students',
    headline: 'Know every missing skill and ATS fix before clicking apply',
    summary:
      'Verify 18 core technical skills through camera-proctored 20-MCQ exams, clear the >80% ATS resume audit gate, track round-by-round hiring progress, and generate deadline-aware Gemini study timetables.',
    bullets: [
      'Academic CGPA & department eligibility separated from skill-gap matching',
      '10-minute fullscreen proctored MCQ assessments with question-level review',
      'Google Calendar deep links and RFC 5545 .ics downloads for campus drives',
    ],
    ctaLabel: 'Create student account',
    ctaTo: '/register',
  },
  {
    key: 'RECRUITER',
    label: 'Recruiters',
    headline: 'Triage verified campus talent in one structured hiring console',
    summary:
      'Publish roles with custom 1–8 interview rounds, filter candidates by JD skill coverage, ATS score, and CGPA, score DSA/System Design/HR rounds, and advance shortlists in bulk.',
    bullets: [
      'Custom multi-stage hiring pipeline synchronized to student trackers',
      'Side-by-side candidate comparison and CSV roster exports',
      'Pre-placement & interview drive scheduling with automated alerts',
    ],
    ctaLabel: 'Recruiter sign in',
    ctaTo: '/login',
  },
  {
    key: 'ADMIN',
    label: 'Placement Officers',
    headline: 'Campus-wide placement intelligence, proctoring oversight, and policy governance',
    summary:
      'Monitor cohort conversion funnels, recurring missing skills, and department placement averages in real time while governing recruiter approvals, proctoring overrides, and offer rules.',
    bullets: [
      'Live demand-vs-supply skill gap charts backed directly by Spring & MySQL queries',
      'Proctoring violation audit log with webcam snapshot inspection & override control',
      'Configurable Dream / Core CTC offer policies and <48h drive reminder dispatch',
    ],
    ctaLabel: 'Officer sign in',
    ctaTo: '/login',
  },
] as const

const JOURNEY_STAGES = [
  {
    step: '01',
    eyebrow: 'Proctored Skill Verification',
    title: 'Earn verified credentials through 20-MCQ timed exams',
    description:
      'Instead of unverified self-declared buzzwords, students complete 10-minute fullscreen webcam-monitored assessments across 18 technical catalog domains and earn verified credentials at >= 75% accuracy.',
    points: [
      '20 questions · 10-minute timed assessment',
      'TensorFlow COCO-SSD camera & fullscreen guard',
      'Detailed answer-key review & cooldown tracking',
    ],
    renderVisual: () => (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
        className="panel-elevated flex flex-col items-center justify-between gap-5 rounded-2xl p-6 sm:flex-row"
      >
        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-1.5 rounded border border-signal-emerald-border bg-signal-emerald-soft px-2 py-0.5 font-mono text-[11px] font-medium text-signal-emerald">
            Verified &gt;= 75% (17 / 20)
          </span>
          <h4 className="font-display text-lg font-bold text-ink">Spring Boot &amp; REST APIs</h4>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Synced directly to student profile skill matrices and live recruiter shortlist filters.
          </p>
        </div>
        <IsometricCredentialIcon className="h-20 w-20 shrink-0" />
      </motion.div>
    ),
  },
  {
    step: '02',
    eyebrow: '8-Category Resume Audit Gate',
    title: 'Clear the >80% ATS readiness threshold before applying',
    description:
      'Every PDF or Word resume is evaluated across weighted formatting, quantification, section completeness, and RAG-retrieved benchmark evidence so candidates fix blind spots before recruiter review.',
    points: [
      'PDF / DOCX extraction & weighted breakdown',
      'Copyable high-signal domain keyword gaps',
      'RAG benchmark evidence excerpts & scorecards',
    ],
    renderVisual: () => (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
        className="panel-elevated flex flex-col items-center justify-between gap-4 rounded-2xl p-6 sm:flex-row"
      >
        <AtsScoreGauge score={86.4} grade="A" size={160} />
        <UndrawAuditIllustration className="max-w-[205px]" />
      </motion.div>
    ),
  },
  {
    step: '03',
    eyebrow: 'Deadline-Aware Gemini Study Engine',
    title: 'Auto-paced day-by-day preparation around closing deadlines',
    description:
      'Class to Career counts exact days remaining until a job closes and builds a focused crash sprint or multi-week technical schedule scoped strictly to the missing JD requirements.',
    points: [
      'Day-by-day hours, milestones & concrete deliverables',
      'Saved interactive checklist synced per job posting',
      'Essential vs supporting topic triage tags',
    ],
    renderVisual: () => (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
        className="panel-elevated overflow-hidden rounded-2xl border hairline bg-paper-card"
      >
        <BorderBeamBar />
        <div className="p-6">
          <div className="flex items-center justify-between border-b hairline pb-3">
            <span className="font-mono text-[11px] font-semibold text-ink">
              AI Prep Schedule · 6 Days Left
            </span>
            <span className="font-mono text-[11px] text-ink-muted">Spring + MySQL Gap</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { day: 'DAY 01', focus: 'Spring Security HttpOnly JWT & CSRF', hrs: '2.5 hrs', tag: 'Essential' },
              { day: 'DAY 02', focus: 'MySQL Composite Indexing & Flyway', hrs: '3.0 hrs', tag: 'Essential' },
            ].map((item) => (
              <div key={item.day} className="rounded-xl border hairline bg-paper p-3.5">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="font-semibold text-ink">{item.day}</span>
                  <span className="text-ink-muted">{item.hrs}</span>
                </div>
                <p className="mt-1.5 text-xs font-semibold text-ink">{item.focus}</p>
                <span className="mt-2 inline-block rounded border hairline bg-paper-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-secondary">
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    ),
  },
  {
    step: '04',
    eyebrow: 'Campus Drives & Offer Governance',
    title: 'Follow custom hiring rounds, campus drives, and placement rules',
    description:
      'From initial shortlist through DSA/System Design/HR round feedback to Dream & Core offer tracking, every stakeholder sees authoritative status without email guesswork.',
    points: [
      '1–8 custom recruiter interview rounds',
      'One-click Google Calendar & .ics exports',
      'Officer-governed Dream / Core CTC offer caps',
    ],
    renderVisual: () => (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
        className="panel-elevated flex flex-col items-center justify-between gap-4 rounded-2xl p-6 sm:flex-row"
      >
        <OpenPeepsCareerScene className="max-w-[225px]" />
        <IsometricOfferBriefcaseIcon className="h-16 w-16 shrink-0" />
      </motion.div>
    ),
  },
] as const

const CATALOG_STRIP = [
  'Java 17',
  'Spring Boot',
  'React & TypeScript',
  'MySQL 8.0',
  'System Design',
  'Data Structures',
  'Docker',
  'REST APIs',
  'Git Workflows',
  'Python',
  'Cloud Fundamentals',
  'SQL Tuning',
]

export function LandingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [simMode, setSimMode] = useState<SimulatorMode>('STUDENT')
  const [activeRoleKey, setActiveRoleKey] = useState<'STUDENT' | 'RECRUITER' | 'ADMIN'>('STUDENT')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [demoSelectedSkills, setDemoSelectedSkills] = useState<string[]>(['Java', 'MySQL'])

  if (user) {
    return <Navigate to={dashboardPathForRole(user.role)} replace />
  }

  const toggleSkill = (name: string) => {
    setDemoSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    )
  }

  const simMatchPct = Math.round((demoSelectedSkills.length / 4) * 100)
  const activeRole = ROLE_SHOWCASE.find((r) => r.key === activeRoleKey) ?? ROLE_SHOWCASE[0]

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Minimal Floating Capsule Navigation */}
      <div className="sticky top-3 z-30 mx-auto max-w-6xl px-4 sm:px-8">
        <header className="rounded-2xl border hairline bg-paper-card/90 px-4 shadow-sm backdrop-blur-md sm:rounded-full sm:px-6">
          <div className="flex h-14 items-center justify-between">
            <Link to="/" className="focus-ring rounded-lg">
              <BrandLogo size="md" />
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
              <Link
                to="/opportunities"
                className="focus-ring text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                Opportunities
              </Link>
              <Link
                to="/companies"
                className="focus-ring text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                Companies
              </Link>
              <Link
                to="/login"
                className="focus-ring text-sm font-medium text-ink transition-colors hover:text-cobalt"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="focus-ring inline-flex h-9 items-center rounded-full bg-cobalt px-4 text-xs font-semibold text-white transition-colors hover:bg-cobalt-hover"
              >
                Get started
              </Link>
            </nav>

            <div className="flex items-center gap-2 sm:hidden">
              <Link
                to="/login"
                className="focus-ring inline-flex h-8 items-center rounded-full bg-cobalt px-3 text-xs font-medium text-white"
              >
                Sign in
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle navigation menu"
                className="focus-ring rounded-lg border hairline bg-paper p-1.5 text-ink"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="border-t hairline py-3 sm:hidden">
              <div className="flex flex-col gap-1.5">
                <Link
                  to="/opportunities"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-ink hover:bg-paper-muted"
                >
                  Opportunities
                </Link>
                <Link
                  to="/companies"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-ink hover:bg-paper-muted"
                >
                  Companies
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-cobalt hover:bg-cobalt-soft"
                >
                  Create account
                </Link>
              </div>
            </div>
          )}
        </header>
      </div>

      {/* ACT I: Editorial Asymmetrical Hero Highlighting "Class to Career" */}
      <InteractiveDotCanvas className="border-b hairline">
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-8 sm:pt-14 lg:pb-24 lg:pt-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            {/* Left Editorial Column — Spotlight on Logo & Class to Career */}
            <div className="lg:col-span-6">
              <BrandLogo size="lg" />

              <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-[62px]">
                <span className="text-ink">Class</span>{' '}
                <span className="font-serif font-normal italic text-ink-secondary">to</span>{' '}
                <span className="text-cobalt">Career</span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                AI-powered campus placement, 20-MCQ proctored skill verification, &gt;80% ATS
                resume diagnostics, and live hiring pipelines in one unified portal.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/opportunities')}
                  className="focus-ring inline-flex h-11 items-center gap-2 rounded-xl bg-cobalt px-5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-cobalt-hover"
                >
                  Explore live opportunities
                  <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                </motion.button>
                <Link
                  to="/register"
                  className="focus-ring inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-ink transition-colors hover:text-cobalt"
                >
                  Create workspace account →
                </Link>
              </div>

              {/* Technical Spec Micro-Row */}
              <div className="mt-10 grid grid-cols-3 gap-4 border-t hairline pt-6">
                <div>
                  <p className="font-mono text-lg font-bold text-ink">
                    <NumberTicker value={18} />
                  </p>
                  <p className="text-xs text-ink-secondary">Proctored skill tracks</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-cobalt">&gt;80%</p>
                  <p className="text-xs text-ink-secondary">ATS apply threshold</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-signal-emerald">3 Roles</p>
                  <p className="text-xs text-ink-secondary">Student · Recruiter · Cell</p>
                </div>
              </div>
            </div>

            {/* Right Spatial Workbench Stage */}
            <div className="lg:col-span-6">
              <TiltedPerspectiveCard className="panel-elevated overflow-hidden rounded-3xl">
                <BorderBeamBar />
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3.5">
                    <span className="font-mono text-xs font-medium text-ink-secondary">
                      Interactive Preview
                    </span>
                    <AnimatedTabs
                      tabs={SIMULATOR_MODES}
                      value={simMode}
                      onChange={setSimMode}
                      layoutGroupId="hero-simulator-tabs"
                    />
                  </div>

                  <div className="mt-5">
                    <TransitionPanel activeKey={simMode}>
                      {simMode === 'STUDENT' && (
                        <div className="space-y-5">
                          <OrbitingSkillCluster />

                          <div className="rounded-2xl border hairline bg-paper p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-ink">
                                Simulated Role Match · Backend Intern
                              </p>
                              <span className="font-mono text-sm font-bold text-ink tabular-nums">
                                {simMatchPct}% Match
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-ink-secondary">
                              Toggle verified skills to inspect real-time JD coverage:
                            </p>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {['Java', 'Spring Boot', 'MySQL', 'Docker'].map((skill) => {
                                const active = demoSelectedSkills.includes(skill)
                                return (
                                  <button
                                    key={skill}
                                    type="button"
                                    onClick={() => toggleSkill(skill)}
                                    aria-pressed={active}
                                    className={cn(
                                      'focus-ring inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                                      active
                                        ? 'border-signal-emerald-border bg-signal-emerald-soft text-signal-emerald'
                                        : 'hairline bg-paper-card text-ink-secondary hover:bg-paper-muted'
                                    )}
                                  >
                                    <CheckCircle2
                                      className={cn('h-3 w-3', active ? 'text-signal-emerald' : 'text-ink-muted')}
                                      strokeWidth={1.8}
                                    />
                                    {skill}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {simMode === 'RECRUITER' && (
                        <div className="space-y-4 py-2">
                          <div className="rounded-xl border hairline bg-paper p-4 text-ink">
                            <span className="font-mono text-[11px] font-semibold text-ink-muted">
                              Shortlist Queue
                            </span>
                            <h3 className="mt-1 font-display text-base font-bold">
                              Verified Candidates Ranked by JD Match + ATS
                            </h3>
                          </div>
                          <AnimatedList>
                            {[
                              { name: 'Ananya Rao', meta: '95% match · ATS 88% · Shortlisted' },
                              { name: 'Rohan Kulkarni', meta: '85% match · ATS 84% · Round 2' },
                              { name: 'Meera Nair', meta: '80% match · ATS 82% · Applied' },
                            ].map((cand) => (
                              <div
                                key={cand.name}
                                className="flex items-center justify-between rounded-xl border hairline bg-paper px-3.5 py-2.5 text-xs"
                              >
                                <span className="font-semibold text-ink">{cand.name}</span>
                                <span className="font-mono text-[11px] text-ink-secondary">{cand.meta}</span>
                              </div>
                            ))}
                          </AnimatedList>
                        </div>
                      )}

                      {simMode === 'ADMIN' && (
                        <div className="space-y-4 py-2">
                          <div className="rounded-xl border hairline bg-paper p-4">
                            <span className="font-mono text-[11px] font-semibold text-cobalt">
                              Placement Cell Governance
                            </span>
                            <h3 className="mt-1 font-display text-base font-bold text-ink">
                              Cohort Telemetry, Offer Caps &amp; Proctoring Audit
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                              Inspect live MySQL cohort conversion ratios, approve company verification
                              requests, and adjudicate flagged skill-quiz snapshots.
                            </p>
                          </div>
                          <div className="grid grid-cols-3 gap-3 text-center">
                            <div className="rounded-xl border hairline bg-paper p-3">
                              <p className="font-mono text-lg font-bold text-ink">18</p>
                              <p className="text-[11px] text-ink-muted">Skill tests</p>
                            </div>
                            <div className="rounded-xl border hairline bg-paper p-3">
                              <p className="font-mono text-lg font-bold text-cobalt">&gt;80%</p>
                              <p className="text-[11px] text-ink-muted">ATS floor</p>
                            </div>
                            <div className="rounded-xl border hairline bg-paper p-3">
                              <p className="font-mono text-lg font-bold text-signal-emerald">Dream</p>
                              <p className="text-[11px] text-ink-muted">Offer cap rule</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </TransitionPanel>
                  </div>
                </div>
              </TiltedPerspectiveCard>
            </div>
          </div>

          {/* Anime.js Drawn Student-to-Offer Spine */}
          <div className="mt-10">
            <AnimeTrajectory />
          </div>
        </section>
      </InteractiveDotCanvas>

      {/* Capability Marquee Strip */}
      <div className="border-b hairline bg-paper-card py-4">
        <Marquee>
          {CATALOG_STRIP.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-2 rounded-md border hairline bg-paper px-3 py-1 font-mono text-xs text-ink-secondary"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-cobalt" />
              {item}
            </span>
          ))}
        </Marquee>
      </div>

      {/* ACT II: Aceternity TracingBeam 4-Stage Editorial Journey */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
        <ScrollReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium text-cobalt">
              How Class to Career enforces readiness
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Four verifiable stages between classroom projects and campus offers
            </h2>
          </div>
        </ScrollReveal>

        <div className="mt-12">
          <TracingBeam className="space-y-12">
            {JOURNEY_STAGES.map((stage) => (
              <div key={stage.step} className="grid gap-6 lg:grid-cols-12 lg:items-center">
                <div className="space-y-3 lg:col-span-5">
                  <div className="flex items-center gap-2 font-mono text-xs font-medium text-cobalt">
                    <span>STAGE {stage.step}</span>
                    <span className="text-ink-muted">/</span>
                    <span className="text-ink-secondary">{stage.eyebrow}</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold tracking-tight text-ink">
                    {stage.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-secondary">{stage.description}</p>
                  <ul className="space-y-1.5 pt-1">
                    {stage.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2 text-xs font-medium text-ink">
                        <span className="h-1.5 w-1.5 rounded-full bg-cobalt" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="lg:col-span-7">{stage.renderVisual()}</div>
              </div>
            ))}
          </TracingBeam>
        </div>
      </section>

      {/* ACT III: Asymmetrical Bento Feature Grid */}
      <section className="border-t hairline bg-paper-card py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <ScrollReveal>
            <div className="mb-10 max-w-2xl">
              <p className="font-mono text-xs font-medium text-cobalt">Architecture Highlights</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Built around verifiable data rather than static checklists
              </h2>
            </div>
          </ScrollReveal>

          <BentoGrid>
            <BentoCard
              eyebrow="Skill Integrity"
              title="Webcam COCO-SSD Proctoring"
              description="Every technical credential exam checks fullscreen compliance, camera feed stability, and object detection before unlocking verified badges."
              className="lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border hairline bg-paper p-4">
                <div>
                  <p className="font-mono text-xs text-ink-muted">Pass benchmark</p>
                  <p className="mt-0.5 font-mono text-2xl font-bold text-ink">
                    <NumberTicker value={75} suffix="%" />
                  </p>
                  <p className="text-xs text-ink-secondary">15 of 20 curated technical MCQs</p>
                </div>
                <IsometricResumeShieldIcon className="h-16 w-16" />
              </div>
            </BentoCard>

            <BentoCard
              dark
              eyebrow="AI Scheduling"
              title="Deadline-Paced Prep"
              description="Gemini adapts daily study sprints dynamically to the exact days remaining before role closure."
              className="lg:col-span-5"
            >
              <div className="flex items-center justify-between rounded-xl border border-cobalt-border bg-paper-card px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-ink">
                  <Cpu className="h-4 w-4 text-cobalt" />
                  Adaptive Sprint Engine
                </span>
                <span className="font-mono text-[11px] font-semibold text-signal-emerald">Active</span>
              </div>
            </BentoCard>

            <BentoCard
              eyebrow="Campus Scheduling"
              title="Zero-Friction Drive Calendar"
              description="Export pre-placement talks, aptitude tests, and interview schedules directly to Google Calendar or .ics."
              className="lg:col-span-5"
            >
              <div className="flex items-center gap-3 rounded-xl border hairline bg-paper px-3.5 py-3 text-xs text-ink-secondary">
                <CalendarDays className="h-4 w-4 shrink-0 text-cobalt" />
                <span>Automated &lt;48h drive reminder dispatches</span>
              </div>
            </BentoCard>

            <BentoCard
              eyebrow="Institutional Governance"
              title="Role-Separated Accountability"
              description="HttpOnly JWT sessions and Spring Security RBAC keep Student, Recruiter, and Placement Officer workspaces cleanly isolated."
              className="lg:col-span-7"
            >
              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                {['STUDENT', 'RECRUITER', 'ADMIN'].map((role) => (
                  <div key={role} className="rounded-lg border hairline bg-paper py-2.5 font-mono font-medium text-ink">
                    {role}
                  </div>
                ))}
              </div>
            </BentoCard>
          </BentoGrid>
        </div>
      </section>

      {/* ACT IV: Slate Three-Role Workspace Stage */}
      <section className="bg-gradient-to-br from-slate-900 via-[#1E293B] to-slate-800 py-16 text-white sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <p className="font-mono text-xs font-medium text-slate-300">
                  Class to Career Workspaces
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Built separately for every participant in campus hiring
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {ROLE_SHOWCASE.map((role) => {
                  const active = role.key === activeRoleKey
                  return (
                    <button
                      key={role.key}
                      type="button"
                      onClick={() => setActiveRoleKey(role.key)}
                      className={cn(
                        'focus-ring rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors',
                        active
                          ? 'border-cobalt bg-cobalt text-white'
                          : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white'
                      )}
                    >
                      {role.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </ScrollReveal>

          <TransitionPanel activeKey={activeRole.key} className="mt-8">
            <div className="grid gap-8 rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <div className="inline-flex items-center gap-2 font-mono text-xs text-slate-300">
                  {activeRole.key === 'STUDENT' ? (
                    <GraduationCap className="h-4 w-4" />
                  ) : activeRole.key === 'RECRUITER' ? (
                    <Users className="h-4 w-4" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>{activeRole.label}</span>
                </div>

                <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                  {activeRole.headline}
                </h3>

                <p className="text-sm leading-relaxed text-slate-300">{activeRole.summary}</p>

                <ul className="space-y-2 pt-1">
                  {activeRole.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-xs text-slate-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.8} />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3">
                  <Link
                    to={activeRole.ctaTo}
                    className="focus-ring inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-ink transition-colors hover:bg-indigo-50"
                  >
                    {activeRole.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-center rounded-2xl border border-white/15 bg-white/95 p-8 lg:col-span-5">
                {activeRole.key === 'STUDENT' ? (
                  <IsometricResumeShieldIcon className="h-28 w-28" />
                ) : activeRole.key === 'RECRUITER' ? (
                  <IsometricOfferBriefcaseIcon className="h-28 w-28" />
                ) : (
                  <IsometricCredentialIcon className="h-28 w-28" />
                )}
              </div>
            </div>
          </TransitionPanel>
        </div>
      </section>

      {/* ACT V: Closing Monograph CTA + 3-Column Footer */}
      <section className="border-b hairline bg-paper-card py-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink">
              Ready to benchmark your placement readiness with Class to Career?
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Browse live campus roles, inspect verified skill requirements, or sign in to unlock your ATS audit and proctored skill credentials.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/opportunities"
              className="focus-ring inline-flex h-10 items-center gap-2 rounded-xl border hairline bg-paper px-4 text-sm font-medium text-ink hover:bg-paper-muted"
            >
              <FileSearch className="h-4 w-4 text-cobalt" strokeWidth={1.6} />
              Browse roles
            </Link>
            <Link
              to="/register"
              className="focus-ring inline-flex h-10 items-center gap-2 rounded-xl bg-cobalt px-5 text-sm font-semibold text-white hover:bg-cobalt-hover"
            >
              Get started
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-paper py-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-12 sm:px-8">
          <div className="sm:col-span-6">
            <BrandLogo size="sm" />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-ink-secondary">
              AI-powered campus placement, skill verification, and ATS readiness portal for students, recruiters, and placement cells.
            </p>
          </div>
          <div className="space-y-2 text-xs sm:col-span-3">
            <p className="font-semibold text-ink">Explore</p>
            <ul className="space-y-1.5 text-ink-secondary">
              <li>
                <Link to="/opportunities" className="hover:text-ink">
                  Published opportunities
                </Link>
              </li>
              <li>
                <Link to="/companies" className="hover:text-ink">
                  Partner companies &amp; alumni
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2 text-xs sm:col-span-3">
            <p className="font-semibold text-ink">Portals</p>
            <ul className="space-y-1.5 text-ink-secondary">
              <li>
                <Link to="/login" className="inline-flex items-center gap-1 hover:text-ink">
                  <Target className="h-3.5 w-3.5" />
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="inline-flex items-center gap-1 hover:text-ink">
                  <Building2 className="h-3.5 w-3.5" />
                  Create account
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}
