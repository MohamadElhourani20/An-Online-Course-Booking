// Types of the JSON returned by the Laravel API (see docs/openapi.yaml).

export type Role = 'student' | 'instructor' | 'admin'
export type UserStatus = 'active' | 'suspended'
export type CourseStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'published'
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced'
export type EnrollmentStatus = 'open' | 'full' | 'closed'
export type BookingStatus = 'confirmed' | 'cancelled'

export interface InstructorProfile {
  headline: string | null
  expertise: string | null
  website: string | null
}

export interface User {
  id: number
  name: string
  email: string
  role: Role
  status: UserStatus
  phone: string | null
  bio: string | null
  last_login_at: string | null
  created_at: string
  instructor_profile?: InstructorProfile | null
  courses_count?: number
  bookings_count?: number
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  courses_count?: number
}

export interface Language {
  id: number
  name: string
  code: string
  is_active: boolean
  courses_count?: number
}

export interface MyBooking {
  id: number
  reference: string
  can_cancel: boolean
}

export interface Course {
  id: number
  slug: string
  title: string
  summary: string
  description: string
  level: CourseLevel
  image_url: string | null
  start_date: string
  end_date: string
  duration_hours: number
  capacity: number
  seats_taken: number
  seats_left: number
  enrollment_open: boolean
  enrollment_status: EnrollmentStatus
  status: CourseStatus
  rejection_reason?: string | null
  published_at: string | null
  submitted_at?: string | null
  created_at: string
  updated_at: string
  category?: Pick<Category, 'id' | 'name' | 'slug'>
  language?: Pick<Language, 'id' | 'name' | 'code'>
  instructor?: { id: number; name: string; headline: string | null; bio: string | null }
  my_booking?: MyBooking | null
}

export interface Booking {
  id: number
  reference: string
  status: BookingStatus
  booked_at: string
  cancelled_at: string | null
  cancellation_reason: string | null
  can_cancel: boolean
  cancellation_deadline?: string
  course?: Course
  student?: { id: number; name: string; email: string }
}

export interface AppNotification {
  id: string
  type: string | null
  title: string
  message: string
  link: string | null
  read: boolean
  created_at: string
}

export interface ActivityLog {
  id: number
  action: string
  description: string
  user?: string | null
  ip_address?: string | null
  created_at: string
}

export interface NewsletterSubscriber {
  id: number
  email: string
  is_active: boolean
  subscribed_at: string
  unsubscribed_at: string | null
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
  from: number | null
  to: number | null
}

export interface Paginated<T> {
  data: T[]
  meta: PaginationMeta
  [extra: string]: unknown
}

export interface PublicStats {
  published_courses: number
  instructors: number
  students: number
  bookings: number
}

export interface SeriesPoint {
  month: string
  label: string
  total: number
}

export interface PlatformTotals {
  total_users: number
  total_students: number
  total_instructors: number
  total_admins: number
  suspended_users: number
  total_courses: number
  published_courses: number
  pending_approvals: number
  total_bookings: number
  active_bookings: number
  cancelled_bookings: number
  newsletter_subscribers: number
  categories: number
}

export interface AdminDashboard {
  totals: PlatformTotals
  charts: {
    bookings_per_month: SeriesPoint[]
    users_per_month: SeriesPoint[]
    courses_by_status: { status: CourseStatus; total: number }[]
    courses_by_category: { name: string; total: number }[]
  }
  pending_courses: { id: number; title: string; instructor: string | null; submitted_at: string }[]
  recent_activity: ActivityLog[]
}

export interface AdminReports {
  totals: PlatformTotals
  bookings_per_month: SeriesPoint[]
  users_per_month: SeriesPoint[]
  bookings_by_status: { status: BookingStatus; total: number }[]
  courses_by_status: { status: CourseStatus; total: number }[]
  courses_by_category: { name: string; total: number }[]
  top_courses: {
    id: number
    title: string
    capacity: number
    enrolled: number
    fill_rate: number
  }[]
  top_instructors: { id: number; name: string; courses: number; students: number }[]
}

export interface StudentDashboard {
  stats: {
    active_bookings: number
    upcoming_courses: number
    completed_courses: number
    cancelled_bookings: number
  }
  upcoming: Booking[]
  history: Booking[]
  notifications: AppNotification[]
  unread_notifications: number
}

export interface InstructorDashboard {
  stats: {
    total_courses: number
    published_courses: number
    pending_courses: number
    draft_courses: number
    rejected_courses: number
    approved_courses: number
    enrolled_students: number
    total_enrollments: number
  }
  courses: Course[]
  recent_bookings: Booking[]
}
