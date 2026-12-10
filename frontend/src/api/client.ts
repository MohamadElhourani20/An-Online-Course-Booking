import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

/**
 * One configured Axios instance for the whole application.
 *
 * Sanctum SPA authentication:
 *  - the session cookie is sent with every request (`withCredentials`);
 *  - the XSRF-TOKEN cookie is copied into the X-XSRF-TOKEN header (`withXSRFToken`);
 *  - `ensureCsrfCookie()` must be called before login / register.
 */
export const http = axios.create({
  baseURL: '/',
  withCredentials: true,
  withXSRFToken: true,
  timeout: 20_000,
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
})

export async function ensureCsrfCookie(): Promise<void> {
  await http.get('/sanctum/csrf-cookie')
}

// ---- Error handling ---------------------------------------------------------

export interface ApiErrorBody {
  message?: string
  code?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  status: number
  code?: string
  fieldErrors: Record<string, string[]>

  constructor(
    message: string,
    status: number,
    code?: string,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

/** Converts any thrown value into an ApiError with a user friendly message. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<ApiErrorBody>

    if (err.response) {
      const { status, data } = err.response
      const message =
        data?.message ??
        (status >= 500
          ? 'Something went wrong on our side. Please try again later.'
          : 'The request could not be completed.')
      return new ApiError(message, status, data?.code, data?.errors ?? {})
    }

    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return new ApiError('The server took too long to respond. Please try again.', 0, 'timeout')
    }

    return new ApiError(
      'Cannot reach the server. Please check your internet connection and try again.',
      0,
      'network_error',
    )
  }

  return new ApiError('An unexpected error occurred.', 0, 'unknown')
}

export function errorMessage(error: unknown): string {
  return toApiError(error).message
}

// ---- Session expiry notification -------------------------------------------

type Listener = () => void
const unauthorizedListeners = new Set<Listener>()

/** Called by the AuthProvider to react when the session is no longer valid. */
export function onUnauthorized(listener: Listener): () => void {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

type RetriableConfig = InternalAxiosRequestConfig & { _csrfRetried?: boolean }

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const config = error.config as RetriableConfig | undefined
    const status = error.response?.status

    // CSRF token expired / missing -> fetch a new cookie and retry once.
    if (status === 419 && config && !config._csrfRetried) {
      config._csrfRetried = true
      await ensureCsrfCookie()
      return http.request(config)
    }

    // Session expired (but a failed login is a normal 422, not a 401).
    if (status === 401 && !config?.url?.includes('/api/auth/user')) {
      unauthorizedListeners.forEach((listener) => listener())
    }

    return Promise.reject(toApiError(error))
  },
)
