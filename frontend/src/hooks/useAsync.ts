import { useCallback, useEffect, useRef, useState } from 'react'
import { toApiError, type ApiError } from '../api/client'

interface AsyncState<T> {
  data: T | null
  error: ApiError | null
  loading: boolean
}

/**
 * Runs `fn` whenever `deps` change and exposes loading / error / data states.
 * Stale responses (from an older request) are ignored.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true })
  const requestId = useRef(0)
  const fnRef = useRef(fn)

  useEffect(() => {
    fnRef.current = fn
  })

  const run = useCallback(async (background = false) => {
    const id = ++requestId.current
    if (!background) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fnRef.current()
      if (id === requestId.current) setState({ data, error: null, loading: false })
    } catch (e) {
      if (id === requestId.current)
        setState((s) => ({ ...s, error: toApiError(e), loading: false }))
    }
  }, [])

  useEffect(() => {
    void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, ...deps])

  const reload = useCallback(() => run(), [run])
  const setData = useCallback(
    (updater: (current: T | null) => T | null) =>
      setState((s) => ({ ...s, data: updater(s.data) })),
    [],
  )

  return { ...state, reload, setData }
}
