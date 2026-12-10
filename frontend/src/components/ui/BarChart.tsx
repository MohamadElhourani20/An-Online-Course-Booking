import { cn } from '../../lib/utils'

interface Datum {
  label: string
  value: number
}

/**
 * Tiny dependency-free vertical bar chart (pure CSS/SVG-free) – chosen instead
 * of a charting library to keep the JavaScript bundle small.
 */
export function BarChart({
  data,
  title,
  tone = 'navy',
}: {
  data: Datum[]
  title: string
  tone?: 'navy' | 'teal' | 'yellow'
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const colours = { navy: 'bg-navy-700', teal: 'bg-teal-500', yellow: 'bg-accent-500' }

  return (
    <figure aria-label={title}>
      <div
        className="flex h-40 items-end gap-2 sm:gap-3"
        role="img"
        aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}
      >
        {data.map((d) => (
          <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-xs font-semibold text-navy-900">{d.value}</span>
            <div
              className={cn(
                'w-full max-w-10 rounded-t',
                colours[tone],
                d.value === 0 && 'opacity-30',
              )}
              style={{ height: `${Math.max(d.value === 0 ? 2 : 6, (d.value / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3" aria-hidden>
        {data.map((d) => (
          <span key={d.label} className="flex-1 truncate text-center text-[11px] text-slate-500">
            {d.label}
          </span>
        ))}
      </div>
    </figure>
  )
}

/** Horizontal bars with labels (e.g. courses per category). */
export function HorizontalBars({
  data,
  tone = 'teal',
}: {
  data: Datum[]
  tone?: 'navy' | 'teal' | 'yellow'
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const colours = { navy: 'bg-navy-700', teal: 'bg-teal-500', yellow: 'bg-accent-500' }

  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="truncate text-slate-700">{d.label}</span>
            <span className="font-semibold text-navy-900">{d.value}</span>
          </div>
          <div className="h-2 rounded-full bg-navy-100" aria-hidden>
            <div
              className={cn('h-2 rounded-full', colours[tone])}
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
