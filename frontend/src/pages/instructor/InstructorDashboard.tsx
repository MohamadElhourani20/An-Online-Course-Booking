import { BookOpen, CheckCircle2, Clock, Users } from 'lucide-react'
import { Link } from 'react-router'
import { instructorApi } from '../../api/services'
import { CourseStatusBadge } from '../../components/course/CourseBits'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Card, CardHeader, PageHeader, StatCard } from '../../components/ui/Layout'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDate, timeAgo } from '../../lib/utils'

export default function InstructorDashboard() {
  useDocumentTitle('Instructor dashboard')
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => instructorApi.dashboard(), [])

  if (error) return <ErrorState message={error.message} onRetry={reload} />

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name.split(' ')[0] ?? ''}`}
        description="Track your courses and enrolled students."
        actions={<ButtonLink to="/instructor/courses/new">Create a course</ButtonLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading || !data ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <StatCard
              label="My courses"
              value={data.stats.total_courses}
              icon={<BookOpen className="size-5" />}
            />
            <StatCard
              label="Published"
              value={data.stats.published_courses}
              icon={<CheckCircle2 className="size-5" />}
              tone="teal"
            />
            <StatCard
              label="Pending approval"
              value={data.stats.pending_courses}
              icon={<Clock className="size-5" />}
              tone="yellow"
            />
            <StatCard
              label="Enrolled students"
              value={data.stats.enrolled_students}
              icon={<Users className="size-5" />}
              hint={`${data.stats.draft_courses} draft · ${data.stats.rejected_courses} rejected`}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="My courses"
            action={
              <Link
                to="/instructor/courses"
                className="text-sm font-semibold text-navy-700 hover:underline"
              >
                Manage
              </Link>
            }
          />
          {loading || !data ? (
            <div className="p-4">
              <Skeleton className="h-16" />
            </div>
          ) : data.courses.length === 0 ? (
            <EmptyState
              title="No courses yet"
              action={
                <ButtonLink to="/instructor/courses/new">Create your first course</ButtonLink>
              }
            />
          ) : (
            <ul className="divide-y divide-navy-100">
              {data.courses.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-navy-900">{c.title}</p>
                    <p className="text-xs text-slate-500">
                      {c.seats_taken}/{c.capacity} seats · starts {formatDate(c.start_date)}
                    </p>
                  </div>
                  <CourseStatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Recent bookings" />
          {loading || !data ? (
            <div className="p-4">
              <Skeleton className="h-16" />
            </div>
          ) : data.recent_bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="New bookings on your courses will show up here."
            />
          ) : (
            <ul className="divide-y divide-navy-100">
              {data.recent_bookings.map((b) => (
                <li key={b.id} className="p-4 text-sm">
                  <p className="font-medium text-navy-900">{b.student?.name}</p>
                  <p className="text-slate-600">{b.course?.title}</p>
                  <p className="text-xs text-slate-500">{timeAgo(b.booked_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
