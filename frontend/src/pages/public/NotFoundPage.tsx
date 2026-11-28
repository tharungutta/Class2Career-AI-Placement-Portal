import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Briefcase, Compass } from 'lucide-react'
import { dashboardPathForRole, useAuth } from '@/context/AuthContext'
import { BlurText } from '@/components/ui/BlurText'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { ShimmerButton } from '@/components/ui/ShimmerButton'
import { SpotlightCard } from '@/components/ui/SpotlightCard'
import { SubtleHeroGrid } from '@/components/ui/SubtleHeroGrid'

export function NotFoundPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const homePath = user ? dashboardPathForRole(user.role) : '/'
  const homeLabel = user ? 'Go to dashboard' : 'Back to home'

  return (
    <SubtleHeroGrid>
      <div className="flex min-h-screen flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-lg text-center">
          <div className="flex justify-center">
            <Link to={homePath} className="focus-ring inline-flex items-center rounded-2xl px-2 py-1">
              <BrandLogo size="md" />
            </Link>
          </div>

          <SpotlightCard className="mt-6 rounded-3xl p-8 sm:p-10">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-saffron-border bg-saffron-soft px-3.5 py-1 text-xs font-medium text-saffron-deep">
              <Compass className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden="true" />
              Page Not Found
            </div>

            <p
              aria-hidden="true"
              className="mt-5 font-mono text-6xl font-bold tracking-tight text-[#5C0645] sm:text-7xl"
            >
              404
            </p>

            <BlurText
              as="h1"
              text="This career trail isn't on our map"
              className="mt-3 justify-center text-2xl font-medium tracking-tight text-navy"
            />

            <p className="mt-3 text-sm leading-relaxed text-navy-secondary">
              No route matches{' '}
              <code className="rounded-md border hairline bg-surface-canvas px-1.5 py-0.5 font-mono text-xs text-navy">
                {location.pathname}
              </code>
              . It may have been moved or typed incorrectly.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <ShimmerButton
                type="button"
                onClick={() => navigate(homePath)}
                className="h-10 rounded-full px-5 text-sm"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
                {homeLabel}
              </ShimmerButton>

              <Link
                to="/opportunities"
                className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full border hairline bg-surface-canvas px-5 text-sm font-medium text-navy transition-colors hover:border-teal/40 hover:bg-teal-soft/50 hover:text-teal"
              >
                <Briefcase className="h-4 w-4" strokeWidth={1.6} />
                Browse opportunities
              </Link>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </SubtleHeroGrid>
  )
}
