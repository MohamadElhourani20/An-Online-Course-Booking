import { render } from '@testing-library/react'
import MockAdapter from 'axios-mock-adapter'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { http } from '../api/client'
import type { User } from '../api/types'
import { AuthProvider } from '../context/AuthContext'
import { ToastProvider } from '../context/ToastContext'
import { routes } from '../routes'

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 1,
  name: 'Test Student',
  email: 'student@example.com',
  role: 'student',
  status: 'active',
  phone: null,
  bio: null,
  last_login_at: null,
  created_at: '2026-01-01T00:00:00Z',
  ...overrides,
})

/** Axios mock bound to the application's own HTTP client. */
export function mockApi() {
  return new MockAdapter(http, { onNoMatch: 'throwException' })
}

/** Renders the real route table inside memory router + providers. */
export function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const utils = render(
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>,
  )
  return { router, ...utils }
}
