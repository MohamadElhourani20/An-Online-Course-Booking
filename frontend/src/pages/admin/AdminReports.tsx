import { useState } from 'react'
import { adminApi } from '../../api/services'
import { BarChart, HorizontalBars } from '../../components/ui/BarChart'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { Select } from '../../components/ui/Form'
import {
  Card,
  CardHeader,
  PageHeader,
  StatCard,
  TableWrap,
  td,
  th,
} from '../../components/ui/Layout'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { humanize } from '../../lib/utils'

export default function AdminReports() {
  useDocumentTitle('Reports')
  const [months, setMonths] = useState(6)
  const { data, loading, error, reload } = useAsync(() => adminApi.reports(months), [months])

  if (error) return <ErrorState message={error.message} onRetry={reload} />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Figures calculated from the database."
        actions={
          <Select
            label="Period"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="w-44"
          >
            <option value={3}>Last 3 months</option>
            <option value={6}>Last 6 months</option>
            <option value={12}>Last 12 months</option>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading || !data ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <StatCard label="Total bookings" value={data.totals.total_bookings} />
            <StatCard label="Active bookings" value={data.totals.active_bookings} tone="teal" />
            <StatCard
              label="Cancelled bookings"
              value={data.totals.cancelled_bookings}
              tone="red"
            />
            <StatCard
              label="Newsletter subscribers"
              value={data.totals.newsletter_subscribers}
              tone="yellow"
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
                data={data.bookings_per_month.map((p) => ({ label: p.label, value: p.total }))}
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
                data={data.users_per_month.map((p) => ({ label: p.label, value: p.total }))}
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
              <HorizontalBars
                data={data.courses_by_category.map((c) => ({ label: c.name, value: c.total }))}
              />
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
                data={data.courses_by_status.map((c) => ({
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
          <CardHeader title="Most popular courses" />
          {!data ? (
            <div className="p-4">
              <Skeleton className="h-24" />
            </div>
          ) : data.top_courses.length === 0 ? (
            <EmptyState title="No data yet" />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="bg-navy-50">
                  <tr>
                    <th className={th}>Course</th>
                    <th className={th}>Enrolled</th>
                    <th className={th}>Fill rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.top_courses.map((c) => (
                    <tr key={c.id}>
                      <td className={td}>{c.title}</td>
                      <td className={td}>
                        {c.enrolled}/{c.capacity}
                      </td>
                      <td className={td}>{c.fill_rate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
        <Card>
          <CardHeader title="Top instructors" />
          {!data ? (
            <div className="p-4">
              <Skeleton className="h-24" />
            </div>
          ) : data.top_instructors.length === 0 ? (
            <EmptyState title="No data yet" />
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="bg-navy-50">
                  <tr>
                    <th className={th}>Instructor</th>
                    <th className={th}>Courses</th>
                    <th className={th}>Students</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.top_instructors.map((i) => (
                    <tr key={i.id}>
                      <td className={td}>{i.name}</td>
                      <td className={td}>{i.courses}</td>
                      <td className={td}>{i.students}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      </div>
    </div>
  )
}
