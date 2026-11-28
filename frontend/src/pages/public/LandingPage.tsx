import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Circle,
  FileSearch,
  GraduationCap,
  Layers,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  X,
} from 'lucide-react'
import { SubtleHeroGrid } from '@/components/ui/SubtleHeroGrid'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { AnimatedTabs } from '@/components/ui/AnimatedTabs'
import { AtsScoreGauge } from '@/components/ui/AtsScoreGauge'
import { BlurText } from '@/components/ui/BlurText'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { InViewFade } from '@/components/ui/InViewFade'
import { NumberTicker } from '@/components/ui/NumberTicker'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { useAuth, dashboardPathForRole } from '@/context/AuthContext'

const DEMO_SKILLS = [
  { id: 'java', name: 'Java', task: 'Build a CLI contact manager using Java 17 records and streams.' },
  { id: 'spring', name: 'Spring Boot', task: 'Create a validated REST controller with @Service and @Transactional.' },
  { id: 'mysql', name: 'MySQL', task: 'Design a 3-table schema with foreign keys and composite unique constraints.' },
  { id: 'git', name: 'Git', task: 'Create a feature branch, make atomic commits, and rebase cleanly.' },
]

const PREVIEW_MODES = [
  { label: 'Skill Match', value: 'SKILL_MATCH' },
  { label: 'ATS Gate (>80%)', value: 'ATS_GATE' },
  { label: 'Gemini AI Prep', value: 'AI_ROADMAP' },
] as const

type PreviewMode = (typeof PREVIEW_MODES)[number]['value']

