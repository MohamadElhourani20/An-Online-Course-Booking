import { Bell, CheckCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../../api/client'
import { notificationApi } from '../../api/services'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Card, PageHeader } from '../../components/ui/Layout'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { cn, timeAgo } from '../../lib/utils'

export default function Notifications() {
  useDocumentTitle('Notifications')
  const toast = useToast()
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsync(() => notificationApi.list({ page }), [page])

  async function markRead(id: string) {
    try {
      await notificationApi.markRead(id)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  async function markAll() {
    try {
      await notificationApi.markAllRead()
      toast.success('All notifications marked as read.')
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        description={data ? `${data.unread_count} unread` : undefined}
        actions={
          <Button
            variant="outline"
            onClick={markAll}
            disabled={!data?.unread_count}
            icon={<CheckCheck className="size-4" />}
          >
            Mark all as read
          </Button>
        }
      />
      <Card>
        {loading && !data ? (
          <TableSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : data && data.data.length > 0 ? (
          <>
            <ul className="divide-y divide-navy-100">
              {data.data.map((n) => (
                <li
                  key={n.id}
                  className={cn('flex items-start gap-3 p-4', !n.read && 'bg-accent-50')}
                >
                  <Bell
                    className={cn(
                      'mt-0.5 size-5 shrink-0',
                      n.read ? 'text-slate-400' : 'text-navy-800',
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-navy-900">{n.title}</p>
                    <p className="text-sm text-slate-600">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {timeAgo(n.created_at)}
                      {n.link && (
                        <>
                          {' · '}
                          <Link
                            to={n.link}
                            className="font-medium text-navy-700 hover:underline"
                            onClick={() => !n.read && void markRead(n.id)}
                          >
                            View
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                  {!n.read && (
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        ) : (
          <EmptyState
            title="You have no notifications"
            description="We will let you know when something happens."
          />
        )}
      </Card>
    </div>
  )
}
