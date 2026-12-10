import { ensureCsrfCookie, http } from './client'
import type {
  ActivityLog,
  AdminDashboard,
  AdminReports,
  AppNotification,
  Booking,
  Category,
  Course,
  InstructorDashboard,
  Language,
  NewsletterSubscriber,
  Paginated,
  PublicStats,
  StudentDashboard,
  User,
} from './types'

type Params = Record<string, string | number | boolean | undefined | null>

/** Removes empty values so that they are not sent as "?search=&level=". */
function clean(params?: Params): Params {
  return Object.fromEntries(
    Object.entries(params ?? {}).filter(([, v]) => v !== '' && v !== undefined && v !== null),
  )
}

const get = async <T>(url: string, params?: Params) =>
  (await http.get<T>(url, { params: clean(params) })).data
const post = async <T>(url: string, body?: unknown) => (await http.post<T>(url, body)).data
const put = async <T>(url: string, body?: unknown) => (await http.put<T>(url, body)).data
const del = async <T>(url: string) => (await http.delete<T>(url)).data

type One<T> = { data: T }
type Message = { message: string }

// ---- Authentication ---------------------------------------------------------
export const authApi = {
  async register(payload: {
    name: string
    email: string
    password: string
    password_confirmation: string
    role: 'student' | 'instructor'
    headline?: string
  }) {
    await ensureCsrfCookie()
    return (await post<One<User>>('/api/auth/register', payload)).data
  },
  async login(payload: { email: string; password: string; remember?: boolean }) {
    await ensureCsrfCookie()
    return (await post<One<User>>('/api/auth/login', payload)).data
  },
  logout: () => post<Message>('/api/auth/logout'),
  me: async () => (await get<One<User>>('/api/auth/user')).data,
  forgotPassword: (email: string) => post<Message>('/api/auth/forgot-password', { email }),
  resetPassword: (payload: {
    token: string
    email: string
    password: string
    password_confirmation: string
  }) => post<Message>('/api/auth/reset-password', payload),
  updateProfile: async (
    payload: Partial<User> & { headline?: string; expertise?: string; website?: string },
  ) => (await put<One<User>>('/api/profile', payload)).data,
  updatePassword: (payload: {
    current_password: string
    password: string
    password_confirmation: string
  }) => put<Message>('/api/profile/password', payload),
}

// ---- Public catalogue -------------------------------------------------------
export interface CourseQuery extends Params {
  search?: string
  category?: string | number
  language?: string | number
  level?: string
  instructor?: string | number
  availability?: string
  sort?: string
  page?: number
  per_page?: number
}

export const publicApi = {
  courses: (params?: CourseQuery) => get<Paginated<Course>>('/api/courses', params),
  course: async (slug: string) =>
    (await get<One<Course>>(`/api/courses/${encodeURIComponent(slug)}`)).data,
  categories: async () => (await get<One<Category[]>>('/api/categories')).data,
  languages: async () => (await get<One<Language[]>>('/api/languages')).data,
  instructors: async () =>
    (await get<One<{ id: number; name: string }[]>>('/api/instructors')).data,
  stats: async () => (await get<One<PublicStats>>('/api/stats')).data,
  subscribe: (email: string) => post<Message>('/api/newsletter/subscribe', { email }),
}

// ---- Student ----------------------------------------------------------------
export const studentApi = {
  dashboard: async () => (await get<One<StudentDashboard>>('/api/student/dashboard')).data,
  bookings: (params?: Params) => get<Paginated<Booking>>('/api/bookings', params),
  book: async (courseId: number) =>
    (await post<One<Booking>>('/api/bookings', { course_id: courseId })).data,
  cancel: async (id: number, reason?: string) =>
    (await post<One<Booking>>(`/api/bookings/${id}/cancel`, { reason })).data,
}

// ---- Notifications ----------------------------------------------------------
export const notificationApi = {
  list: (params?: Params) =>
    get<Paginated<AppNotification> & { unread_count: number }>('/api/notifications', params),
  unreadCount: async () =>
    (await get<One<{ unread_count: number }>>('/api/notifications/unread-count')).data.unread_count,
  markRead: (id: string) => post<One<AppNotification>>(`/api/notifications/${id}/read`),
  markAllRead: () => post<Message>('/api/notifications/read-all'),
}

