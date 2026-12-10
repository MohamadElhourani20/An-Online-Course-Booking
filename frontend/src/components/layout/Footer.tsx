import { Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { Brand } from './Brand'

export function Footer() {
  return (
    <footer className="bg-navy-900 text-navy-100">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="space-y-4 md:col-span-2">
          <Brand light />
          <p className="max-w-sm text-sm text-navy-200">
            An online course booking and management platform: browse courses, book your seat and
            track your learning in one place.
          </p>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-accent-500" aria-hidden />
              Demo address – 100 Example Street, Sample City
            </li>
            <li className="flex items-center gap-2">
              <Mail className="size-4 shrink-0 text-accent-500" aria-hidden />
              support@example.com
            </li>
            <li className="flex items-center gap-2">
              <Phone className="size-4 shrink-0 text-accent-500" aria-hidden />
              +1 555 010 0000 (demo)
            </li>
          </ul>
        </div>

        <nav aria-label="Platform">
          <h2 className="mb-3 text-sm font-semibold text-white">Platform</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link className="hover:text-white hover:underline" to="/courses">
                All courses
              </Link>
            </li>
            <li>
              <Link className="hover:text-white hover:underline" to="/about">
                About us
              </Link>
            </li>
            <li>
              <Link className="hover:text-white hover:underline" to="/register">
                Create an account
              </Link>
            </li>
            <li>
              <Link className="hover:text-white hover:underline" to="/login">
                Log in
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Learn">
          <h2 className="mb-3 text-sm font-semibold text-white">Learn</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link className="hover:text-white hover:underline" to="/courses?availability=open">
                Open for booking
              </Link>
            </li>
            <li>
              <Link className="hover:text-white hover:underline" to="/courses?level=beginner">
                Beginner courses
              </Link>
            </li>
            <li>
              <Link className="hover:text-white hover:underline" to="/courses?sort=newest">
                Newest courses
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-navy-700">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-navy-300 sm:px-6">
          © {new Date().getFullYear()} For Education · Graduation project demo – all names and data
          are fictional.
        </p>
      </div>
    </footer>
  )
}
