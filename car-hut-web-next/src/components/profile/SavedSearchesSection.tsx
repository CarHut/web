import { useState } from 'react'
import { Link } from 'react-router-dom'
import { savedSearchesApi } from '../../api/endpoints'
import type { SavedSearch } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { powertrainLabel, SORT_OPTIONS } from '../../search/options'
import { toSearchParams, type SearchQuery } from '../../search/searchQuery'
import { formatMileage, formatPrice } from '../../utils/format'
import { EmptyState, Notice } from '../ui/Notice'
import { SectionHeader } from './SectionHeader'
import { primaryLinkButton, secondaryButton } from './styles'

const value = (v: string | number | null | undefined): string => (v === null || v === undefined ? '' : String(v).trim())

/** Search list URL of a saved search, in the search page's (old app's) query parameters. */
const savedSearchUrl = (search: SavedSearch): string => {
  const models = (search.brandsAndModels ?? []).filter((m) => m.brand)
  const single = models.length === 1 ? models[0] : null
  const query: Partial<SearchQuery> = {
    brand: value(single?.brand),
    model: value(single?.model),
    models,
    priceFrom: value(search.priceFrom),
    priceTo: value(search.priceTo),
    mileageFrom: value(search.mileageFrom),
    mileageTo: value(search.mileageTo),
    powerFrom: value(search.powerFrom),
    powerTo: value(search.powerTo),
    fuelType: value(search.fuelType),
    gearbox: value(search.gearboxType),
    powertrain: value(search.powertrainType),
    sortBy: value(search.sortBy),
    offersPerPage: value(search.offersPerPage),
  }
  const params = toSearchParams(query).toString()
  return params ? `${paths.searchList}?${params}` : paths.searchList
}

const range = (from: string, to: string, format: (v: string) => string | null): string | null => {
  if (!from && !to) {
    return null
  }
  if (from && to) {
    return `${format(from)} – ${format(to)}`
  }
  return from ? `from ${format(from)}` : `up to ${format(to)}`
}

/** Short description chips of a saved search. */
const describe = (search: SavedSearch): { title: string; chips: string[] } => {
  const models = (search.brandsAndModels ?? []).filter((m) => m.brand)
  const title = models.length > 0 ? models.map((m) => [m.brand, m.model].filter(Boolean).join(' ')).join(', ') : 'All brands'
  const chips = [
    range(value(search.priceFrom), value(search.priceTo), (v) => formatPrice(v)),
    range(value(search.mileageFrom), value(search.mileageTo), (v) => formatMileage(v)),
    range(value(search.powerFrom), value(search.powerTo), (v) => `${v} kW`),
    value(search.fuelType) || null,
    value(search.gearboxType) || null,
    value(search.powertrainType) ? powertrainLabel(value(search.powertrainType)) : null,
    SORT_OPTIONS.find((o) => o.value === value(search.sortBy))?.label ?? null,
  ].filter((c): c is string => Boolean(c))
  return { title, chips }
}

function SavedSearchCard({ search, onDeleted }: { search: SavedSearch; onDeleted: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const { title, chips } = describe(search)

  const remove = async () => {
    setBusy(true)
    setError(false)
    try {
      await savedSearchesApi.remove(search.id)
      onDeleted()
    } catch {
      setError(true)
      setBusy(false)
    }
  }

  return (
    <article className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Filters">
            {chips.length === 0 ? (
              <li className="text-sm text-muted">No other filters</li>
            ) : (
              chips.map((chip) => (
                <li key={chip} className="rounded-md bg-border/60 px-2 py-0.5 text-sm">
                  {chip}
                </li>
              ))
            )}
          </ul>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link to={savedSearchUrl(search)} className={primaryLinkButton}>
            Run search
          </Link>
          <button type="button" onClick={remove} disabled={busy} aria-label={`Delete saved search ${title}`} className={secondaryButton}>
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
      {error && <Notice tone="error" className="mt-3">Cannot delete this search right now. Please try again.</Notice>}
    </article>
  )
}

/** Saved searches with run and delete (port of SavedSearches). */
export function SavedSearchesSection() {
  const { user } = useAuth()
  const searches = useAsync(() => savedSearchesApi.list(), user ? `saved-searches:${user.id}` : null)
  const [deleted, setDeleted] = useState<Set<string>>(new Set())
  const list = searches.status === 'success' ? searches.data.filter((s) => !deleted.has(s.id)) : []

  return (
    <>
      <SectionHeader title="Saved searches" description="Run a saved search again with one tap." />
      {searches.status === 'loading' && (
        <div className="space-y-3" aria-label="Loading saved searches">
          <div className="h-24 animate-pulse rounded-xl bg-border/50" />
          <div className="h-24 animate-pulse rounded-xl bg-border/50" />
        </div>
      )}
      {searches.status === 'error' && (
        <EmptyState
          title="Cannot load your saved searches"
          text="Please try again in a moment."
          action={
            <button type="button" onClick={searches.reload} className={secondaryButton}>
              Try again
            </button>
          }
        />
      )}
      {searches.status === 'success' && list.length === 0 && (
        <EmptyState
          title="No saved searches yet"
          text="Use “Save search” on the results page to keep a search here."
          action={
            <Link to={paths.searchList} className={primaryLinkButton}>
              Search cars
            </Link>
          }
        />
      )}
      {list.length > 0 && (
        <ul className="space-y-3">
          {list.map((search) => (
            <li key={search.id}>
              <SavedSearchCard search={search} onDeleted={() => setDeleted((d) => new Set(d).add(search.id))} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
