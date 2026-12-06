import { useState } from 'react'
import { offersApi } from '../../api/endpoints'
import type { OfferFilterModel } from '../../api/types'
import { compareList, MAX_COMPARE, useCompareList } from '../../compare/compareList'
import type { PricePoint } from '../../compare/stats'
import { useAsync } from '../../hooks/useAsync'
import { OfferListItem, OfferListItemSkeleton } from '../offers/OfferListItem'
import { Pagination } from '../searchlist/Pagination'
import { EmptyState, Notice } from '../ui/Notice'

const PER_PAGE = 10

interface StatsOffersProps {
  /** null while brand / model ids are being looked up. */
  filter: OfferFilterModel | null
  point: PricePoint | null
  onClearPoint: () => void
}

const pageButton =
  'inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium transition hover:border-muted disabled:cursor-not-allowed disabled:opacity-40'

/** Offers behind the statistics: all that match the filters, or those at a picked chart point. */
export function StatsOffers({ filter, point, onClearPoint }: StatsOffersProps) {
  const filterKey = filter ? JSON.stringify(filter) : null
  const pointKey = point ? `${point.type}:${point.value}` : 'all'
  // Back to page 1 whenever the filter or the point changes (state keyed by both).
  const [paging, setPaging] = useState({ key: '', page: 1 })
  const page = paging.key === `${filterKey}|${pointKey}` ? paging.page : 1
  const goTo = (p: number) => setPaging({ key: `${filterKey}|${pointKey}`, page: p })

  const ids = useCompareList()
  const count = useAsync(() => offersApi.count(filter!), filterKey && !point ? `count:${filterKey}` : null)
  const offers = useAsync(
    () =>
      point === null
        ? offersApi.search(filter!, { offersPerPage: PER_PAGE, page })
        : point.type === 'median'
          ? offersApi.searchMedianPoint(point.value, filter!, PER_PAGE, page)
          : offersApi.searchMinMaxPoint(point.value, point.type, filter!, PER_PAGE, page),
    filterKey ? `offers:${filterKey}:${pointKey}:${page}` : null,
  )

  const totalPages = count.status === 'success' ? Math.max(1, Math.ceil(count.data / PER_PAGE)) : 1

  return (
    <section aria-labelledby="stats-offers-title" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="stats-offers-title" className="text-lg font-semibold">
            {point ? 'Offers at this point' : 'Offers in this period'}
          </h2>
          <p className="text-sm text-muted" aria-live="polite">
            {point
              ? point.label
              : count.status === 'success'
                ? `${count.data.toLocaleString('en-US').replace(/,/g, ' ')} active offers match the filters.`
                : 'Counting offers…'}
          </p>
        </div>
        {point && (
          <button type="button" onClick={onClearPoint} className={pageButton}>
            Show all offers
          </button>
        )}
      </div>

      <div className="mt-4">
        {offers.status === 'error' && (
          <Notice tone="error">
            Offers could not be loaded.{' '}
            <button type="button" onClick={offers.reload} className="font-semibold underline">
              Try again
            </button>
          </Notice>
        )}
        {offers.status === 'success' && offers.data.length === 0 && (
          <EmptyState
            title={page > 1 ? 'No more offers' : 'No active offers here'}
            text="Removed offers still count in the charts, but only active offers are listed."
          />
        )}
        <ul className="flex flex-col gap-4">
          {offers.status === 'success'
            ? offers.data.map((offer) => {
                const selected = ids.includes(offer.id)
                return (
                  <li key={offer.id}>
                    <OfferListItem
                      offer={offer}
                      compare={{ selected, disabled: !selected && ids.length >= MAX_COMPARE, onToggle: () => compareList.toggle(offer.id) }}
                    />
                  </li>
                )
              })
            : offers.status === 'loading' &&
              Array.from({ length: 3 }, (_, i) => (
                <li key={i}>
                  <OfferListItemSkeleton />
                </li>
              ))}
        </ul>
      </div>

      <div className="mt-6">
        {point ? (
          <div className="flex items-center justify-between gap-3">
            <button type="button" className={pageButton} disabled={page <= 1} onClick={() => goTo(page - 1)}>
              ← Previous
            </button>
            <span className="text-sm text-muted">Page {page}</span>
            <button
              type="button"
              className={pageButton}
              disabled={offers.status !== 'success' || offers.data.length < PER_PAGE}
              onClick={() => goTo(page + 1)}
            >
              Next →
            </button>
          </div>
        ) : (
          totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={goTo} />
        )}
      </div>
    </section>
  )
}
