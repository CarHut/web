import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { offersApi } from '../api/endpoints'
import type { SortCode } from '../api/types'
import { useCompareList, compareList, MAX_COMPARE } from '../compare/compareList'
import { FilterForm } from '../components/filters/FilterForm'
import { OfferListItem, OfferListItemSkeleton } from '../components/offers/OfferListItem'
import { ActiveFilterChips } from '../components/searchlist/ActiveFilterChips'
import { FilterDrawer } from '../components/searchlist/FilterDrawer'
import { Pagination } from '../components/searchlist/Pagination'
import { SaveSearchButton } from '../components/searchlist/SaveSearchButton'
import { SelectField } from '../components/ui/SelectField'
import { useAsync } from '../hooks/useAsync'
import { useSavedCars } from '../hooks/useSavedCars'
import { useSearchQuery } from '../hooks/useSearchQuery'
import { paths } from '../routes/paths'
import { DEFAULT_PER_PAGE, PER_PAGE_OPTIONS, SORT_OPTIONS } from '../search/options'
import { activeFilters } from '../search/activeFilters'
import { filterKey, toSearchFilter, toSearchParams, type SearchQuery } from '../search/searchQuery'

const countFormat = new Intl.NumberFormat('en-US')
const DEFAULT_SORT: SortCode = 'DAN'

export default function SearchListPage() {
  const [query, setQuery] = useSearchQuery()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const sortBy = (SORT_OPTIONS.some((o) => o.value === query.sortBy) ? query.sortBy : DEFAULT_SORT) as SortCode
  const perPage = Number(query.offersPerPage) > 0 ? Math.min(Number(query.offersPerPage), 100) : DEFAULT_PER_PAGE
  const page = Number(query.page) > 0 ? Number(query.page) : 1
  const filters = filterKey(query)

  const count = useAsync(() => offersApi.count(toSearchFilter(query)), `count:${filters}`)
  const results = useAsync(
    () => offersApi.search(toSearchFilter(query), { sortBy, offersPerPage: perPage, page }),
    `results:${filters}|${sortBy}|${perPage}|${page}`,
  )
  const totalPages = count.status === 'success' ? Math.max(1, Math.ceil(count.data / perPage)) : 1

  const savedCars = useSavedCars()
  const compareIds = useCompareList()

  const goToPage = (next: number) => {
    setQuery((prev) => ({ ...prev, page: next > 1 ? String(next) : '' }), { replace: false })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const countText =
    count.status === 'success'
      ? `${countFormat.format(count.data)} ${count.data === 1 ? 'offer' : 'offers'}`
      : count.status === 'loading'
        ? 'Counting offers…'
        : 'Offers'
  const activeCount = activeFilters(query).length

  const updateFilters = (update: (prev: SearchQuery) => SearchQuery) => setQuery((prev) => ({ ...update(prev), page: '' }))

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Search results</h1>
          <p className="mt-1 text-muted" aria-live="polite">
            {countText}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:items-end">
          <div className="sm:w-56">
            <SelectField
              label="Sort by"
              value={sortBy === DEFAULT_SORT ? '' : sortBy}
              onChange={(value) => setQuery((prev) => ({ ...prev, sortBy: value, page: '' }))}
              options={SORT_OPTIONS.filter((o) => o.value !== DEFAULT_SORT)}
              placeholder="Newest first"
            />
          </div>
          <div className="sm:w-40">
            <SelectField
              label="Show"
              value={perPage === DEFAULT_PER_PAGE ? '' : String(perPage)}
              onChange={(value) => setQuery((prev) => ({ ...prev, offersPerPage: value, page: '' }))}
              options={PER_PAGE_OPTIONS.filter((o) => o.value !== String(DEFAULT_PER_PAGE))}
              placeholder={`${DEFAULT_PER_PAGE} per page`}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:border-accent lg:hidden"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
            <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
          </svg>
          Filters{activeCount > 0 ? ` (${activeCount})` : ''}
        </button>
        <SaveSearchButton query={query} sortBy={query.sortBy} perPage={perPage} />
        {compareIds.length > 0 && (
          <Link
            to={paths.compare}
            className="flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-accent hover:underline"
          >
            Compare ({compareIds.length}/{MAX_COMPARE})
          </Link>
        )}
      </div>

      <div className="mt-4">
        <ActiveFilterChips query={query} onChange={updateFilters} />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[300px_1fr]">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-[20px] border border-border bg-surface p-5">
            <FilterForm value={query} onChange={updateFilters} variant="compact" />
            <Link
              to={`${paths.moreFilters}?${toSearchParams({ ...query, page: '' }).toString()}`}
              className="mt-2 flex min-h-11 items-center justify-center rounded-lg text-sm font-medium text-accent hover:underline"
            >
              Open all filters on one page
            </Link>
          </div>
        </aside>

        <section aria-label="Offers" aria-busy={results.status === 'loading'} className="min-w-0">
          {results.status === 'error' ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-surface p-6">
              <p className="text-muted">The offers could not be loaded. Is the backend running?</p>
              <button
                type="button"
                onClick={results.reload}
                className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium transition hover:border-accent"
              >
                Try again
              </button>
            </div>
          ) : results.status === 'success' && results.data.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-8 text-center">
              <p className="text-lg font-semibold">No offers match these filters</p>
              <p className="mt-1 text-muted">Try removing a filter or widening the price or mileage range.</p>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={() => updateFilters((prev) => ({ ...prev, ...toEmptyFilters() }))}
                  className="mt-4 min-h-11 rounded-lg bg-accent px-5 font-semibold text-accent-on"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <ul className="space-y-4">
                {results.status === 'success'
                  ? results.data.map((offer) => (
                      <li key={offer.id}>
                        <OfferListItem
                          offer={offer}
                          saved={
                            savedCars.enabled
                              ? {
                                  isSaved: savedCars.isSaved(offer.id),
                                  pending: savedCars.isPending(offer.id),
                                  onToggle: () => void savedCars.toggle(offer.id),
                                }
                              : undefined
                          }
                          compare={{
                            selected: compareIds.includes(offer.id),
                            disabled: !compareIds.includes(offer.id) && compareIds.length >= MAX_COMPARE,
                            onToggle: () => void compareList.toggle(offer.id),
                          }}
                        />
                      </li>
                    ))
                  : Array.from({ length: 4 }, (_, i) => (
                      <li key={i}>
                        <OfferListItemSkeleton />
                      </li>
                    ))}
              </ul>
              <div className="mt-8">
                <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
              </div>
            </>
          )}
        </section>
      </div>

      <FilterDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        title="Filters"
        footer={
          <button
            type="button"
            onClick={closeDrawer}
            className="min-h-12 w-full rounded-xl bg-accent px-6 font-semibold text-accent-on"
          >
            {count.status === 'success' ? `Show ${countFormat.format(count.data)} offers` : 'Show offers'}
          </button>
        }
      >
        <FilterForm value={query} onChange={updateFilters} variant="compact" />
      </FilterDrawer>
    </div>
  )
}

/** Every filter field cleared (sort and page size are kept by the caller). */
function toEmptyFilters(): Partial<SearchQuery> {
  return {
    brand: '',
    model: '',
    models: [],
    priceFrom: '',
    priceTo: '',
    mileageFrom: '',
    mileageTo: '',
    registrationFrom: '',
    registrationTo: '',
    fuelType: '',
    powertrain: '',
    gearbox: '',
    powerFrom: '',
    powerTo: '',
    displacementFrom: '',
    displacementTo: '',
    location: '',
    postalCode: '',
    seatingConfig: '',
    doors: '',
    carTypes: [],
  }
}
