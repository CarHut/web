import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { offersApi } from '../api/endpoints'
import { FilterForm } from '../components/filters/FilterForm'
import { useAsync } from '../hooks/useAsync'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { paths } from '../routes/paths'
import { emptySearchQuery, filterKey, parseSearchParams, toSearchFilter, toSearchParams } from '../search/searchQuery'

const countFormat = new Intl.NumberFormat('en-US')

/** Detailed search: every filter on one page, with a live offer count. */
export default function MoreFiltersPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  // Start from the values passed in the URL (e.g. from the main page), then edit locally.
  const [query, setQuery] = useState(() => parseSearchParams(params))

  const key = useDebouncedValue(filterKey(query), 300)
  const count = useAsync(() => offersApi.count(toSearchFilter(query)), `count:${key}`)

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const qs = toSearchParams({ ...query, page: '' }).toString()
    navigate(`${paths.searchList}${qs ? `?${qs}` : ''}`)
  }

  const label =
    count.status === 'success'
      ? `Show ${countFormat.format(count.data)} ${count.data === 1 ? 'offer' : 'offers'}`
      : 'Show offers'

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-[1120px] px-4 pb-28 pt-8 sm:px-8 sm:pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Detailed search</h1>
          <p className="mt-1 text-muted">Set exactly what you are looking for.</p>
        </div>
        <button
          type="button"
          onClick={() => setQuery({ ...emptySearchQuery })}
          className="min-h-11 self-start rounded-lg px-3 text-sm font-medium text-muted hover:text-accent sm:self-auto"
        >
          Reset all filters
        </button>
      </div>

      <div className="mt-6">
        <FilterForm value={query} onChange={setQuery} variant="page" />
      </div>

      {/* Sticky on phones so the result count is always in reach. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg/95 p-4 backdrop-blur sm:static sm:mt-8 sm:border-0 sm:bg-transparent sm:p-0">
        <button
          type="submit"
          aria-live="polite"
          className="min-h-12 w-full rounded-xl bg-accent px-8 text-base font-semibold text-accent-on transition hover:brightness-110 sm:ml-auto sm:block sm:w-auto"
        >
          {label}
        </button>
      </div>
    </form>
  )
}
