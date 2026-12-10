import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import type { Role } from '../../api/types'
import { useAuth } from '../../context/AuthContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { dashboardPath, safeRedirect } from '../../lib/utils'
import { ButtonLink } from '../ui/Button'
import { Spinner } from '../ui/Feedback'

/** Only logged-in users may continue; everybody else is sent to the login page. */
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner label="Checking your session…" className="min-h-screen" />
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }
  return <Outlet />
}

/**
 * Role guard. This is a usability layer only: every API endpoint is protected
 * again on the server (middleware + policies).
 */
export function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth()
  if (user && user.role !== role) return <Forbidden />
  return <Outlet />
}

export function Forbidden() {
  const { user } = useAuth()
  useDocumentTitle('Access denied')
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-5xl font-bold text-navy-300">403</p>
      <h1 className="mt-2 text-2xl font-bold">You do not have access to this page</h1>
      <p className="mt-2 text-slate-600">This area is reserved for another type of account.</p>
      <ButtonLink to={user ? dashboardPath[user.role] : '/'} className="mt-6">
        Go to my dashboard
      </ButtonLink>
    </div>
  )
}

/** Logged-in users do not need the login / register forms. */
export function GuestOnly() {
  const { user, loading } = useAuth()
  const [params] = useSearchParams()
  if (loading) return <Spinner label="Loading…" className="min-h-[50vh]" />
  // after logging in, go back to the page that required the login (same-site paths only)
  if (user)
    return (
      <Navigate to={safeRedirect(params.get('redirect')) ?? dashboardPath[user.role]} replace />
    )
  return <Outlet />
}
