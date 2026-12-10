import { ArrowLeft, Calendar, Clock, Globe, GraduationCap, Layers, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { errorMessage } from '../../api/client'
import { publicApi, studentApi } from '../../api/services'
import type { Booking, Course } from '../../api/types'
import success from '../../assets/success.svg'
import {
  CourseImage,
  CourseStatusBadge,
  EnrollmentBadge,
  LevelBadge,
} from '../../components/course/CourseBits'
import { ButtonLink, Button } from '../../components/ui/Button'
import { Alert, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { ConfirmDialog, ReasonDialog } from '../../components/ui/Modal'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDate, formatDateTime } from '../../lib/utils'

function Fact({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden />
      <div>
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="text-sm font-medium text-navy-900">{value}</dd>
      </div>
    </div>
  )
}

function CourseDetailView() {
  const { slug = '' } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const location = useLocation()
  const {
    data: course,
    loading,
    error,
    reload,
  } = useAsync(() => publicApi.course(slug), [slug, user?.id])
  useDocumentTitle(course?.title ?? 'Course')

  const [confirmBook, setConfirmBook] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [booking, setBooking] = useState<Booking | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function book(c: Course) {
    setActionError(null)
    try {
      const b = await studentApi.book(c.id)
      setBooking(b)
      toast.success('Your seat is booked!')
      setConfirmBook(false)
      await reload()
    } catch (e) {
      setConfirmBook(false)
      setActionError(errorMessage(e))
      await reload() // the seat count may have changed
    }
  }

  async function cancel(c: Course, reason: string) {
    if (!c.my_booking) return
    try {
      await studentApi.cancel(c.my_booking.id, reason || undefined)
      toast.success('Your booking has been cancelled.')
      setBooking(null)
      setConfirmCancel(false)
      await reload()
    } catch (e) {
      setConfirmCancel(false)
      setActionError(errorMessage(e))
    }
  }

  if (loading && !course) {
    return (
      <div
        className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6"
        role="status"
        aria-label="Loading course"
      >
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <ErrorState
          message={
            error?.status === 404
              ? 'This course does not exist or is no longer available.'
              : (error?.message ?? 'Course not found.')
          }
          onRetry={error?.status === 404 ? undefined : reload}
        />
        <p className="text-center">
          <Link to="/courses" className="font-semibold text-navy-700 hover:underline">
            ← Back to all courses
          </Link>
        </p>
      </div>
    )
  }

  const redirect = encodeURIComponent(location.pathname)

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        to="/courses"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden /> All courses
      </Link>

      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-navy-100">
        <div className="h-56 sm:h-72">
          <CourseImage course={course} />
        </div>

        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[1fr_20rem]">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {course.category && (
                <span className="text-xs font-semibold tracking-wide text-teal-700 uppercase">
                  {course.category.name}
                </span>
              )}
              <LevelBadge level={course.level} />
              {course.status !== 'published' && <CourseStatusBadge status={course.status} />}
            </div>
            <h1 className="text-3xl font-bold">{course.title}</h1>
            <p className="mt-3 text-lg text-slate-600">{course.summary}</p>

            <h2 className="mt-8 mb-2 text-xl font-semibold">About this course</h2>
            <p className="whitespace-pre-line text-slate-700">{course.description}</p>

            {course.instructor && (
              <section
                className="mt-8 rounded-lg bg-navy-50 p-4"
                aria-labelledby="instructor-title"
              >
                <h2 id="instructor-title" className="mb-1 text-lg font-semibold">
                  Your instructor
                </h2>
                <p className="font-medium text-navy-900">{course.instructor.name}</p>
                {course.instructor.headline && (
                  <p className="text-sm text-slate-600">{course.instructor.headline}</p>
                )}
                {course.instructor.bio && (
                  <p className="mt-2 text-sm text-slate-700">{course.instructor.bio}</p>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-5" aria-label="Booking">
            <dl className="space-y-3 rounded-lg border border-navy-100 p-4">
              <Fact icon={Calendar} label="Starts" value={formatDate(course.start_date)} />
              <Fact icon={Calendar} label="Ends" value={formatDate(course.end_date)} />
              <Fact icon={Clock} label="Duration" value={`${course.duration_hours} hours`} />
              <Fact icon={Globe} label="Language" value={course.language?.name ?? '—'} />
              <Fact
                icon={Layers}
                label="Level"
                value={course.level[0].toUpperCase() + course.level.slice(1)}
              />
              <Fact
                icon={Users}
                label="Seats"
                value={`${course.seats_taken} of ${course.capacity} taken`}
              />
              <Fact
                icon={GraduationCap}
                label="Instructor"
                value={course.instructor?.name ?? '—'}
              />
            </dl>

            <div className="space-y-3">
              <EnrollmentBadge status={course.enrollment_status} seatsLeft={course.seats_left} />

              {actionError && <Alert kind="error">{actionError}</Alert>}

              {booking && (
                <div
                  className="rounded-lg border border-teal-100 bg-teal-50 p-4 text-center"
                  role="status"
                >
                  <img src={success} alt="" className="mx-auto mb-2 h-16" />
                  <p className="font-semibold text-teal-700">Booking confirmed</p>
                  <p className="text-sm text-slate-700">
                    Reference: <strong>{booking.reference}</strong>
                  </p>
                  <Link
                    to="/student/bookings"
                    className="mt-2 inline-block text-sm font-semibold text-navy-700 hover:underline"
                  >
                    View my bookings
                  </Link>
                </div>
              )}

              {!user ? (
                <ButtonLink to={`/login?redirect=${redirect}`} size="lg" className="w-full">
                  Log in to book
                </ButtonLink>
              ) : user.role !== 'student' ? (
                <Alert kind="info">Only student accounts can book courses.</Alert>
              ) : course.my_booking ? (
                <>
                  {!booking && (
                    <Alert kind="success">
                      You are booked on this course (ref. {course.my_booking.reference}).
                    </Alert>
                  )}
                  {course.my_booking.can_cancel ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => setConfirmCancel(true)}
                    >
                      Cancel my booking
                    </Button>
                  ) : (
                    <p className="text-xs text-slate-500">
                      The cancellation period for this booking has ended.
                    </p>
                  )}
                </>
              ) : course.enrollment_status === 'open' ? (
                <Button size="lg" className="w-full" onClick={() => setConfirmBook(true)}>
                  Book my seat
                </Button>
              ) : (
                <Button size="lg" className="w-full" disabled>
                  {course.enrollment_status === 'full' ? 'Fully booked' : 'Enrollment closed'}
                </Button>
              )}
              <p className="text-xs text-slate-500">
                Last updated {formatDateTime(course.updated_at)}
              </p>
            </div>
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={confirmBook}
        title="Confirm your booking"
        confirmLabel="Confirm booking"
        message={
          <>
            Book a seat in <strong>{course.title}</strong> starting {formatDate(course.start_date)}?
          </>
        }
        onConfirm={() => book(course)}
        onClose={() => setConfirmBook(false)}
      />
      <ReasonDialog
        open={confirmCancel}
        title="Cancel your booking"
        label="Reason (optional)"
        confirmLabel="Cancel booking"
        danger
        onSubmit={(reason) => cancel(course, reason)}
        onClose={() => setConfirmCancel(false)}
      />
    </div>
  )
}

/** Waits for the session check first, so the course is requested once with the right identity. */
export default function CourseDetail() {
  const { loading } = useAuth()
  if (loading) {
    return (
      <div
        className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6"
        role="status"
        aria-label="Loading course"
      >
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    )
  }
  return <CourseDetailView />
}
