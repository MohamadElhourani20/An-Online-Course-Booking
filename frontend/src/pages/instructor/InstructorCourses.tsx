import { Eye, EyeOff, Pencil, Plus, Send, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { errorMessage } from '../../api/client'
import { instructorApi } from '../../api/services'
import type { Course } from '../../api/types'
import { CourseStatusBadge } from '../../components/course/CourseBits'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Alert, EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback'
import { Input, Select } from '../../components/ui/Form'
import { Card, PageHeader, TableWrap, td, th } from '../../components/ui/Layout'
import { ConfirmDialog } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDate } from '../../lib/utils'

type Action = { kind: 'submit' | 'publish' | 'unpublish' | 'delete'; course: Course }

const copy = {
  submit: {
    title: 'Submit for approval',
    confirm: 'Submit',
    text: 'An administrator will review this course. You cannot edit it while it is pending.',
  },
  publish: {
    title: 'Publish course',
    confirm: 'Publish',
    text: 'The course will become visible in the public catalogue and students can book it.',
  },
  unpublish: {
    title: 'Unpublish course',
    confirm: 'Unpublish',
    text: 'The course will be hidden from the public catalogue. Existing bookings are kept.',
  },
  delete: {
    title: 'Delete course',
    confirm: 'Delete',
    text: 'This cannot be undone. Courses with confirmed bookings cannot be deleted.',
  },
}

export default function InstructorCourses() {
  useDocumentTitle('My courses')
  const toast = useToast()
  const [params] = useSearchParams()
  const highlight = Number(params.get('highlight')) || null
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search)
  const [action, setAction] = useState<Action | null>(null)

  const { data, loading, error, reload } = useAsync(
    () => instructorApi.courses({ page, status, search: debounced }),
    [page, status, debounced],
  )

  async function run() {
    if (!action) return
    const { kind, course } = action
    try {
      if (kind === 'submit') await instructorApi.submit(course.id)
      if (kind === 'publish') await instructorApi.publish(course.id)
      if (kind === 'unpublish') await instructorApi.unpublish(course.id)
      if (kind === 'delete') await instructorApi.remove(course.id)
      toast.success(
        {
          submit: 'Submitted for approval.',
          publish: 'Course published.',
          unpublish: 'Course unpublished.',
          delete: 'Course deleted.',
        }[kind],
      )
      setAction(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
      setAction(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="My courses"
        description="Create courses, submit them for approval and manage enrolled students."
        actions={
          <ButtonLink to="/instructor/courses/new">
            <Plus className="size-4" aria-hidden /> New course
          </ButtonLink>
        }
      />
      <Card>
        <div className="grid gap-4 border-b border-navy-100 p-4 sm:grid-cols-2">
          <Input
            label="Search"
            type="search"
            value={search}
            placeholder="Course title…"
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
            <option value="draft">Draft</option>
            <option value="pending">Pending approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="published">Published</option>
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
                    <tr key={c.id} className={c.id === highlight ? 'bg-accent-50' : undefined}>
                      <td className={td}>
                        <p className="font-medium text-navy-900">{c.title}</p>
                        {c.status === 'rejected' && c.rejection_reason && (
                          <Alert kind="warning" className="mt-2 max-w-md text-xs">
                            Rejected: {c.rejection_reason}
                          </Alert>
                        )}
                      </td>
                      <td className={td}>
                        <CourseStatusBadge status={c.status} />
                      </td>
                      <td className={td}>{formatDate(c.start_date)}</td>
                      <td className={td}>
                        {c.seats_taken}/{c.capacity}
                      </td>
                      <td className={td}>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {c.status !== 'pending' && (
                            <ButtonLink
                              to={`/instructor/courses/${c.id}/edit`}
                              variant="outline"
                              size="sm"
                              aria-label={`Edit ${c.title}`}
                            >
                              <Pencil className="size-3.5" aria-hidden /> Edit
                            </ButtonLink>
                          )}
                          <ButtonLink
                            to={`/instructor/courses/${c.id}/students`}
                            variant="outline"
                            size="sm"
                            aria-label={`Students of ${c.title}`}
                          >
                            <Users className="size-3.5" aria-hidden /> Students
                          </ButtonLink>
                          {(c.status === 'draft' || c.status === 'rejected') && (
                            <Button
                              size="sm"
                              onClick={() => setAction({ kind: 'submit', course: c })}
                              icon={<Send className="size-3.5" />}
                            >
                              Submit
                            </Button>
                          )}
                          {c.status === 'approved' && (
                            <Button
                              size="sm"
                              onClick={() => setAction({ kind: 'publish', course: c })}
                              icon={<Eye className="size-3.5" />}
                            >
                              Publish
                            </Button>
                          )}
                          {c.status === 'published' && (
                            <>
                              <Link
                                to={`/courses/${c.slug}`}
                                className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold text-navy-700 hover:bg-navy-100"
                              >
                                View
                              </Link>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setAction({ kind: 'unpublish', course: c })}
                                icon={<EyeOff className="size-3.5" />}
                              >
                                Unpublish
                              </Button>
                            </>
                          )}
                          {c.status !== 'published' && c.status !== 'pending' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setAction({ kind: 'delete', course: c })}
                              aria-label={`Delete ${c.title}`}
                            >
                              <Trash2 className="size-3.5 text-red-600" aria-hidden />
                            </Button>
                          )}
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
            title="No courses found"
            description={
              status || debounced
                ? 'Try changing the filters.'
                : 'Create your first course to get started.'
            }
            action={<ButtonLink to="/instructor/courses/new">Create a course</ButtonLink>}
          />
        )}
      </Card>

      <ConfirmDialog
        open={action !== null}
        title={action ? copy[action.kind].title : ''}
        confirmLabel={action ? copy[action.kind].confirm : 'Confirm'}
        danger={action?.kind === 'delete'}
        message={
          action && (
            <>
              <p className="mb-2 font-medium">{action.course.title}</p>
              <p>{copy[action.kind].text}</p>
            </>
          )
        }
        onConfirm={run}
        onClose={() => setAction(null)}
      />
    </div>
  )
}
