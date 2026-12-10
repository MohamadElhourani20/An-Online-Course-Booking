import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http, onUnauthorized, toApiError } from '../api/client'
import { publicApi } from '../api/services'
import { mockApi } from './render'

let api: ReturnType<typeof mockApi>
beforeEach(() => {
  api = mockApi()
})
afterEach(() => api.restore())

describe('HTTP client', () => {
  it('is configured for Sanctum cookie authentication', () => {
    expect(http.defaults.withCredentials).toBe(true)
    expect(http.defaults.withXSRFToken).toBe(true)
  })

  it('turns Laravel validation errors into ApiError with field messages', async () => {
    api.onPost('/x').reply(422, { message: 'Invalid.', errors: { email: ['Taken.'] } })
    const error = await http.post('/x').catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(422)
    expect(error.fieldErrors.email).toEqual(['Taken.'])
  })

  it('hides technical details of server errors', async () => {
    api.onGet('/boom').reply(500, {})
    const error = (await http.get('/boom').catch((e) => e)) as ApiError
    expect(error.message).toMatch(/something went wrong on our side/i)
  })

  it('reports network failures in plain language', () => {
    api.onGet('/offline').networkError()
    return expect(http.get('/offline').catch((e) => e.message)).resolves.toMatch(
      /cannot reach the server/i,
    )
  })

  it('refreshes the CSRF cookie and retries once on HTTP 419', async () => {
    api.onGet('/sanctum/csrf-cookie').reply(204)
    api.onPost('/api/thing').replyOnce(419, { message: 'CSRF token mismatch.' })
    api.onPost('/api/thing').reply(200, { ok: true })

    const res = await http.post('/api/thing')

    expect(res.data).toEqual({ ok: true })
    expect(api.history.get.filter((r) => r.url === '/sanctum/csrf-cookie')).toHaveLength(1)
    expect(api.history.post).toHaveLength(2)
  })

  it('notifies listeners when the session expires (401)', async () => {
    const listener = vi.fn()
    const off = onUnauthorized(listener)
    api.onGet('/api/bookings').reply(401, { message: 'Unauthenticated.' })

    await http.get('/api/bookings').catch(() => undefined)
    expect(listener).toHaveBeenCalledOnce()
    off()
  })

  it('does not treat a 401 from the "who am I" probe as an expired session', async () => {
    const listener = vi.fn()
    const off = onUnauthorized(listener)
    api.onGet('/api/auth/user').reply(401)

    await http.get('/api/auth/user').catch(() => undefined)
    expect(listener).not.toHaveBeenCalled()
    off()
  })

  it('toApiError wraps unknown values', () => {
    expect(toApiError('weird').message).toBe('An unexpected error occurred.')
  })
})

describe('service layer', () => {
  it('drops empty query parameters', async () => {
    api.onGet('/api/courses').reply(200, { data: [], meta: {} })
    await publicApi.courses({ search: '', level: 'beginner', category: undefined, page: 2 })

    expect(api.history.get[0].params).toEqual({ level: 'beginner', page: 2 })
  })

  it('encodes the course slug in the URL', async () => {
    api.onGet('/api/courses/a%2Fb').reply(200, { data: { id: 1 } })
    await expect(publicApi.course('a/b')).resolves.toEqual({ id: 1 })
  })
})
