import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../../api/client'
import { studentApi } from '../../api/services'
import type { Booking } from '../../api/types'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Select } from '../../components/ui/Form'
import { Badge, Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ReasonDialog } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDate, formatDateTime } from '../../lib/utils'

export default function StudentBookings() {
  useDocumentTitle('My bookings')
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [target, setTarget] = useState<Booking | null>(null)
  const { data, loading, error, reload } = useAsync(
    () => studentApi.bookings({ page, status }),
    [page, status],
  )

  async function cancel(reason: string) {
    if (!target) return
    try {
      await studentApi.cancel(target.id, reason || undefined)
      toast.success('Your booking has been cancelled.')
      setTarget(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
      setTarget(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="My bookings"
        description="Your complete booking history."
        actions={<ButtonLink to="/courses">Book another course</ButtonLink>}
      />
      <Card>
        <div className="border-b border-navy-100 p-4">
          <Select
            label="Status"
            className="max-w-xs"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All bookings</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>

        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : data && data.data.length > 0 ? (
          <>
            <TableWrap>
              <table className="w-full">
                <thead className="bg-navy-50">
                  <tr>
                    <th className={th}>Reference</th>
                    <th className={th}>Course</th>
                    <th className={th}>Starts</th>
                    <th className={th}>Booked</th>
                    <th className={th}>Status</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.data.map((b) => (
                    <tr key={b.id}>
                      <td className={td}>{b.reference}</td>
                      <td className={td}>
                        <Link
                          to={`/courses/${b.course?.slug}`}
                          className="font-medium text-navy-900 hover:underline"
                        >
                          {b.course?.title}
                        </Link>
                      </td>
                      <td className={td}>{formatDate(b.course?.start_date)}</td>
                      <td className={td}>{formatDateTime(b.booked_at)}</td>
                      <td className={td}>
                        <Badge tone={b.status === 'confirmed' ? 'green' : 'gray'}>{b.status}</Badge>
                      </td>
                      <td className={td}>
                        {b.can_cancel ? (
                          <Button variant="outline" size="sm" onClick={() => setTarget(b)}>
                            Cancel
                          </Button>
                        ) : b.status === 'confirmed' ? (
                          <span className="text-xs text-slate-500">Cancellation closed</span>
                        ) : null}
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
            title="No bookings yet"
            description="When you book a course it will appear here."
            action={<ButtonLink to="/courses">Browse courses</ButtonLink>}
          />
        )}
      </Card>

      <ReasonDialog
        open={target !== null}
        title="Cancel booking"
        label="Reason (optional)"
        confirmLabel="Cancel booking"
        danger
        onSubmit={cancel}
        onClose={() => setTarget(null)}
      />
    </div>
  )
}
