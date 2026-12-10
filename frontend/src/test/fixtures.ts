import type { Course, Paginated } from '../api/types'

export const makeCourse = (overrides: Partial<Course> = {}): Course => ({
  id: 1,
  slug: 'intro-to-python',
  title: 'Introduction to Python Programming',
  summary: 'Learn the basics of Python with hands-on exercises.',
  description:
    'A complete beginner friendly course covering variables, loops, functions and files.',
  level: 'beginner',
  image_url: null,
  start_date: '2099-01-10',
  end_date: '2099-02-10',
  duration_hours: 30,
  capacity: 20,
  seats_taken: 5,
  seats_left: 15,
  enrollment_open: true,
  enrollment_status: 'open',
  status: 'published',
  published_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  category: { id: 1, name: 'Programming', slug: 'programming' },
  language: { id: 1, name: 'English', code: 'en' },
  instructor: { id: 9, name: 'Dr. Example Teacher', headline: 'Software engineer', bio: null },
  my_booking: null,
  ...overrides,
})

export const paginate = <T>(data: T[]): Paginated<T> => ({
  data,
  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 9,
    total: data.length,
    from: data.length ? 1 : null,
    to: data.length,
  },
})
