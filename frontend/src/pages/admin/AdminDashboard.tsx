import { BookOpen, CalendarCheck, ClipboardCheck, Users } from 'lucide-react'
import { Link } from 'react-router'
import { adminApi } from '../../api/services'
import { BarChart, HorizontalBars } from '../../components/ui/BarChart'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Card, CardHeader, PageHeader, StatCard } from '../../components/ui/Layout'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { humanize, timeAgo } from '../../lib/utils'

export default function AdminDashboard() {
  useDocumentTitle('Admin dashboard')
  const { data, loading, error, reload } = useAsync(() => adminApi.dashboard(), [])

  if (error) return <ErrorState message={error.message} onRetry={reload} />

  const t = data?.totals

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administration"
        description="Platform overview based on live database figures."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading || !t ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <StatCard
              label="Users"
              value={t.total_users}
              icon={<Users className="size-5" />}
              hint={`${t.total_students} students · ${t.total_instructors} instructors`}
            />
            <StatCard
              label="Courses"
              value={t.total_courses}
              icon={<BookOpen className="size-5" />}
              tone="teal"
              hint={`${t.published_courses} published`}
            />
            <StatCard
              label="Active bookings"
              value={t.active_bookings}
              icon={<CalendarCheck className="size-5" />}
              tone="yellow"
              hint={`${t.cancelled_bookings} cancelled`}
            />
            <StatCard
              label="Pending approvals"
              value={t.pending_approvals}
              icon={<ClipboardCheck className="size-5" />}
              tone={t.pending_approvals ? 'red' : 'navy'}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Bookings per month" />
          <div className="p-5">
            {data ? (
              <BarChart
                title="Bookings per month"
                data={data.charts.bookings_per_month.map((p) => ({
                  label: p.label,
                  value: p.total,
                }))}
              />
            ) : (
              <Skeleton className="h-48" />
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="New users per month" />
          <div className="p-5">
            {data ? (
              <BarChart
                title="New users per month"
                tone="teal"
                data={data.charts.users_per_month.map((p) => ({ label: p.label, value: p.total }))}
              />
            ) : (
              <Skeleton className="h-48" />
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Courses by category" />
          <div className="p-5">
            {data ? (
              data.charts.courses_by_category.length ? (
                <HorizontalBars
                  data={data.charts.courses_by_category.map((c) => ({
                    label: c.name,
                    value: c.total,
                  }))}
                />
              ) : (
                <p className="text-sm text-slate-600">No data yet.</p>
              )
            ) : (
              <Skeleton className="h-48" />
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Courses by status" />
          <div className="p-5">
            {data ? (
              <HorizontalBars
                tone="navy"
                data={data.charts.courses_by_status.map((c) => ({
                  label: humanize(c.status),
                  value: c.total,
                }))}
              />
            ) : (
              <Skeleton className="h-48" />
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Waiting for approval"
            action={
              <Link
                to="/admin/courses?status=pending"
                className="text-sm font-semibold text-navy-700 hover:underline"
              >
                Review
              </Link>
            }
          />
          {!data ? (
            <div className="p-4">
              <Skeleton className="h-16" />
            </div>
          ) : data.pending_courses.length === 0 ? (
            <EmptyState
              title="Nothing to review"
              description="All submitted courses have been handled."
            />
          ) : (
            <ul className="divide-y divide-navy-100">
              {data.pending_courses.map((c) => (
                <li key={c.id} className="p-4 text-sm">
                  <p className="font-medium text-navy-900">{c.title}</p>
                  <p className="text-slate-600">
                    by {c.instructor ?? 'unknown'} · {timeAgo(c.submitted_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader
            title="Recent activity"
            action={
              <Link
                to="/admin/activity"
                className="text-sm font-semibold text-navy-700 hover:underline"
              >
                All activity
              </Link>
            }
          />
          {!data ? (
            <div className="p-4">
              <Skeleton className="h-16" />
            </div>
          ) : data.recent_activity.length === 0 ? (
            <EmptyState title="No activity yet" />
          ) : (
            <ul className="divide-y divide-navy-100">
              {data.recent_activity.map((a) => (
                <li key={a.id} className="p-4 text-sm">
                  <p className="text-navy-900">{a.description}</p>
                  <p className="text-xs text-slate-500">{timeAgo(a.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
