import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { instructorApi } from '../../api/services'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Select } from '../../components/ui/Form'
import { Badge, Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { Pagination } from '../../components/ui/Pagination'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDateTime } from '../../lib/utils'

export default function CourseStudents() {
  const { id = '' } = useParams()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('confirmed')
  const { data, loading, error, reload } = useAsync(
    () => instructorApi.students(Number(id), { page, status }),
    [id, page, status],
  )
  useDocumentTitle(data ? `Students – ${data.course.title}` : 'Students')

  return (
    <div>
      <Link
        to="/instructor/courses"
        className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden /> My courses
      </Link>
      <PageHeader
        title={data ? data.course.title : 'Enrolled students'}
        description={
          data ? `${data.course.seats_taken} of ${data.course.capacity} seats taken` : undefined
        }
      />
      <Card>
        <div className="border-b border-navy-100 p-4">
          <Select
            label="Show"
            className="max-w-xs"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="confirmed">Enrolled students</option>
            <option value="cancelled">Cancelled bookings</option>
            <option value="all">Everything</option>
          </Select>
        </div>
        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState
            message={
              error.status === 403
                ? 'You can only see the students of your own courses.'
                : error.message
            }
            onRetry={reload}
          />
        ) : data && data.data.length > 0 ? (
          <>
            <TableWrap>
              <table className="w-full">
                <thead className="bg-navy-50">
                  <tr>
                    <th className={th}>Student</th>
                    <th className={th}>Email</th>
                    <th className={th}>Reference</th>
                    <th className={th}>Booked</th>
                    <th className={th}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.data.map((b) => (
                    <tr key={b.id}>
                      <td className={td}>{b.student?.name}</td>
                      <td className={td}>{b.student?.email}</td>
                      <td className={td}>{b.reference}</td>
                      <td className={td}>{formatDateTime(b.booked_at)}</td>
                      <td className={td}>
                        <Badge tone={b.status === 'confirmed' ? 'green' : 'gray'}>{b.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        ) : (
          <EmptyState
            title="No students yet"
            description="Students will appear here once they book this course."
          />
        )}
      </Card>
    </div>
  )
}
