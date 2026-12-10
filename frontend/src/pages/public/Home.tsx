import { CalendarClock, GraduationCap, Search, Ticket } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { publicApi } from '../../api/services'
import hero from '../../assets/hero.png'
import { CourseCard } from '../../components/course/CourseBits'
import { ButtonLink } from '../../components/ui/Button'
import { CardGridSkeleton, EmptyState, ErrorState } from '../../components/ui/Feedback'
import { NewsletterForm } from '../../components/NewsletterForm'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDate, parseDate } from '../../lib/utils'

const steps = [
  {
    icon: Search,
    title: 'Find a course',
    text: 'Search the catalogue and filter by category, level or language.',
  },
  {
    icon: Ticket,
    title: 'Book your seat',
    text: 'Reserve a place in one click. Seats are guaranteed – never overbooked.',
  },
  {
    icon: GraduationCap,
    title: 'Learn and track',
    text: 'Follow your bookings and notifications from your own dashboard.',
  },
]

export default function Home() {
  useDocumentTitle()
  const stats = useAsync(() => publicApi.stats(), [])
  const featured = useAsync(() => publicApi.courses({ per_page: 6, sort: 'newest' }), [])
  const upcoming = useAsync(() => publicApi.courses({ per_page: 12, availability: 'open' }), [])
  const categories = useAsync(() => publicApi.categories(), [])

  // The real next course that can still be booked (replaces the fake countdown of the old page).
  const next = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return upcoming.data?.data
      .filter((c) => parseDate(c.start_date) >= today)
      .sort((a, b) => parseDate(a.start_date).getTime() - parseDate(b.start_date).getTime())[0]
  }, [upcoming.data])

  const daysLeft = next
    ? Math.max(
        0,
        Math.round(
          (parseDate(next.start_date).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000,
        ),
      )
    : null

  return (
    <>
      <section className="bg-navy-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-4xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
              Learn new skills, <span className="text-accent-500">book your seat</span> today
            </h1>
            <p className="mt-4 max-w-lg text-lg text-navy-100">
              Browse courses from experienced instructors, reserve a place in seconds and manage
              everything from one dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/courses" size="lg">
                Explore courses
              </ButtonLink>
              <ButtonLink to="/register" size="lg" variant="outline">
                Create an account
              </ButtonLink>
            </div>

            {next && daysLeft !== null && (
              <Link
                to={`/courses/${next.slug}`}
                className="mt-8 inline-flex max-w-full items-center gap-3 rounded-xl bg-navy-800 p-3 pr-5 text-sm ring-1 ring-navy-600 hover:bg-navy-700"
              >
                <CalendarClock className="size-8 shrink-0 text-accent-500" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-xs text-navy-200">Next course starts in</span>
                  <span className="block font-semibold">
                    {daysLeft === 0 ? 'today' : `${daysLeft} day${daysLeft === 1 ? '' : 's'}`} ·{' '}
                    {formatDate(next.start_date)}
                  </span>
                  <span className="block truncate text-navy-100">{next.title}</span>
                </span>
              </Link>
            )}
          </div>
          <img
            src={hero}
            alt="Illustration of an instructor presenting analytics to learners"
            width={560}
            height={420}
            className="mx-auto w-full max-w-md rounded-2xl md:max-w-none"
          />
        </div>
      </section>

      <section aria-label="Platform statistics" className="border-b border-navy-100 bg-white">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 text-center sm:px-6 md:grid-cols-4">
          {[
            ['Published courses', stats.data?.published_courses],
            ['Instructors', stats.data?.instructors],
            ['Students', stats.data?.students],
            ['Bookings made', stats.data?.bookings],
          ].map(([label, value]) => (
            <div key={label as string}>
              <dd className="text-3xl font-bold text-navy-900">{value ?? '–'}</dd>
              <dt className="text-sm text-slate-600">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="featured-title">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="featured-title" className="text-2xl font-bold">
              Newest courses
            </h2>
            <p className="text-sm text-slate-600">Freshly published and open for booking.</p>
          </div>
          <Link to="/courses" className="text-sm font-semibold text-navy-700 hover:underline">
            View all courses →
          </Link>
        </div>

        {featured.loading ? (
          <CardGridSkeleton count={3} />
        ) : featured.error ? (
          <ErrorState message={featured.error.message} onRetry={featured.reload} />
        ) : featured.data?.data.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.data.data.map((c) => (
              <div key={c.id} className="relative">
                <CourseCard course={c} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No courses yet"
            description="Please check back soon – new courses are added regularly."
          />
        )}
      </section>

      {categories.data && categories.data.length > 0 && (
        <section className="bg-white py-12" aria-labelledby="categories-title">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 id="categories-title" className="mb-6 text-2xl font-bold">
              Browse by category
            </h2>
            <ul className="flex flex-wrap gap-3">
              {categories.data.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/courses?category=${c.slug}`}
                    className="inline-flex items-center rounded-full border border-navy-200 bg-navy-50 px-4 py-2 text-sm font-medium text-navy-900 hover:border-navy-400 hover:bg-navy-100"
                  >
                    {c.name}
                    {c.courses_count !== undefined && (
                      <span className="ml-2 text-xs text-slate-500">{c.courses_count}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="how-title">
        <h2 id="how-title" className="mb-8 text-center text-2xl font-bold">
          How it works
        </h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="rounded-xl bg-white p-6 text-center shadow-sm ring-1 ring-navy-100"
            >
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-accent-100 text-navy-900">
                <s.icon className="size-6" aria-hidden />
              </div>
              <h3 className="text-lg font-semibold">
                {i + 1}. {s.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <NewsletterForm />
    </>
  )
}
