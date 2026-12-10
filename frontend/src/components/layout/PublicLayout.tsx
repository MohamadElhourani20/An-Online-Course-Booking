import { LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { cn, dashboardPath } from '../../lib/utils'
import { Button, ButtonLink } from '../ui/Button'
import { Brand } from './Brand'
import { Footer } from './Footer'
import { NotificationBell } from './NotificationBell'

const nav = [
  { to: '/', label: 'Home', end: true },
  { to: '/courses', label: 'Courses', end: false },
  { to: '/about', label: 'About', end: false },
]

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-navy-100 text-navy-900' : 'text-navy-800 hover:bg-navy-50',
  )

export function PublicLayout() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  async function handleLogout() {
    // leave the protected page first, otherwise the route guard would redirect to the login page
    await navigate('/', { flushSync: true })
    await logout()
    toast.success('You have been logged out.')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:p-2"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Brand />

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={navLink}>
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <NotificationBell />
                <ButtonLink to={dashboardPath[user.role]} variant="secondary" size="sm">
                  My dashboard
                </ButtonLink>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  icon={<LogOut className="size-4" />}
                >
                  Log out
                </Button>
              </>
            ) : (
              <>
                <ButtonLink to="/login" variant="ghost" size="sm">
                  Log in
                </ButtonLink>
                <ButtonLink to="/register" size="sm">
                  Sign up
                </ButtonLink>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-navy-900 hover:bg-navy-50 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
          </button>
        </div>

        {open && (
          <div id="mobile-menu" className="border-t border-navy-100 bg-white px-4 py-3 md:hidden">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {nav.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.end}
                  className={navLink}
                  onClick={() => setOpen(false)}
                >
                  {n.label}
                </NavLink>
              ))}
              {user ? (
                <>
                  <Link
                    to={dashboardPath[user.role]}
                    className={navLink({ isActive: false })}
                    onClick={() => setOpen(false)}
                  >
                    My dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={cn(navLink({ isActive: false }), 'text-left')}
                  >
                    Log out
                  </button>
                </>
              ) : (
                <div className="mt-2 flex gap-2">
                  <ButtonLink
                    to="/login"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setOpen(false)}
                  >
                    Log in
                  </ButtonLink>
                  <ButtonLink to="/register" className="flex-1" onClick={() => setOpen(false)}>
                    Sign up
                  </ButtonLink>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
