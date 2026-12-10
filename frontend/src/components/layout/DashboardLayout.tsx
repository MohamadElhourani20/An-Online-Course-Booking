import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  Globe,
  GraduationCap,
  Home,
  LayoutDashboard,
  Languages,
  LogOut,
  Mail,
  Menu,
  ScrollText,
  Tags,
  User as UserIcon,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import type { Role } from '../../api/types'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { cn, initials } from '../../lib/utils'
import { Brand } from './Brand'
import { NotificationBell } from './NotificationBell'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const navByRole: Record<Role, NavItem[]> = {
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/bookings', label: 'My bookings', icon: CalendarCheck },
    { to: '/courses', label: 'Browse courses', icon: BookOpen },
  ],
  instructor: [
    { to: '/instructor', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/instructor/courses', label: 'My courses', icon: BookOpen },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/courses', label: 'Courses', icon: GraduationCap },
    { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
    { to: '/admin/categories', label: 'Categories', icon: Tags },
    { to: '/admin/languages', label: 'Languages', icon: Languages },
    { to: '/admin/newsletter', label: 'Newsletter', icon: Mail },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/activity', label: 'Activity log', icon: ScrollText },
  ],
}

const common: NavItem[] = [
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'My profile', icon: UserIcon },
]

const roleLabel: Record<Role, string> = {
  student: 'Student',
  instructor: 'Instructor',
  admin: 'Administrator',
}

function SidebarLink({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          isActive ? 'bg-accent-500 text-navy-900' : 'text-navy-100 hover:bg-navy-800',
        )
      }
    >
      <item.icon className="size-4.5 shrink-0" aria-hidden />
      {item.label}
    </NavLink>
  )
}

/** Shell of every dashboard (student / instructor / admin): sidebar + top bar. */
export function DashboardLayout() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  if (!user) return null

  async function handleLogout() {
    // leave the protected page first, otherwise the route guard would redirect to the login page
    await navigate('/', { flushSync: true })
    await logout()
    toast.success('You have been logged out.')
  }

  const close = () => setOpen(false)

  const sidebar = (
    <div className="flex h-full flex-col gap-6 bg-navy-900 p-4">
      <Brand light />
      <nav aria-label={`${roleLabel[user.role]} menu`} className="flex flex-1 flex-col gap-1">
        {navByRole[user.role].map((item) => (
          <SidebarLink key={item.to} item={item} onClick={close} />
        ))}
        <hr className="my-3 border-navy-700" />
        {common.map((item) => (
          <SidebarLink key={item.to} item={item} onClick={close} />
        ))}
        <SidebarLink
          item={{ to: '/', label: 'Public website', icon: Home, end: true }}
          onClick={close}
        />
      </nav>
      <button
        type="button"
        onClick={handleLogout}
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-navy-100 hover:bg-navy-800"
      >
        <LogOut className="size-4.5" aria-hidden /> Log out
      </button>
    </div>
  )

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:p-2"
      >
        Skip to main content
      </a>

      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/60"
            aria-label="Close menu"
            onClick={close}
          />
          <div className="relative h-full w-64 max-w-[85vw]">
            {sidebar}
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="absolute top-3 right-3 rounded p-1 text-white hover:bg-navy-800"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-navy-100 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg p-2 hover:bg-navy-50 lg:hidden"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu className="size-6" aria-hidden />
            </button>
            <span className="hidden items-center gap-1.5 text-sm text-slate-600 sm:flex">
              <Globe className="size-4" aria-hidden /> {roleLabel[user.role]} area
            </span>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="flex size-9 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white"
              >
                {initials(user.name)}
              </span>
              <div className="hidden text-sm leading-tight sm:block">
                <p className="font-semibold text-navy-900">{user.name}</p>
                <p className="text-xs text-slate-500">{roleLabel[user.role]}</p>
              </div>
            </div>
          </div>
        </header>

        <main id="main" className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
