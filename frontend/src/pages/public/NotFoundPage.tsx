import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Briefcase, Compass } from 'lucide-react'
import { dashboardPathForRole, useAuth } from '@/context/AuthContext'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { InteractiveDotCanvas } from '@/components/ui/AceternityPrimitives'

export function NotFoundPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const homePath = user ? dashboardPathForRole(user.role) : '/'
  const homeLabel = user ? 'Go to workspace' : 'Back to home'

  return (
    <InteractiveDotCanvas className="flex min-h-screen flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-lg text-center">
        <div className="flex justify-center">
          <Link to={homePath} className="focus-ring rounded-lg p-1">
            <BrandLogo size="md" />
          </Link>
        </div>

        <div className="panel-elevated mt-6 rounded-2xl p-8 sm:p-10">
          <div className="mx-auto inline-flex items-center gap-2 rounded-md border border-cobalt-border bg-cobalt-soft px-3 py-1 font-mono text-xs font-medium text-cobalt">
            <Compass className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            404 · Route not found
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink">
            This career route does not exist
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            No page matches{' '}
            <code className="rounded border hairline bg-paper-muted px-1.5 py-0.5 font-mono text-xs text-ink">
              {location.pathname}
            </code>
            .
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(homePath)}
              className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-cobalt px-5 text-sm font-medium text-white hover:bg-cobalt-hover"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
              {homeLabel}
            </button>

            <Link
              to="/opportunities"
              className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg border hairline bg-paper px-4 text-sm font-medium text-ink hover:bg-paper-muted"
            >
              <Briefcase className="h-4 w-4 text-ink-secondary" strokeWidth={1.6} />
              Browse opportunities
            </Link>
          </div>
        </div>
      </div>
    </InteractiveDotCanvas>
  )
}
