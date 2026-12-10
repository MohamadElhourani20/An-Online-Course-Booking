import { Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { publicApi } from '../../api/services'
import searching from '../../assets/searching.png'
import { CourseCard } from '../../components/course/CourseBits'
import { Button } from '../../components/ui/Button'
import { CardGridSkeleton, EmptyState, ErrorState } from '../../components/ui/Feedback'
import { Input, Select } from '../../components/ui/Form'
import { Pagination } from '../../components/ui/Pagination'
import { useAsync } from '../../hooks/useAsync'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

/** Course catalogue. All filters live in the URL so that results can be shared and bookmarked. */
export default function Courses() {
  useDocumentTitle('Courses')
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''

  const [search, setSearch] = useState(get('search'))
  const debounced = useDebounce(search)

  const categories = useAsync(() => publicApi.categories(), [])
  const languages = useAsync(() => publicApi.languages(), [])

  function update(changes: Record<string, string>, resetPage = true) {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (resetPage) next.delete('page')
    setParams(next, { replace: true })
  }

  // push the debounced search term into the URL
  useEffect(() => {
    if (debounced !== (params.get('search') ?? '')) {
      update({ search: debounced.trim() })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  const query = {
    search: get('search'),
    category: get('category'),
    language: get('language'),
    level: get('level'),
    availability: get('availability'),
    sort: get('sort'),
    page: Number(get('page')) || 1,
    per_page: 9,
  }

  const result = useAsync(() => publicApi.courses(query), [params.toString()])
  const hasFilters = ['search', 'category', 'language', 'level', 'availability'].some((k) => get(k))

  function clear() {
    setSearch('')
    setParams({}, { replace: true })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Courses</h1>
      <p className="mt-1 text-slate-600">Find the right course and book your seat.</p>

      <form
        role="search"
        aria-label="Filter courses"
        onSubmit={(e) => e.preventDefault()}
        className="mt-6 grid gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-navy-100 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Input
            label="Search"
            type="search"
            placeholder="Title or keyword…"
            value={search}
            maxLength={100}
            onChange={(e) => setSearch(e.target.value)}
            className="[&_input]:pl-9"
          />
          <Search
            className="pointer-events-none absolute bottom-3 left-3 size-4 text-slate-400"
            aria-hidden
          />
        </div>
        <Select
          label="Category"
          value={get('category')}
          onChange={(e) => update({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Level"
          value={get('level')}
          onChange={(e) => update({ level: e.target.value })}
        >
          <option value="">Any level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </Select>
        <Select
          label="Language"
          value={get('language')}
          onChange={(e) => update({ language: e.target.value })}
        >
          <option value="">Any language</option>
          {languages.data?.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
        <Select
          label="Sort by"
          value={get('sort')}
          onChange={(e) => update({ sort: e.target.value })}
        >
          <option value="">Start date</option>
          <option value="newest">Newest</option>
          <option value="title">Title (A–Z)</option>
        </Select>
        <div className="flex items-center justify-between gap-4 sm:col-span-2 lg:col-span-6">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="size-4 accent-navy-900"
              checked={get('availability') === 'open'}
              onChange={(e) => update({ availability: e.target.checked ? 'open' : '' })}
            />
            Only courses with free seats
          </label>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clear} icon={<X className="size-4" />}>
              Clear filters
            </Button>
          )}
        </div>
      </form>

      <div className="mt-8" aria-live="polite">
        {result.loading ? (
          <CardGridSkeleton count={6} />
        ) : result.error ? (
          <ErrorState message={result.error.message} onRetry={result.reload} />
        ) : result.data && result.data.data.length > 0 ? (
          <>
            <p className="mb-4 text-sm text-slate-600">
              {result.data.meta.total} course{result.data.meta.total === 1 ? '' : 's'} found
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.data.map((c) => (
                <div key={c.id} className="relative flex">
                  <div className="w-full">
                    <CourseCard course={c} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl bg-white shadow-sm ring-1 ring-navy-100">
              <Pagination
                meta={result.data.meta}
                onPage={(p) => {
                  update({ page: String(p) }, false)
                  window.scrollTo({ top: 0 })
                }}
              />
            </div>
          </>
        ) : (
          <EmptyState
            icon={<img src={searching} alt="" className="size-16 object-contain" />}
            title="No courses match your search"
            description="Try different keywords or remove some of the filters."
            action={hasFilters ? <Button onClick={clear}>Clear all filters</Button> : undefined}
          />
        )}
      </div>
    </div>
  )
}
