import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { catalogApi, offersApi } from '../api/endpoints'
import {
  CHARTS,
  DEFAULT_FILTER,
  filterFromParams,
  filterProblem,
  filterToParams,
  formatDay,
  toComparisonRequest,
  toOfferFilter,
  type CatalogIds,
  type ChartKey,
  type PricePoint,
  type StatsFilter,
} from '../compare/stats'
import { CompareShortlist } from '../components/compare/CompareShortlist'
import { StatChart } from '../components/compare/StatChart'
import { StatsFilters } from '../components/compare/StatsFilters'
import { StatsOffers } from '../components/compare/StatsOffers'
import { Notice } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'

const ALL_FLAGS = { showMedian: true, showPriceRange: true, showPriceDistribution: true, showPriceFluctuation: true, showOffersVolume: true }

/** Brand / model names in the URL -> ids for the statistics and offer searches. */
const resolveIds = async (brand: string, model: string): Promise<CatalogIds> => {
  if (!brand) return { brandId: null, modelId: null }
  const brands = await catalogApi.getBrands()
  const b = brands.find((x) => x.brand === brand)
  if (!b) return { brandId: null, modelId: null }
  if (!model) return { brandId: b.id, modelId: null }
  const models = await catalogApi.getModelsByBrandName(b.brand)
  return { brandId: b.id, modelId: models.find((m) => m.model === model)?.id ?? null }
}

const FILTER_FIELDS: Array<keyof StatsFilter> = [
  'brand', 'model', 'fuel', 'yearFrom', 'yearTo', 'priceFrom', 'priceTo', 'mileageFrom', 'mileageTo',
  'powerFrom', 'powerTo', 'displacementFrom', 'displacementTo',
]

function ChartSkeleton() {
  return <div className="h-80 animate-pulse rounded-2xl border border-border bg-surface" aria-hidden="true" />
}

/** /compare: the user's shortlist side by side, and price statistics with the matching offers. */
export default function ComparePage() {
  const [params, setParams] = useSearchParams()
  const filter = useMemo(() => filterFromParams(params), [params])
  const problem = filterProblem(filter)
  const [point, setPoint] = useState<PricePoint | null>(null)
  const [pointFor, setPointFor] = useState('')
  const [hidden, setHidden] = useState<ChartKey[]>([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersId = useId()

  useEffect(() => {
    document.title = 'Compare prices · CarHut'
  }, [])

  const setFilter = (next: StatsFilter) => setParams(filterToParams(next), { replace: true, preventScrollReset: true })

  const ids = useAsync(() => resolveIds(filter.brand, filter.model), `ids:${filter.brand}|${filter.model}`)
  const idsReady = ids.status === 'success' ? ids.data : null

  const request = idsReady && !problem ? toComparisonRequest(filter, idsReady) : null
  const requestKey = request ? JSON.stringify(request) : null
  const stats = useAsync(() => offersApi.statistics(request!, ALL_FLAGS), requestKey ? `stats:${requestKey}` : null)

  const offerFilter = useMemo(() => (idsReady && !problem ? toOfferFilter(filter, idsReady) : null), [idsReady, problem, filter])
  // A picked point belongs to one set of statistics; it is dropped when the filters change.
  const shownPoint = point && pointFor === requestKey ? point : null
  const pick = useCallback(
    (p: PricePoint) => {
      setPoint(p)
      setPointFor(requestKey ?? '')
      document.getElementById('stats-offers-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    [requestKey],
  )

  const activeFilters = FILTER_FIELDS.filter((f) => filter[f] !== DEFAULT_FILTER[f]).length
  const visibleCharts = CHARTS.filter((c) => !hidden.includes(c.key))

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Compare prices</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Put your shortlisted cars side by side and see how prices developed for the cars you are interested in.
      </p>

      <div className="mt-6">
        <CompareShortlist />
      </div>

      <h2 className="mt-10 text-xl font-semibold">Price statistics</h2>
      <p className="mt-1 text-sm text-muted">
        {formatDay(filter.dateFrom)} – {formatDay(filter.dateTo)}. Charts include offers that were removed later, so the price
        history stays complete.
      </p>

      <div className="mt-5 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            aria-controls={filtersId}
            className="flex min-h-11 w-full items-center justify-between rounded-xl border border-border bg-surface px-4 text-sm font-semibold lg:hidden"
          >
            <span>
              Filters{activeFilters > 0 && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-on">{activeFilters}</span>}
            </span>
            <span aria-hidden="true">{filtersOpen ? '▴' : '▾'}</span>
          </button>
          <div
            id={filtersId}
            className={`${filtersOpen ? 'mt-3 block' : 'hidden'} rounded-2xl border border-border bg-surface p-4 lg:mt-0 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto`}
          >
            <StatsFilters filter={filter} onChange={setFilter} problem={problem} />
          </div>
        </aside>

        <div className="mt-6 lg:mt-0">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Charts to show">
            {CHARTS.map((chart) => {
              const shown = !hidden.includes(chart.key)
              return (
                <button
                  key={chart.key}
                  type="button"
                  aria-pressed={shown}
                  onClick={() => setHidden((h) => (shown ? [...h, chart.key] : h.filter((k) => k !== chart.key)))}
                  className={`min-h-10 rounded-full border px-3 text-sm transition ${
                    shown ? 'border-accent bg-accent/15 font-semibold text-text' : 'border-border text-muted hover:border-muted hover:text-text'
                  }`}
                >
                  {chart.title}
                </button>
              )
            })}
          </div>

          <div className="mt-4">
            {problem && <Notice tone="info">{problem}</Notice>}
            {(ids.status === 'error' || stats.status === 'error') && (
              <Notice tone="error">
                The statistics could not be loaded.{' '}
                <button type="button" onClick={ids.status === 'error' ? ids.reload : stats.reload} className="font-semibold underline">
                  Try again
                </button>
              </Notice>
            )}
            {visibleCharts.length === 0 && <Notice tone="info">All charts are hidden. Pick one above to show it.</Notice>}
            <div className="grid gap-4 xl:grid-cols-2">
              {!problem &&
                stats.status !== 'error' &&
                visibleCharts.map((chart) =>
                  stats.status === 'success' ? (
                    <StatChart key={chart.key} chartKey={chart.key} title={chart.title} description={chart.description} data={stats.data} onPick={pick} />
                  ) : (
                    <ChartSkeleton key={chart.key} />
                  ),
                )}
            </div>
          </div>

          {!problem && <StatsOffers filter={offerFilter} point={shownPoint} onClearPoint={() => setPoint(null)} />}
        </div>
      </div>
    </div>
  )
}
