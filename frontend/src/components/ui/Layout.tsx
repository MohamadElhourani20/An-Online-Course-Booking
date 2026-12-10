import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-xl bg-white shadow-sm ring-1 ring-navy-100', className)}>
      {children}
    </div>
  )
}

export function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-navy-100 px-4 py-3 sm:px-5">
      <h2 className="text-base font-semibold text-navy-900">{title}</h2>
      {action}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'navy',
}: {
  label: string
  value: ReactNode
  icon?: ReactNode
  hint?: string
  tone?: 'navy' | 'yellow' | 'teal' | 'red'
}) {
  const tones = {
    navy: 'bg-navy-100 text-navy-800',
    yellow: 'bg-accent-100 text-navy-900',
    teal: 'bg-teal-100 text-teal-700',
    red: 'bg-red-50 text-red-700',
  }
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-4">
        {icon && <div className={cn('rounded-lg p-2.5', tones[tone])}>{icon}</div>}
        <div className="min-w-0">
          <p className="truncate text-sm text-slate-600">{label}</p>
          <p className="text-2xl font-bold text-navy-900">{value}</p>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
      </div>
    </Card>
  )
}

type BadgeTone = 'gray' | 'navy' | 'yellow' | 'teal' | 'red' | 'green'
const badgeTones: Record<BadgeTone, string> = {
  gray: 'bg-slate-100 text-slate-700',
  navy: 'bg-navy-100 text-navy-800',
  yellow: 'bg-accent-100 text-navy-900',
  teal: 'bg-teal-100 text-teal-700',
  red: 'bg-red-50 text-red-700',
  green: 'bg-green-50 text-green-700',
}

export function Badge({
  tone = 'gray',
  children,
  className,
}: {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Responsive table container (horizontal scroll on small screens). */
export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="relative overflow-x-auto">{children}</div>
}

export const th = 'px-4 py-3 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase'
export const td = 'px-4 py-3 text-sm text-slate-700 align-middle'
