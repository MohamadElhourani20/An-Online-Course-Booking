import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { adminApi } from '../../api/services'
import type { NewsletterSubscriber } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Badge, Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ConfirmDialog } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDateTime } from '../../lib/utils'

export default function AdminNewsletter() {
  useDocumentTitle('Newsletter')
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState<NewsletterSubscriber | null>(null)
  const { data, loading, error, reload } = useAsync(() => adminApi.subscribers({ page }), [page])

  async function toggle(s: NewsletterSubscriber) {
    try {
      await adminApi.toggleSubscriber(s.id)
      toast.success(s.is_active ? 'Subscriber deactivated.' : 'Subscriber reactivated.')
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  async function remove() {
    if (!deleting) return
    try {
      await adminApi.deleteSubscriber(deleting.id)
      toast.success('Subscriber removed.')
      setDeleting(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
      setDeleting(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Newsletter subscribers"
        description={data ? `${data.meta.total} subscribers` : undefined}
      />
      <Card>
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
                    <th className={th}>Email</th>
                    <th className={th}>Subscribed</th>
                    <th className={th}>Status</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.data.map((s) => (
                    <tr key={s.id}>
                      <td className={`${td} font-medium text-navy-900`}>{s.email}</td>
                      <td className={td}>{formatDateTime(s.subscribed_at)}</td>
                      <td className={td}>
                        <Badge tone={s.is_active ? 'green' : 'gray'}>
                          {s.is_active ? 'Subscribed' : 'Unsubscribed'}
                        </Badge>
                      </td>
                      <td className={td}>
                        <div className="flex justify-end gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => toggle(s)}>
                            {s.is_active ? 'Deactivate' : 'Reactivate'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleting(s)}
                            aria-label={`Remove ${s.email}`}
                          >
                            <Trash2 className="size-3.5 text-red-600" aria-hidden />
                          </Button>
                        </div>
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
            title="No subscribers yet"
            description="People who subscribe on the website appear here."
          />
        )}
      </Card>
      <ConfirmDialog
        open={deleting !== null}
        title="Remove subscriber"
        danger
        confirmLabel="Remove"
        message={<p className="font-medium">{deleting?.email}</p>}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
