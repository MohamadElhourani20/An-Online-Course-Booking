import { useState } from 'react'
import { adminApi } from '../../api/services'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Badge, Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { Pagination } from '../../components/ui/Pagination'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDateTime, humanize } from '../../lib/utils'

export default function AdminActivity() {
  useDocumentTitle('Activity log')
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsync(() => adminApi.activity({ page }), [page])

  return (
    <div>
      <PageHeader title="Activity log" description="Important actions performed on the platform." />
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
                    <th className={th}>When</th>
                    <th className={th}>Action</th>
                    <th className={th}>Description</th>
                    <th className={th}>User</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.data.map((a) => (
                    <tr key={a.id}>
                      <td className={`${td} whitespace-nowrap`}>{formatDateTime(a.created_at)}</td>
                      <td className={td}>
                        <Badge tone="navy">{humanize(a.action)}</Badge>
                      </td>
                      <td className={td}>{a.description}</td>
                      <td className={td}>{a.user ?? 'System'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        ) : (
          <EmptyState title="No activity recorded yet" />
        )}
      </Card>
    </div>
  )
}
