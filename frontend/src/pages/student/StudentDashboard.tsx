import { Ban, CalendarCheck, CheckCircle2, Clock } from 'lucide-react'
import { Link } from 'react-router'
import { studentApi } from '../../api/services'
import { EnrollmentBadge } from '../../components/course/CourseBits'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Badge, Card, CardHeader, PageHeader, StatCard } from '../../components/ui/Layout'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDate, timeAgo } from '../../lib/utils'

export default function StudentDashboard() {
  useDocumentTitle('Student dashboard')
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => studentApi.dashboard(), [])

  if (error) return <ErrorState message={error.message} onRetry={reload} />

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name.split(' ')[0] ?? ''}`}
        description="Your courses and bookings at a glance."
        actions={<ButtonLink to="/courses">Find a course</ButtonLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading || !data ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <StatCard
              label="Active bookings"
              value={data.stats.active_bookings}
              icon={<CalendarCheck className="size-5" />}
            />
            <StatCard
              label="Upcoming courses"
              value={data.stats.upcoming_courses}
              icon={<Clock className="size-5" />}
              tone="yellow"
            />
            <StatCard
              label="Completed courses"
              value={data.stats.completed_courses}
              icon={<CheckCircle2 className="size-5" />}
              tone="teal"
            />
            <StatCard
              label="Cancelled"
              value={data.stats.cancelled_bookings}
              icon={<Ban className="size-5" />}
              tone="red"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Upcoming courses"
            action={
              <Link
                to="/student/bookings"
                className="text-sm font-semibold text-navy-700 hover:underline"
              >
                All bookings
              </Link>
            }
          />
          {loading || !data ? (
            <div className="p-4">
              <Skeleton className="h-16" />
            </div>
          ) : data.upcoming.length === 0 ? (
            <EmptyState
              title="No upcoming courses"
              description="Book your first course to see it here."
              action={<ButtonLink to="/courses">Browse courses</ButtonLink>}
            />
          ) : (
            <ul className="divide-y divide-navy-100">
              {data.upcoming.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <Link
                      to={`/courses/${b.course?.slug}`}
                      className="font-semibold text-navy-900 hover:underline"
                    >
                      {b.course?.title}
                    </Link>
                    <p className="text-sm text-slate-600">
                      Starts {formatDate(b.course?.start_date)} · Ref. {b.reference}
                    </p>
                  </div>
                  {b.course && <EnrollmentBadge status={b.course.enrollment_status} />}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title={`Notifications${data?.unread_notifications ? ` (${data.unread_notifications})` : ''}`}
            action={
              <Link
                to="/notifications"
                className="text-sm font-semibold text-navy-700 hover:underline"
              >
                View all
              </Link>
            }
          />
          {loading || !data ? (
            <div className="p-4">
              <Skeleton className="h-16" />
            </div>
          ) : data.notifications.length === 0 ? (
            <p className="p-4 text-sm text-slate-600">Nothing new.</p>
          ) : (
            <ul className="divide-y divide-navy-100">
              {data.notifications.map((n) => (
                <li key={n.id} className="p-4 text-sm">
                  <p className="font-medium text-navy-900">{n.title}</p>
                  <p className="text-slate-600">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-500">{timeAgo(n.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {data && data.history.length > 0 && (
        <Card>
          <CardHeader title="Recent history" />
          <ul className="divide-y divide-navy-100">
            {data.history.map((b) => (
              <li
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm"
              >
                <span className="font-medium text-navy-900">{b.course?.title}</span>
                <span className="flex items-center gap-2 text-slate-600">
                  {formatDate(b.booked_at)}
                  <Badge tone={b.status === 'confirmed' ? 'green' : 'gray'}>{b.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
