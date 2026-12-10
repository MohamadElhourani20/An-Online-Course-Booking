import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { makeUser, mockApi, renderApp } from './render'

let api: ReturnType<typeof mockApi>

beforeEach(() => {
  api = mockApi()
  api.onGet('/sanctum/csrf-cookie').reply(204)
  api.onGet('/api/notifications/unread-count').reply(200, { data: { unread_count: 0 } })
})
afterEach(() => api.restore())

describe('login form', () => {
  beforeEach(() => api.onGet('/api/auth/user').reply(401, { message: 'Unauthenticated.' }))

  it('shows validation messages without calling the API', async () => {
    renderApp('/login')
    await userEvent.click(await screen.findByRole('button', { name: /^log in$/i }))

    expect(await screen.findByText('Please enter your email address.')).toBeInTheDocument()
    expect(screen.getByText('Please enter your password.')).toBeInTheDocument()
    expect(api.history.post).toHaveLength(0)
  })

  it('rejects a malformed email address', async () => {
    renderApp('/login')
    await userEvent.type(await screen.findByLabelText(/email/i), 'not-an-email')
    await userEvent.type(screen.getByLabelText(/password/i), 'secret')
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }))

    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument()
  })

  it('shows the server error for wrong credentials', async () => {
    api.onPost('/api/auth/login').reply(422, {
      message: 'These credentials do not match our records.',
      errors: { email: ['These credentials do not match our records.'] },
    })
    renderApp('/login')
    await userEvent.type(await screen.findByLabelText(/email/i), 'student1@example.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'Wrong-password1')
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }))

    expect(
      await screen.findByText('These credentials do not match our records.'),
    ).toBeInTheDocument()
  })

  it('shows the suspended-account message', async () => {
    api
      .onPost('/api/auth/login')
      .reply(403, { message: 'Your account has been suspended.', code: 'account_suspended' })
    renderApp('/login')
    await userEvent.type(await screen.findByLabelText(/email/i), 'suspended@example.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'Password@123')
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }))

    expect(await screen.findByText('Your account has been suspended.')).toBeInTheDocument()
  })

  it('logs in and lands on the dashboard of the user role', async () => {
    api.onPost('/api/auth/login').reply(200, { data: makeUser({ role: 'student' }) })
    api.onGet('/api/student/dashboard').reply(200, {
      data: {
        stats: {
          active_bookings: 2,
          upcoming_courses: 1,
          completed_courses: 0,
          cancelled_bookings: 0,
        },
        upcoming: [],
        history: [],
        notifications: [],
        unread_notifications: 0,
      },
    })
    renderApp('/login')
    await userEvent.type(await screen.findByLabelText(/email/i), 'student1@example.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'Password@123')
    await userEvent.click(screen.getByRole('button', { name: /^log in$/i }))

    expect(await screen.findByRole('heading', { name: /welcome, test/i })).toBeInTheDocument()
    expect(api.history.post[0].url).toBe('/api/auth/login')
  })
})

describe('register form', () => {
  beforeEach(() => api.onGet('/api/auth/user').reply(401))

  it('validates the password strength and confirmation', async () => {
    renderApp('/register')
    await userEvent.type(await screen.findByLabelText(/full name/i), 'Test User')
    await userEvent.type(screen.getByLabelText(/^email/i), 'test@example.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'weak')
    await userEvent.type(screen.getByLabelText(/confirm password/i), 'different')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByText('The passwords do not match.')).toBeInTheDocument()
    expect(api.history.post).toHaveLength(0)
  })

  it('shows the server-side "email already taken" error on the field', async () => {
    api.onPost('/api/auth/register').reply(422, {
      message: 'An account with this email address already exists.',
      errors: { email: ['An account with this email address already exists.'] },
    })
    renderApp('/register')
    await userEvent.type(await screen.findByLabelText(/full name/i), 'Test User')
    await userEvent.type(screen.getByLabelText(/^email/i), 'student1@example.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'Password@123')
    await userEvent.type(screen.getByLabelText(/confirm password/i), 'Password@123')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))

    expect(
      await screen.findByText('An account with this email address already exists.'),
    ).toBeInTheDocument()
  })

  it('only offers the student and instructor roles (never admin)', async () => {
    renderApp('/register')
    const select = await screen.findByLabelText(/join as/i)
    const values = Array.from(select.querySelectorAll('option')).map(
      (o) => (o as HTMLOptionElement).value,
    )
    expect(values).toEqual(['student', 'instructor'])
  })
})

describe('route protection', () => {
  it('redirects guests from a private page to login and keeps the target', async () => {
    api.onGet('/api/auth/user').reply(401)
    const { router } = renderApp('/student/bookings')

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(router.state.location.search).toContain('redirect=%2Fstudent%2Fbookings')
  })

  it('shows "access denied" when a student opens the admin area', async () => {
    api.onGet('/api/auth/user').reply(200, { data: makeUser({ role: 'student' }) })
    renderApp('/admin/users')

    expect(await screen.findByText(/do not have access/i)).toBeInTheDocument()
    expect(api.history.get.some((r) => r.url?.includes('/api/admin'))).toBe(false)
  })

  it('sends a logged-in user away from the login page', async () => {
    api
      .onGet('/api/auth/user')
      .reply(200, { data: makeUser({ role: 'admin', name: 'Admin User' }) })
    api.onGet('/api/admin/dashboard').reply(200, { data: null }).onAny().reply(200, {})
    const { router } = renderApp('/login')

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin'))
  })
})
