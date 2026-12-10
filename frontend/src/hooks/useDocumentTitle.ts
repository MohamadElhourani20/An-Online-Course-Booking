import { useEffect } from 'react'

const APP_NAME = 'For Education'

/** Sets the browser tab title (also helps screen reader users on route changes). */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])
}
