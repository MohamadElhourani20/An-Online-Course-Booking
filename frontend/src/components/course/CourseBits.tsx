import { BookOpen, Calendar, Clock, Users } from 'lucide-react'
import { Link } from 'react-router'
import type { Course, CourseStatus, EnrollmentStatus } from '../../api/types'
import { capitalize, cn, formatDate } from '../../lib/utils'
import { Badge } from '../ui/Layout'

const statusTone = {
  draft: 'gray',
  pending: 'yellow',
  approved: 'teal',
  rejected: 'red',
  published: 'green',
} as const

const statusLabel: Record<CourseStatus, string> = {
  draft: 'Draft',
  pending: 'Pending approval',
  approved: 'Approved',
  rejected: 'Rejected',
  published: 'Published',
}

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  return <Badge tone={statusTone[status]}>{statusLabel[status]}</Badge>
}

export function EnrollmentBadge({
  status,
  seatsLeft,
}: {
  status: EnrollmentStatus
  seatsLeft?: number
}) {
  if (status === 'open')
    return (
      <Badge tone="green">{seatsLeft !== undefined ? `${seatsLeft} seats left` : 'Open'}</Badge>
    )
  if (status === 'full') return <Badge tone="red">Fully booked</Badge>
  return <Badge tone="gray">Enrollment closed</Badge>
}

export function LevelBadge({ level }: { level: string }) {
  return <Badge tone="navy">{capitalize(level)}</Badge>
}

/** Course thumbnail with a neutral placeholder when there is no image. */
export function CourseImage({
  course,
  className,
}: {
  course: Pick<Course, 'image_url' | 'title'>
  className?: string
}) {
  return course.image_url ? (
    <img
      src={course.image_url}
      alt=""
      loading="lazy"
      decoding="async"
      width={400}
      height={220}
      className={cn('h-full w-full object-cover', className)}
    />
  ) : (
    <div
      className={cn(
        'flex h-full w-full items-center justify-center bg-navy-100 text-navy-400',
        className,
      )}
      aria-hidden
    >
      <BookOpen className="size-10" />
    </div>
  )
}

export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-navy-100 transition-shadow hover:shadow-md">
      <Link
        to={`/courses/${course.slug}`}
        className="block h-44 overflow-hidden"
        tabIndex={-1}
        aria-hidden
      >
        <CourseImage
          course={course}
          className="transition-transform duration-300 group-hover:scale-105"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {course.category && (
            <span className="text-xs font-semibold tracking-wide text-teal-700 uppercase">
              {course.category.name}
            </span>
          )}
        </div>
        <h3 className="text-lg leading-snug font-semibold text-navy-900">
          <Link
            to={`/courses/${course.slug}`}
            className="after:absolute after:inset-0 hover:text-navy-700 hover:underline focus-visible:underline"
          >
            {course.title}
          </Link>
        </h3>
        {course.instructor && <p className="text-sm text-slate-600">by {course.instructor.name}</p>}
        <ul className="mt-auto grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 text-xs text-slate-600">
          <li className="flex items-center gap-1.5">
            <Calendar className="size-3.5 shrink-0" aria-hidden /> {formatDate(course.start_date)}
          </li>
          <li className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0" aria-hidden /> {course.duration_hours} hours
          </li>
          <li className="flex items-center gap-1.5">
            <Users className="size-3.5 shrink-0" aria-hidden /> {course.seats_taken}/
            {course.capacity} enrolled
          </li>
          <li>
            <LevelBadge level={course.level} />
          </li>
        </ul>
        <div className="border-t border-navy-100 pt-3">
          <EnrollmentBadge status={course.enrollment_status} seatsLeft={course.seats_left} />
        </div>
      </div>
    </article>
  )
}
