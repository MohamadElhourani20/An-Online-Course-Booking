import { Bell } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { notificationApi } from '../../api/services'

/** Bell with the number of unread notifications (refreshed every minute). */
export function NotificationBell() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let active = true
    const load = () =>
      notificationApi
        .unreadCount()
        .then((n) => active && setCount(n))
        .catch(() => undefined)

    void load()
    const id = setInterval(() => !document.hidden && void load(), 60_000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [])

  return (
    <Link
      to="/notifications"
      className="relative rounded-lg p-2 text-navy-800 hover:bg-navy-100"
      aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
    >
      <Bell className="size-5" aria-hidden />
      {count > 0 && (
        <span className="absolute top-0.5 right-0.5 flex min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  )
}