export function LandingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [selectedDemoSkills, setSelectedDemoSkills] = useState<string[]>(['java', 'mysql'])
  const [previewMode, setPreviewMode] = useState<PreviewMode>('SKILL_MATCH')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const toggleDemoSkill = (id: string) => {
    setSelectedDemoSkills((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const matchedCount = selectedDemoSkills.length
  const matchPercentage = Math.round((matchedCount / DEMO_SKILLS.length) * 100)
  const missingDemoSkills = DEMO_SKILLS.filter((s) => !selectedDemoSkills.includes(s.id))

  return (
    <div className="min-h-screen text-navy">
      {/* Sticky Blurred Glass Navbar */}
      <header className="sticky top-0 z-30 border-b hairline bg-surface-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link to="/" className="focus-ring inline-flex items-center rounded-2xl px-1 py-1">
            <BrandLogo size="md" />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-4 sm:flex">
            <Link
              to="/opportunities"
              className="focus-ring whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm text-navy-secondary transition-colors hover:bg-surface-muted hover:text-navy"
            >
              Opportunities
            </Link>
            <Link
              to="/companies"
              className="focus-ring whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm text-navy-secondary transition-colors hover:bg-surface-muted hover:text-navy"
            >
              Companies
            </Link>
            {user ? (
              <Link
                to={dashboardPathForRole(user.role)}
                className="focus-ring inline-flex h-9 items-center whitespace-nowrap rounded-full bg-teal px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-hover"
              >
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="focus-ring whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium text-navy transition-colors hover:bg-surface-muted hover:text-teal"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="focus-ring inline-flex h-9 items-center whitespace-nowrap rounded-full bg-navy px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-navy/90"
                >
                  Register
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:hidden">
            <Link
              to={user ? dashboardPathForRole(user.role) : '/login'}
              className="focus-ring inline-flex h-9 items-center whitespace-nowrap rounded-full bg-teal px-4 text-sm font-medium text-white"
            >
              {user ? 'Workspace' : 'Sign in'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="focus-ring rounded-full border hairline bg-surface-card p-2 text-navy"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" strokeWidth={1.6} /> : <Menu className="h-4 w-4" strokeWidth={1.6} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t hairline bg-surface-card px-4 py-3 sm:hidden">
            <div className="flex flex-col gap-2">
              <Link
                to="/opportunities"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-2xl px-3 py-2 text-sm font-medium text-navy hover:bg-surface-muted"
              >
                Opportunities
              </Link>
              <Link
                to="/companies"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-2xl px-3 py-2 text-sm font-medium text-navy hover:bg-surface-muted"
              >
                Companies
              </Link>
              {!user && (
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-2xl px-3 py-2 text-sm font-medium text-teal hover:bg-teal-soft/50"
                >
                  Create account
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section with Center-of-Attraction Class to Career Lockup */}
      <SubtleHeroGrid>
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-8 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <InViewFade className="lg:col-span-6">
              {/* Prominent Centered / Elevated Brand Lockup Above Headline */}
              <div className="inline-flex flex-col items-start gap-3">
                <div className="inline-flex items-center gap-3 rounded-3xl border border-saffron-border/70 bg-white/90 px-5 py-3 shadow-[0_12px_32px_-12px_rgba(92,6,69,0.20)] ring-1 ring-[#5C0645]/10 backdrop-blur-sm">
                  <BrandLogo size="lg" />
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-border bg-teal-soft px-3.5 py-1 text-xs font-medium text-teal">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.7} />
                  Smart Placement, ATS Gatekeeper &amp; Skill-Gap Portal
                </span>
              </div>

              <BlurText
                as="h1"
                text="Know which skills qualify you before you apply"
                className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight text-navy sm:text-5xl"
              />

              <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-secondary sm:text-lg">
                <strong className="font-semibold text-navy">Class to Career</strong> unites verified
                10-MCQ skill credentials, an automated &gt;80% ATS resume audit, live campus
                eligibility checks, and Gemini AI deadline-aware preparation timetables in one workspace.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <ShimmerButton
                  type="button"
                  onClick={() => navigate('/opportunities')}
                  className="h-11 rounded-full px-6 text-sm"
                >
                  Browse opportunities
                  <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
                </ShimmerButton>
                <Link
                  to={user ? dashboardPathForRole(user.role) : '/register'}
                  className="focus-ring inline-flex h-11 items-center rounded-full border hairline bg-surface-card px-6 text-sm font-medium text-navy shadow-sm transition-colors hover:border-teal/40 hover:bg-surface-muted"
                >
                  {user ? 'Open dashboard' : 'Get started free'}
                </Link>
                <Link
                  to="/login"
                  className="focus-ring inline-flex h-11 items-center px-3 text-sm font-medium text-teal hover:underline"
                >
                  Sign in →
                </Link>
              </div>

              {/* Compact Trust & Capability Metrics Strip */}
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { val: 18, suffix: '', label: 'Catalog skills' },
                  { val: 180, suffix: '', label: 'MCQ challenges' },
                  { val: 80, suffix: '%+', label: 'ATS apply gate' },
                  { val: 2, suffix: 'x', label: 'Deadline modes' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border hairline bg-white/80 px-3.5 py-2.5 shadow-sm"
                  >
                    <NumberTicker
                      value={stat.val}
                      suffix={stat.suffix}
                      className="text-xl font-semibold text-navy"
                    />
                    <p className="mt-0.5 text-[11px] font-medium text-navy-muted">{stat.label}</p>
                  </div>
                ))}
              </div>
            </InViewFade>

            {/* Right Interactive Live Product Showcase Card */}
            <InViewFade delay={0.08} className="lg:col-span-6">
              <SpotlightCard className="p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full border border-saffron-border bg-saffron-soft px-3 py-0.5 text-xs font-medium text-saffron-deep">
                      Interactive Preview
                    </span>
                    <h2 className="mt-2 text-lg font-semibold text-navy">
                      Java Developer Internship · Northstar Systems
                    </h2>
                    <p className="text-xs text-navy-secondary">
                      Bengaluru · 40,000 / month · Deadline 4 days left
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-medium text-emerald-800">
                    CGPA 8.45 · Eligible
                  </span>
                </div>

                <div className="mt-5">
                  <AnimatedTabs
                    tabs={PREVIEW_MODES}
                    value={previewMode}
                    onChange={setPreviewMode}
                    layoutGroupId="landing-hero-preview-tabs"
                    className="w-full"
                  />
                </div>

                {previewMode === 'SKILL_MATCH' && (
                  <div className="mt-5 grid gap-5 sm:grid-cols-12 sm:items-center">
                    <div className="flex flex-col items-center sm:col-span-5">
                      <AnimatedCircularProgressBar
                        value={matchPercentage}
                        matchedCount={matchedCount}
                        requiredCount={DEMO_SKILLS.length}
                      />
                      <p className="mt-2 text-center text-[11px] text-navy-muted">
                        Toggle skills to test live matching
                      </p>
                    </div>

                    <div className="space-y-3 sm:col-span-7">
                      <div className="flex flex-wrap gap-1.5">
                        {DEMO_SKILLS.map((skill) => {
                          const active = selectedDemoSkills.includes(skill.id)
                          return (
                            <button
                              key={skill.id}
                              type="button"
                              onClick={() => toggleDemoSkill(skill.id)}
                              aria-pressed={active}
                              className={`focus-ring inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                                active
                                  ? 'border-teal bg-teal-soft text-teal'
                                  : 'hairline bg-surface-canvas text-navy-secondary hover:bg-surface-muted'
                              }`}
                            >
                              {active ? (
                                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                              ) : (
                                <Circle className="h-3.5 w-3.5 text-navy-muted" strokeWidth={1.5} />
                              )}
                              {skill.name}
                            </button>
                          )
                        })}
                      </div>

                      <div className="rounded-2xl border hairline bg-surface-canvas p-3.5">
                        <p className="text-xs font-semibold text-navy">Missing-skill focus</p>
                        {missingDemoSkills.length === 0 ? (
                          <p className="mt-1 text-xs font-medium text-teal">
                            100% JD skill coverage achieved — ready for interview drills!
                          </p>
                        ) : (
                          <ul className="mt-1.5 space-y-1.5 text-xs text-navy-secondary">
                            {missingDemoSkills.map((item) => (
                              <li key={item.id}>
                                <span className="font-medium text-navy">{item.name}:</span>{' '}
                                {item.task}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {previewMode === 'ATS_GATE' && (
                  <div className="mt-5 grid gap-5 sm:grid-cols-12 sm:items-center">
                    <div className="flex justify-center sm:col-span-5">
                      <AtsScoreGauge score={88.5} grade="A" size={185} />
                    </div>
                    <div className="space-y-2.5 text-xs sm:col-span-7">
                      <p className="font-semibold text-navy">
                        8-Category Resume Compatibility Audit
                      </p>
                      <p className="leading-relaxed text-navy-secondary">
                        Parses PDF and DOCX resumes across Keywords, Contact Header, Education,
                        Experience, Quantified Impact, Formatting, Certifications, and Action Verbs.
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {['Java', 'Spring Boot', 'MySQL', 'REST APIs', 'Docker'].map((kw) => (
                          <span
                            key={kw}
                            className="rounded-full border border-teal-border bg-teal-soft px-2.5 py-0.5 font-medium text-teal"
                          >
                            ✓ {kw}
                          </span>
                        ))}
                      </div>
                      <p className="rounded-2xl border border-saffron-border bg-saffron-soft/70 px-3 py-2 text-saffron-deep">
                        Gate rule: score strictly above 80% before submitting applications.
                      </p>
                    </div>
                  </div>
                )}

                {previewMode === 'AI_ROADMAP' && (
                  <div className="mt-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-saffron-border bg-saffron-soft/65 px-3.5 py-2.5">
                      <span className="font-semibold text-navy">
                        Short Deadline (4d Left) → Essential Crash Sprint
                      </span>
                      <span className="rounded-full bg-saffron px-2.5 py-0.5 font-mono text-[11px] font-medium text-white">
                        JD-Only Skills
                      </span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {[
                        {
                          day: 'Day 1',
                          topic: 'Spring Boot REST & Bean Validation',
                          task: 'Build validated API endpoints with clean HTTP statuses',
                        },
                        {
                          day: 'Day 2',
                          topic: 'MySQL Joins, Constraints & Flyway',
                          task: 'Tune indexed lookup queries using EXPLAIN',
                        },
                        {
                          day: 'Day 3',
                          topic: 'Java 17 Records, Streams & Tests',
                          task: 'Write deterministic JUnit 5 service tests',
                        },
                        {
                          day: 'Day 4',
                          topic: 'Timed Mock Walk-Through',
                          task: '45-min JD architecture & project defense drill',
                        },
                      ].map((item) => (
                        <div
                          key={item.day}
                          className="rounded-2xl border hairline bg-surface-canvas p-3"
                        >
                          <span className="rounded-full bg-navy px-2 py-0.5 font-mono text-[10px] font-medium text-white">
                            {item.day}
                          </span>
                          <p className="mt-1.5 font-medium text-navy">{item.topic}</p>
                          <p className="mt-0.5 text-[11px] text-navy-secondary">{item.task}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </SpotlightCard>
            </InViewFade>
          </div>
        </section>
      </SubtleHeroGrid>

      {/* Feature Pillars Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-16">
        <InViewFade>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-block rounded-full border border-teal-border bg-teal-soft px-3 py-0.5 text-xs font-medium text-teal">
                Built for Campus Hiring
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                Everything students, recruiters, and placement cells need
              </h2>
              <p className="mt-2 text-sm text-navy-secondary">
                Persisted end-to-end in MySQL with Spring Boot 3 REST APIs, role-scoped JWT security,
                and real-time eligibility verification.
              </p>
            </div>
            <Link
              to="/opportunities"
              className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full border hairline bg-surface-card px-4 text-xs font-medium text-navy shadow-sm hover:bg-surface-muted"
            >
              Explore live roles
              <ArrowRight className="h-3.5 w-3.5 text-teal" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: FileSearch,
                accent: 'bg-saffron-soft text-saffron-deep border-saffron-border',
                title: 'ATS Score Checker (>80%)',
                desc: 'Upload PDF or Word resumes for an 8-category ATS audit with deficit tips and missing keyword suggestions.',
              },
              {
                icon: Award,
                accent: 'bg-teal-soft text-teal border-teal-border',
                title: '10-MCQ Verified Skills',
                desc: 'Earn verified catalog badges by passing balanced 10-question technical assessments across 18 core skills.',
              },
              {
                icon: CalendarClock,
                accent: 'bg-surface-muted text-navy border-navy/15',
                title: 'Gemini Deadline Roadmaps',
                desc: 'Generate a short-sprint crash plan or extended day-by-day mastery timetable tailored strictly to each JD.',
              },
              {
                icon: Layers,
                accent: 'bg-teal-soft text-teal border-teal-border',
                title: 'Live Job Status Tracker',
                desc: 'Track Applied, Screening, Shortlisted, and Selected milestones cleanly with recruiter timestamps and audit notes.',
              },
            ].map((feat, idx) => {
              const Icon = feat.icon
              return (
                <InViewFade key={feat.title} delay={idx * 0.05}>
                  <SpotlightCard className="h-full p-6">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${feat.accent}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-navy">{feat.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-navy-secondary">{feat.desc}</p>
                  </SpotlightCard>
                </InViewFade>
              )
            })}
          </div>
        </InViewFade>
      </section>

      {/* Role Workspaces Strip */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 sm:pb-20">
        <InViewFade>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: GraduationCap,
                tone: 'bg-teal-soft text-teal border-teal-border',
                role: 'Students',
                points:
                  'Verify catalog skills via 10-MCQ quizzes, audit your resume above 80% ATS readiness, apply with confidence, and follow JD deadline timetables.',
                cta: 'Student workspace',
                to: '/register',
              },
              {
                icon: Users,
                tone: 'bg-saffron-soft text-saffron-deep border-saffron-border',
                role: 'Recruiters',
                points:
                  'Publish jobs with application deadlines and eligibility rules, inspect applicant portraits and resumes, and shortlist candidates with status history.',
                cta: 'Recruiter sign in',
                to: '/login',
              },
              {
                icon: ShieldCheck,
                tone: 'bg-surface-muted text-navy border-navy/15',
                role: 'Placement officers',
                points:
                  'Track active campus drives, partner companies, shortlist/offer ratios, and the most frequent missing skills across student cohorts.',
                cta: 'Admin sign in',
                to: '/login',
              },
            ].map((card, idx) => {
              const Icon = card.icon
              return (
                <InViewFade key={card.role} delay={idx * 0.06}>
                  <SpotlightCard className="flex h-full flex-col justify-between p-6">
                    <div>
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border ${card.tone}`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.6} />
                      </span>
                      <h3 className="mt-4 text-lg font-semibold text-navy">{card.role}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-navy-secondary">
                        {card.points}
                      </p>
                    </div>
                    <Link
                      to={card.to}
                      className="focus-ring mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-teal hover:underline"
                    >
                      {card.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </SpotlightCard>
                </InViewFade>
              )
            })}
          </div>
        </InViewFade>
      </section>

      <footer className="border-t hairline bg-surface-muted/50 py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-8">
          <BrandLogo size="sm" />
          <div className="flex flex-wrap items-center gap-5 text-xs text-navy-secondary">
            <Link to="/opportunities" className="hover:text-navy">
              <Briefcase className="mr-1 inline h-3.5 w-3.5" />
              Opportunities
            </Link>
            <Link to="/companies" className="hover:text-navy">
              <Building2 className="mr-1 inline h-3.5 w-3.5" />
              Companies
            </Link>
            <Link to="/login" className="hover:text-navy">
              <Target className="mr-1 inline h-3.5 w-3.5" />
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
