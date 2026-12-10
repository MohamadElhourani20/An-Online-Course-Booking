import { Check, Eye, EyeOff, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { errorMessage } from '../../api/client'
import { adminApi } from '../../api/services'
import type { Course } from '../../api/types'
import { CourseStatusBadge } from '../../components/course/CourseBits'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Input, Select } from '../../components/ui/Form'
import { Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ConfirmDialog, ReasonDialog } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDate } from '../../lib/utils'

type Pending = { kind: 'approve' | 'publish' | 'unpublish' | 'delete'; course: Course }

export default function AdminCourses() {
  useDocumentTitle('Courses')
  const toast = useToast()
  const [params] = useSearchParams()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState(params.get('status') ?? '')
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search)
  const [pending, setPending] = useState<Pending | null>(null)
  const [rejecting, setRejecting] = useState<Course | null>(null)

  const { data, loading, error, reload } = useAsync(
    () => adminApi.courses({ page, status, search: debounced }),
    [page, status, debounced],
  )

  async function confirm() {
    if (!pending) return
    const { kind, course } = pending
    try {
      if (kind === 'approve') await adminApi.approve(course.id)
      if (kind === 'publish') await adminApi.publish(course.id)
      if (kind === 'unpublish') await adminApi.unpublish(course.id)
      if (kind === 'delete') await adminApi.deleteCourse(course.id)
      toast.success(
        {
          approve: 'Course approved.',
          publish: 'Course published.',
          unpublish: 'Course unpublished.',
          delete: 'Course deleted.',
        }[kind],
      )
      setPending(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
      setPending(null)
    }
  }

  async function reject(reason: string) {
    if (!rejecting) return
    try {
      await adminApi.reject(rejecting.id, reason)
      toast.success('Course rejected. The instructor has been notified.')
      setRejecting(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div>
      <PageHeader
        title="Courses"
        description="Review submissions and manage every course on the platform."
      />
      <Card>
        <div className="grid gap-4 border-b border-navy-100 p-4 sm:grid-cols-2">
          <Input
            label="Search"
            type="search"
            placeholder="Course title…"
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
            <option value="">All statuses</option>
            <option value="pending">Pending approval</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
            <option value="rejected">Rejected</option>
            <option value="draft">Draft</option>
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
                    <th className={th}>Course</th>
                    <th className={th}>Instructor</th>
                    <th className={th}>Status</th>
                    <th className={th}>Starts</th>
                    <th className={th}>Seats</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {data.data.map((c) => (
                    <tr key={c.id}>
                      <td className={td}>
                        <p className="font-medium text-navy-900">{c.title}</p>
                        <p className="text-xs text-slate-500">{c.category?.name}</p>
                      </td>
                      <td className={td}>{c.instructor?.name}</td>
                      <td className={td}>
                        <CourseStatusBadge status={c.status} />
                      </td>
                      <td className={td}>{formatDate(c.start_date)}</td>
                      <td className={td}>
                        {c.seats_taken}/{c.capacity}
                      </td>
                      <td className={td}>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {c.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => setPending({ kind: 'approve', course: c })}
                                aria-label={`Approve ${c.title}`}
                                icon={<Check className="size-3.5" />}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setRejecting(c)}
                                aria-label={`Reject ${c.title}`}
                                icon={<X className="size-3.5" />}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {c.status === 'approved' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setPending({ kind: 'publish', course: c })}
                              icon={<Eye className="size-3.5" />}
                            >
                              Publish
                            </Button>
                          )}
                          {c.status === 'published' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setPending({ kind: 'unpublish', course: c })}
                              icon={<EyeOff className="size-3.5" />}
                            >
                              Unpublish
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPending({ kind: 'delete', course: c })}
                            aria-label={`Delete ${c.title}`}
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
          <EmptyState title="No courses found" description="Try different filters." />
        )}
      </Card>

      <ConfirmDialog
        open={pending !== null}
        title={
          pending
            ? {
                approve: 'Approve course',
                publish: 'Publish course',
                unpublish: 'Unpublish course',
                delete: 'Delete course',
              }[pending.kind]
            : ''
        }
        danger={pending?.kind === 'delete'}
        confirmLabel={pending ? pending.kind[0].toUpperCase() + pending.kind.slice(1) : 'Confirm'}
        message={pending && <p className="font-medium">{pending.course.title}</p>}
        onConfirm={confirm}
        onClose={() => setPending(null)}
      />
      <ReasonDialog
        open={rejecting !== null}
        title={`Reject “${rejecting?.title ?? ''}”`}
        label="Reason (shown to the instructor)"
        confirmLabel="Reject course"
        required
        danger
        onSubmit={reject}
        onClose={() => setRejecting(null)}
      />
    </div>
  )
}
