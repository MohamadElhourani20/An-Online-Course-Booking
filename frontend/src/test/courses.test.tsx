import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { makeCourse, paginate } from './fixtures'
import { makeUser, mockApi, renderApp } from './render'

let api: ReturnType<typeof mockApi>

beforeEach(() => {
  api = mockApi()
  api
    .onGet('/api/categories')
    .reply(200, { data: [{ id: 1, name: 'Programming', slug: 'programming', description: null }] })
  api
    .onGet('/api/languages')
    .reply(200, { data: [{ id: 1, name: 'English', code: 'en', is_active: true }] })
  api.onGet('/sanctum/csrf-cookie').reply(204)
  api.onGet('/api/notifications/unread-count').reply(200, { data: { unread_count: 0 } })
})
afterEach(() => api.restore())

describe('course catalogue', () => {
  beforeEach(() => api.onGet('/api/auth/user').reply(401))

  it('lists courses returned by the API', async () => {
    api
      .onGet('/api/courses')
      .reply(
        200,
        paginate([makeCourse(), makeCourse({ id: 2, slug: 'web', title: 'Web Design Basics' })]),
      )
    renderApp('/courses')

    expect(
      await screen.findByRole('heading', { name: 'Introduction to Python Programming' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Web Design Basics' })).toBeInTheDocument()
    expect(screen.getByText('2 courses found')).toBeInTheDocument()
  })

  it('shows a friendly empty state when nothing matches', async () => {
    api.onGet('/api/courses').reply(200, paginate([]))
    renderApp('/courses?search=zzz')

    expect(await screen.findByText('No courses match your search')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /clear all filters/i })).toBeInTheDocument()
  })

  it('shows an error state with retry when the API fails', async () => {
    api.onGet('/api/courses').replyOnce(500, { message: 'Something went wrong.' })
    api.onGet('/api/courses').reply(200, paginate([makeCourse()]))
    renderApp('/courses')

    expect(await screen.findByText('Something went wrong')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))
    expect(
      await screen.findByRole('heading', { name: 'Introduction to Python Programming' }),
    ).toBeInTheDocument()
  })

  it('sends the selected filters to the API and keeps them in the URL', async () => {
    api.onGet('/api/courses').reply(200, paginate([makeCourse()]))
    const { router } = renderApp('/courses')
    await screen.findByRole('heading', { name: 'Introduction to Python Programming' })

    await userEvent.selectOptions(screen.getByLabelText('Level'), 'advanced')

    await waitFor(() => expect(router.state.location.search).toContain('level=advanced'))
    await waitFor(() => {
      const last = api.history.get.filter((r) => r.url === '/api/courses').at(-1)
      expect(last?.params).toMatchObject({ level: 'advanced' })
    })
  })

  it('never sends empty filters', async () => {
    api.onGet('/api/courses').reply(200, paginate([makeCourse()]))
    renderApp('/courses')
    await screen.findByRole('heading', { name: 'Introduction to Python Programming' })

    const first = api.history.get.find((r) => r.url === '/api/courses')
    expect(first?.params).not.toHaveProperty('search')
    expect(first?.params).not.toHaveProperty('category')
  })
})

describe('course detail and booking', () => {
  it('asks guests to log in before booking', async () => {
    api.onGet('/api/auth/user').reply(401)
    api.onGet('/api/courses/intro-to-python').reply(200, { data: makeCourse() })
    renderApp('/courses/intro-to-python')

    const link = await screen.findByRole('link', { name: /log in to book/i })
    expect(link).toHaveAttribute('href', expect.stringContaining('/login?redirect='))
  })

  it('lets a student book and shows the confirmation reference', async () => {
    api.onGet('/api/auth/user').reply(200, { data: makeUser() })
    api.onGet('/api/courses/intro-to-python').replyOnce(200, { data: makeCourse() })
    api.onPost('/api/bookings').reply(201, {
      data: {
        id: 7,
        reference: 'BK-ABCD1234',
        status: 'confirmed',
        booked_at: '2026-12-10T10:00:00Z',
        cancelled_at: null,
        cancellation_reason: null,
        can_cancel: true,
      },
    })
    api.onGet('/api/courses/intro-to-python').reply(200, {
      data: makeCourse({
        seats_taken: 6,
        seats_left: 14,
        my_booking: { id: 7, reference: 'BK-ABCD1234', can_cancel: true },
      }),
    })
    renderApp('/courses/intro-to-python')

    await userEvent.click(await screen.findByRole('button', { name: /book my seat/i }))
    const dialog = await screen.findByRole('dialog', {
      name: /confirm your booking/i,
      hidden: true,
    })
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByText('Booking confirmed')).toBeInTheDocument()
    expect(screen.getByText('BK-ABCD1234')).toBeInTheDocument()
    expect(api.history.post.find((r) => r.url === '/api/bookings')?.data).toBe(
      JSON.stringify({ course_id: 1 }),
    )
  })

  it('disables booking for a full course', async () => {
    api.onGet('/api/auth/user').reply(200, { data: makeUser() })
    api.onGet('/api/courses/intro-to-python').reply(200, {
      data: makeCourse({ seats_taken: 20, seats_left: 0, enrollment_status: 'full' }),
    })
    renderApp('/courses/intro-to-python')

    expect(await screen.findByRole('button', { name: /fully booked/i })).toBeDisabled()
  })

  it('shows the API message when booking fails (e.g. last seat taken)', async () => {
    api.onGet('/api/auth/user').reply(200, { data: makeUser() })
    api.onGet('/api/courses/intro-to-python').reply(200, { data: makeCourse() })
    api
      .onPost('/api/bookings')
      .reply(409, { message: 'This course is fully booked.', code: 'course_full' })
    renderApp('/courses/intro-to-python')

    await userEvent.click(await screen.findByRole('button', { name: /book my seat/i }))
    const dialog = await screen.findByRole('dialog', {
      name: /confirm your booking/i,
      hidden: true,
    })
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByText('This course is fully booked.')).toBeInTheDocument()
  })

  it('tells instructors that only students can book', async () => {
    api.onGet('/api/auth/user').reply(200, { data: makeUser({ role: 'instructor' }) })
    api.onGet('/api/courses/intro-to-python').reply(200, { data: makeCourse() })
    renderApp('/courses/intro-to-python')

    expect(await screen.findByText(/only student accounts can book/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /book my seat/i })).not.toBeInTheDocument()
  })

  it('shows a not-found message for an unknown course', async () => {
    api.onGet('/api/auth/user').reply(401)
    api.onGet('/api/courses/nope').reply(404, { message: 'Not found.', code: 'not_found' })
    renderApp('/courses/nope')

    expect(await screen.findByText(/does not exist or is no longer available/i)).toBeInTheDocument()
  })
})
