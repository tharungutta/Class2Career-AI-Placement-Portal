import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Circle, Compass, Menu, ShieldCheck, Target, Users, X } from 'lucide-react'
import { SubtleHeroGrid } from '@/components/ui/SubtleHeroGrid'
import { AnimatedCircularProgressBar } from '@/components/ui/AnimatedCircularProgressBar'
import { BlurText } from '@/components/ui/BlurText'
import { BorderBeam } from '@/components/ui/BorderBeam'
import { InViewFade } from '@/components/ui/InViewFade'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { useAuth, dashboardPathForRole } from '@/context/AuthContext'

const DEMO_SKILLS = [
  { id: 'java', name: 'Java', task: 'Build a CLI contact manager using Java 17 records and streams.' },
  { id: 'spring', name: 'Spring Boot', task: 'Create a validated REST controller with @Service and @Transactional.' },
  { id: 'mysql', name: 'MySQL', task: 'Design a 3-table schema with foreign keys and composite unique constraints.' },
  { id: 'git', name: 'Git', task: 'Create a feature branch, make atomic commits, and rebase cleanly.' },
]

export function LandingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [selectedDemoSkills, setSelectedDemoSkills] = useState<string[]>(['java', 'mysql'])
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
      <header className="sticky top-0 z-30 border-b hairline bg-surface-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link to="/" className="focus-ring flex items-center gap-2.5 whitespace-nowrap rounded-lg px-1 py-1 text-base font-medium text-navy">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy via-navy to-teal text-white shadow-sm ring-1 ring-saffron/30">
              <Compass className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <span>PlacementPath</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-5 sm:flex">
            <Link
              to="/opportunities"
              className="focus-ring whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm text-navy-secondary transition-colors hover:text-navy"
            >
              Opportunities
            </Link>
            <Link
              to="/companies"
              className="focus-ring whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm text-navy-secondary transition-colors hover:text-navy"
            >
              Companies
            </Link>
            {user ? (
              <Link
                to={dashboardPathForRole(user.role)}
                className="focus-ring inline-flex h-9 items-center whitespace-nowrap rounded-xl bg-teal px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-hover"
              >
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="focus-ring whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium text-navy transition-colors hover:text-teal"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="focus-ring inline-flex h-9 items-center whitespace-nowrap rounded-xl bg-navy px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-navy/90"
                >
                  Register
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:hidden">
            <Link
              to={user ? dashboardPathForRole(user.role) : '/login'}
              className="focus-ring inline-flex h-9 items-center whitespace-nowrap rounded-xl bg-teal px-3 text-sm font-medium text-white"
            >
              {user ? 'Workspace' : 'Sign in'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-xl border hairline bg-surface-card text-navy"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" strokeWidth={1.5} /> : <Menu className="h-4 w-4" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t hairline bg-surface-card px-4 py-3 sm:hidden">
            <div className="flex flex-col gap-1">
              <Link
                to="/opportunities"
                onClick={() => setMobileMenuOpen(false)}
                className="focus-ring rounded-lg px-3 py-2 text-sm text-navy hover:bg-surface-muted"
              >
                Opportunities
              </Link>
              <Link
                to="/companies"
                onClick={() => setMobileMenuOpen(false)}
                className="focus-ring rounded-lg px-3 py-2 text-sm text-navy hover:bg-surface-muted"
              >
                Companies
              </Link>
              {!user && (
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="focus-ring rounded-lg px-3 py-2 text-sm font-medium text-teal hover:bg-surface-muted"
                >
                  Register account
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <SubtleHeroGrid>
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center rounded-lg border border-saffron-border bg-saffron-soft px-3 py-1 text-xs font-medium text-saffron-deep">
                Campus placement and skill-gap tracker
              </span>
              <BlurText
                text="Know which skills qualify you before you apply"
                className="mt-4 text-4xl font-medium tracking-tight text-navy sm:text-5xl sm:leading-[1.08]"
              />
              <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-secondary sm:text-lg">
                PlacementPath pairs transparent campus hiring with live skill-match scoring, separate academic eligibility checks, and practice roadmaps backed by curated study tasks.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <ShimmerButton
                  type="button"
                  onClick={() => navigate('/opportunities')}
                  className="h-11 px-5"
                >
                  Browse opportunities
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </ShimmerButton>
                {user ? (
                  <Link
                    to={dashboardPathForRole(user.role)}
                    className="focus-ring inline-flex h-11 items-center rounded-xl border hairline bg-surface-card px-5 text-sm font-medium text-navy shadow-sm transition-colors hover:border-saffron/40 hover:bg-surface-muted"
                  >
                    Go to dashboard
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="focus-ring inline-flex h-11 items-center rounded-xl border hairline bg-surface-card px-5 text-sm font-medium text-navy shadow-sm transition-colors hover:border-saffron/40 hover:bg-surface-muted"
                  >
                    Sign in to track progress
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <InViewFade>
                <SpotlightCard className="relative p-6">
                  <BorderBeam duration={10} />
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
                    <div>
                      <span className="inline-block rounded-md border border-saffron-border bg-saffron-soft px-2 py-0.5 text-xs font-medium text-saffron-deep">
                        Illustrative example
                      </span>
                      <h2 className="mt-1.5 text-lg font-medium text-navy">
                        Java Developer Internship
                      </h2>
                      <p className="text-xs text-navy-muted">
                        Northstar Systems · Bengaluru · Requires Java, Spring Boot, MySQL, Git
                      </p>
                    </div>
                    <span className="rounded-lg border border-teal-border bg-teal-soft px-2.5 py-1 text-xs font-medium text-teal">
                      Eligible · CGPA 8.45
                    </span>
                  </div>

                  <div className="mt-5 grid items-center gap-6 sm:grid-cols-12">
                    <div className="flex flex-col items-center sm:col-span-5">
                      <AnimatedCircularProgressBar
                        value={matchPercentage}
                        matchedCount={matchedCount}
                        requiredCount={DEMO_SKILLS.length}
                      />
                      <p className="mt-2 text-center text-xs text-navy-muted">
                        Toggle skills below to preview live score updates
                      </p>
                    </div>

                    <div className="space-y-3 sm:col-span-7">
                      <div>
                        <p className="text-xs font-medium text-navy-secondary">
                          Simulated profile skills
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {DEMO_SKILLS.map((skill) => {
                            const active = selectedDemoSkills.includes(skill.id)
                            return (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => toggleDemoSkill(skill.id)}
                                aria-pressed={active}
                                className={`focus-ring inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                                  active
                                    ? 'border-teal bg-teal-soft text-teal'
                                    : 'hairline bg-surface-canvas text-navy-secondary hover:border-saffron/40 hover:bg-surface-muted'
                                }`}
                              >
                                {active ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                ) : (
                                  <Circle className="h-3.5 w-3.5" strokeWidth={1.5} />
                                )}
                                {skill.name}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div className="rounded-xl border hairline bg-surface-canvas p-3.5">
                        <p className="text-xs font-medium text-navy">
                          Missing-skill learning roadmap
                        </p>
                        {missingDemoSkills.length === 0 ? (
                          <p className="mt-1.5 text-xs text-teal">
                            All four required skills are present in this example profile.
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-2">
                            {missingDemoSkills.map((item) => (
                              <li key={item.id} className="text-xs text-navy-secondary">
                                <span className="font-medium text-navy">{item.name}:</span>{' '}
                                {item.task}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              </InViewFade>
            </div>
          </div>
        </section>
      </SubtleHeroGrid>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-medium tracking-tight text-navy">
            One portal across students, recruiters, and placement cells
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-navy-secondary">
            Every calculation, eligibility rule, application transition, and roadmap task is persisted in MySQL and enforced by role-scoped APIs.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <InViewFade delay={0.04}>
            <SpotlightCard className="h-full p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-border bg-teal-soft text-teal">
                <Target className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <h3 className="mt-4 text-base font-medium text-navy">Students</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-secondary">
                Upload your photo and resume, maintain catalog skills, inspect skill-match scores separately from eligibility criteria, and follow timestamped application timelines.
              </p>
            </SpotlightCard>
          </InViewFade>

          <InViewFade delay={0.08}>
            <SpotlightCard className="h-full p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-saffron-border bg-saffron-soft text-saffron-deep">
                <Users className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <h3 className="mt-4 text-base font-medium text-navy">Recruiters</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-secondary">
                Publish internships and full-time roles, define academic eligibility rules, schedule campus drives, and shortlist or select candidates with audit history.
              </p>
            </SpotlightCard>
          </InViewFade>

          <InViewFade delay={0.12}>
            <SpotlightCard className="h-full p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-border bg-teal-soft text-teal">
                <ShieldCheck className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <h3 className="mt-4 text-base font-medium text-navy">Placement officers</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-secondary">
                Monitor live openings, application pipeline totals, partner companies, upcoming drives, and the most common missing skills across published roles.
              </p>
            </SpotlightCard>
          </InViewFade>
        </div>
      </section>
    </div>
  )
}
