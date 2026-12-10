import clsx, { type ClassValue } from 'clsx'
import type { Role } from '../api/types'

export const cn = (...inputs: ClassValue[]) => clsx(inputs)

/** Course dates are plain `YYYY-MM-DD` strings: parse them as local dates. */
export function parseDate(value: string): Date {
  const [datePart] = value.split('T')
  if (value.length <= 10) {
    const [y, m, d] = datePart.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(value)
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseDate(value))
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function timeAgo(value: string): string {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d ago`
  return formatDate(value)
}

export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

export const humanize = (value: string) => capitalize(value.replace(/[._]/g, ' '))

/** Home route of every role. */
export const dashboardPath: Record<Role, string> = {
  student: '/student',
  instructor: '/instructor',
  admin: '/admin',
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

/** Only allow same-site relative redirects after login (prevents open redirects). */
export function safeRedirect(target: string | null | undefined): string | null {
  if (!target || !target.startsWith('/') || target.startsWith('//')) return null
  return target
}
