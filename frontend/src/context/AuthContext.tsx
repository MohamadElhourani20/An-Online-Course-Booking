import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { onUnauthorized } from '../api/client'
import { authApi } from '../api/services'
import type { User } from '../api/types'
import { useToast } from './ToastContext'

interface AuthState {
  user: User | null
  /** true until the first "who am I?" request has finished */
  loading: boolean
  login: (payload: { email: string; password: string; remember?: boolean }) => Promise<User>
  register: (payload: Parameters<typeof authApi.register>[0]) => Promise<User>
  logout: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const toast = useToast()
  const userRef = useRef<User | null>(null)

  useEffect(() => {
    userRef.current = user
  }, [user])

  // Restore the session (cookie) when the app starts.
  useEffect(() => {
    let cancelled = false
    authApi
      .me()
      .then((u) => !cancelled && setUserState(u))
      .catch(() => undefined) // 401 = not logged in
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  // A 401 on any later request means that the session has expired.
  useEffect(
    () =>
      onUnauthorized(() => {
        if (userRef.current) {
          setUserState(null)
          toast.info('Your session has expired. Please log in again.')
        }
      }),
    [toast],
  )

  const login = useCallback<AuthState['login']>(async (payload) => {
    const u = await authApi.login(payload)
    setUserState(u)
    return u
  }, [])

  const register = useCallback<AuthState['register']>(async (payload) => {
    const u = await authApi.register(payload)
    setUserState(u)
    return u
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUserState(null)
    }
  }, [])

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, register, logout, setUser: setUserState }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