// ---- Instructor -------------------------------------------------------------
export const instructorApi = {
  dashboard: async () => (await get<One<InstructorDashboard>>('/api/instructor/dashboard')).data,
  courses: (params?: Params) => get<Paginated<Course>>('/api/instructor/courses', params),
  course: async (id: number | string) =>
    (await get<One<Course>>(`/api/instructor/courses/${id}`)).data,
  create: async (form: FormData) => (await post<One<Course>>('/api/instructor/courses', form)).data,
  // multipart bodies are sent with POST + _method=PUT (PHP cannot parse multipart PUT)
  update: async (id: number, form: FormData) => {
    form.append('_method', 'PUT')
    return (await post<One<Course>>(`/api/instructor/courses/${id}`, form)).data
  },
  remove: (id: number) => del<Message>(`/api/instructor/courses/${id}`),
  submit: async (id: number) =>
    (await post<One<Course>>(`/api/instructor/courses/${id}/submit`)).data,
  publish: async (id: number) =>
    (await post<One<Course>>(`/api/instructor/courses/${id}/publish`)).data,
  unpublish: async (id: number) =>
    (await post<One<Course>>(`/api/instructor/courses/${id}/unpublish`)).data,
  students: (id: number, params?: Params) =>
    get<
      Paginated<Booking> & {
        course: { id: number; title: string; capacity: number; seats_taken: number }
      }
    >(`/api/instructor/courses/${id}/students`, params),
}

// ---- Administrator ----------------------------------------------------------
export interface UserPayload {
  name: string
  email: string
  role: string
  phone?: string
  password?: string
}

export const adminApi = {
  dashboard: async () => (await get<One<AdminDashboard>>('/api/admin/dashboard')).data,
  reports: async (months = 6) =>
    (await get<One<AdminReports>>('/api/admin/reports', { months })).data,
  activity: (params?: Params) => get<Paginated<ActivityLog>>('/api/admin/activity-logs', params),

  users: (params?: Params) => get<Paginated<User>>('/api/admin/users', params),
  createUser: async (payload: UserPayload) =>
    (await post<One<User>>('/api/admin/users', payload)).data,
  updateUser: async (id: number, payload: UserPayload) =>
    (await put<One<User>>(`/api/admin/users/${id}`, payload)).data,
  suspendUser: async (id: number) => (await post<One<User>>(`/api/admin/users/${id}/suspend`)).data,
  reactivateUser: async (id: number) =>
    (await post<One<User>>(`/api/admin/users/${id}/reactivate`)).data,
  deleteUser: (id: number) => del<Message>(`/api/admin/users/${id}`),

  courses: (params?: Params) => get<Paginated<Course>>('/api/admin/courses', params),
  course: async (id: number) => (await get<One<Course>>(`/api/admin/courses/${id}`)).data,
  approve: async (id: number) => (await post<One<Course>>(`/api/admin/courses/${id}/approve`)).data,
  reject: async (id: number, reason: string) =>
    (await post<One<Course>>(`/api/admin/courses/${id}/reject`, { reason })).data,
  publish: async (id: number) => (await post<One<Course>>(`/api/admin/courses/${id}/publish`)).data,
  unpublish: async (id: number) =>
    (await post<One<Course>>(`/api/admin/courses/${id}/unpublish`)).data,
  deleteCourse: (id: number) => del<Message>(`/api/admin/courses/${id}`),

  bookings: (params?: Params) => get<Paginated<Booking>>('/api/admin/bookings', params),
  cancelBooking: async (id: number, reason?: string) =>
    (await post<One<Booking>>(`/api/admin/bookings/${id}/cancel`, { reason })).data,

  categories: async () => (await get<One<Category[]>>('/api/admin/categories')).data,
  saveCategory: async (payload: { name: string; description?: string }, id?: number) =>
    (
      await (id
        ? put<One<Category>>(`/api/admin/categories/${id}`, payload)
        : post<One<Category>>('/api/admin/categories', payload))
    ).data,
  deleteCategory: (id: number) => del<Message>(`/api/admin/categories/${id}`),

  languages: async () => (await get<One<Language[]>>('/api/admin/languages')).data,
  saveLanguage: async (payload: { name: string; code: string; is_active: boolean }, id?: number) =>
    (
      await (id
        ? put<One<Language>>(`/api/admin/languages/${id}`, payload)
        : post<One<Language>>('/api/admin/languages', payload))
    ).data,
  deleteLanguage: (id: number) => del<Message>(`/api/admin/languages/${id}`),

  subscribers: (params?: Params) =>
    get<Paginated<NewsletterSubscriber>>('/api/admin/newsletter-subscribers', params),
  toggleSubscriber: async (id: number) =>
    (await post<One<NewsletterSubscriber>>(`/api/admin/newsletter-subscribers/${id}/toggle`)).data,
  deleteSubscriber: (id: number) => del<Message>(`/api/admin/newsletter-subscribers/${id}`),
}
