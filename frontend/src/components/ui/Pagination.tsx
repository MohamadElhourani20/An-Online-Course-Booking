import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginationMeta } from '../../api/types'
import { Button } from './Button'

export function Pagination({
  meta,
  onPage,
}: {
  meta: PaginationMeta
  onPage: (page: number) => void
}) {
  if (meta.last_page <= 1) return null

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-slate-600"
    >
      <p>
        {meta.from}–{meta.to} of {meta.total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={meta.current_page <= 1}
          onClick={() => onPage(meta.current_page - 1)}
          icon={<ChevronLeft className="size-4" aria-hidden />}
          aria-label="Previous page"
        >
          Prev
        </Button>
        <span aria-current="page" className="px-1">
          Page {meta.current_page} / {meta.last_page}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onPage(meta.current_page + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </nav>
  )
}
