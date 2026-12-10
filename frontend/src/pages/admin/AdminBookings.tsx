import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { adminApi } from '../../api/services'
import type { Booking } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Input, Select } from '../../components/ui/Form'
import { Badge, Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ReasonDialog } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDateTime } from '../../lib/utils'

export default function AdminBookings() {
  useDocumentTitle('Bookings')
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search)
  const [target, setTarget] = useState<Booking | null>(null)

  const { data, loading, error, reload } = useAsync(
    () => adminApi.bookings({ page, status, search: debounced }),
    [page, status, debounced],
  )

  async function cancel(reason: string) {
    if (!target) return
    try {
      await adminApi.cancelBooking(target.id, reason || undefined)
      toast.success('Booking cancelled and the student notified.')
      setTarget(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
      setTarget(null)
    }
  }

  return (
    <div>
      <PageHeader title="Bookings" description="All bookings made on the platform." />
      <Card>
        <div className="grid gap-4 border-b border-navy-100 p-4 sm:grid-cols-2">
          <Input
            label="Search"
            type="search"
            placeholder="Reference, student or course…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
          <Select
            label="Status"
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
                    <th className={th}>Student</th>
                    <th className={th}>Course</th>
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
                        <p className="font-medium text-navy-900">{b.student?.name}</p>
                        <p className="text-xs text-slate-500">{b.student?.email}</p>
                      </td>
                      <td className={td}>{b.course?.title}</td>
                      <td className={td}>{formatDateTime(b.booked_at)}</td>
                      <td className={td}>
                        <Badge tone={b.status === 'confirmed' ? 'green' : 'gray'}>{b.status}</Badge>
                      </td>
                      <td className={td}>
                        {b.status === 'confirmed' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setTarget(b)}
                            aria-label={`Cancel booking ${b.reference}`}
                          >
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        ) : (
          <EmptyState title="No bookings found" description="Try different filters." />
        )}
      </Card>

      <ReasonDialog
        open={target !== null}
        title={`Cancel booking ${target?.reference ?? ''}`}
        label="Reason (shown to the student)"
        confirmLabel="Cancel booking"
        danger
        onSubmit={cancel}
        onClose={() => setTarget(null)}
      />
    </div>
  )
}
