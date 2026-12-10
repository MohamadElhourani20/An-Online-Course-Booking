/* eslint-disable react-refresh/only-export-components -- route table, not a hot-reloaded component module */
import { lazy, Suspense, type ReactNode } from 'react'
import type { RouteObject } from 'react-router'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { GuestOnly, RequireAuth, RequireRole } from './components/layout/RouteGuards'
import { Spinner } from './components/ui/Feedback'

// Every page is loaded on demand, so the first visit downloads only what it needs.
const Home = lazy(() => import('./pages/public/Home'))
const Courses = lazy(() => import('./pages/public/Courses'))
const CourseDetail = lazy(() => import('./pages/public/CourseDetail'))
const About = lazy(() => import('./pages/public/About'))
const NotFound = lazy(() => import('./pages/public/NotFound'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))

const Profile = lazy(() => import('./pages/account/Profile'))
const Notifications = lazy(() => import('./pages/account/Notifications'))

const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'))
const StudentBookings = lazy(() => import('./pages/student/StudentBookings'))

const InstructorDashboard = lazy(() => import('./pages/instructor/InstructorDashboard'))
const InstructorCourses = lazy(() => import('./pages/instructor/InstructorCourses'))
const CourseEditor = lazy(() => import('./pages/instructor/CourseEditor'))
const CourseStudents = lazy(() => import('./pages/instructor/CourseStudents'))

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminCourses = lazy(() => import('./pages/admin/AdminCourses'))
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings'))
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'))
const AdminLanguages = lazy(() => import('./pages/admin/AdminLanguages'))
const AdminNewsletter = lazy(() => import('./pages/admin/AdminNewsletter'))
const AdminReports = lazy(() => import('./pages/admin/AdminReports'))
const AdminActivity = lazy(() => import('./pages/admin/AdminActivity'))

const wrap = (node: ReactNode) => (
  <Suspense fallback={<Spinner className="min-h-[40vh]" />}>{node}</Suspense>
)

/** Route table (exported separately so that tests can render it in a memory router). */
export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: wrap(<Home />) },
      { path: 'courses', element: wrap(<Courses />) },
      { path: 'courses/:slug', element: wrap(<CourseDetail />) },
      { path: 'about', element: wrap(<About />) },
      {
        element: <GuestOnly />,
        children: [
          { path: 'login', element: wrap(<Login />) },
          { path: 'register', element: wrap(<Register />) },
          { path: 'forgot-password', element: wrap(<ForgotPassword />) },
          { path: 'reset-password', element: wrap(<ResetPassword />) },
        ],
      },
      { path: '*', element: wrap(<NotFound />) },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: 'profile', element: wrap(<Profile />) },
          { path: 'notifications', element: wrap(<Notifications />) },
          {
            element: <RequireRole role="student" />,
            children: [
              { path: 'student', element: wrap(<StudentDashboard />) },
              { path: 'student/bookings', element: wrap(<StudentBookings />) },
            ],
          },
          {
            element: <RequireRole role="instructor" />,
            children: [
              { path: 'instructor', element: wrap(<InstructorDashboard />) },
              { path: 'instructor/courses', element: wrap(<InstructorCourses />) },
              { path: 'instructor/courses/new', element: wrap(<CourseEditor />) },
              { path: 'instructor/courses/:id/edit', element: wrap(<CourseEditor />) },
              { path: 'instructor/courses/:id/students', element: wrap(<CourseStudents />) },
            ],
          },
          {
            element: <RequireRole role="admin" />,
            children: [
              { path: 'admin', element: wrap(<AdminDashboard />) },
              { path: 'admin/users', element: wrap(<AdminUsers />) },
              { path: 'admin/courses', element: wrap(<AdminCourses />) },
              { path: 'admin/bookings', element: wrap(<AdminBookings />) },
              { path: 'admin/categories', element: wrap(<AdminCategories />) },
              { path: 'admin/languages', element: wrap(<AdminLanguages />) },
              { path: 'admin/newsletter', element: wrap(<AdminNewsletter />) },
              { path: 'admin/reports', element: wrap(<AdminReports />) },
              { path: 'admin/activity', element: wrap(<AdminActivity />) },
            ],
          },
        ],
      },
    ],
  },
]
