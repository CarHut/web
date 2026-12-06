import { Link } from 'react-router-dom'
import { offersApi } from '../../api/endpoints'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { OfferCard, OfferCardSkeleton } from '../offers/OfferCard'

const LATEST_COUNT = 8

export function LatestOffers() {
  const offers = useAsync(() => offersApi.search({}, { sortBy: 'DAN', offersPerPage: LATEST_COUNT, page: 1 }), 'latest')

  return (
    <section aria-labelledby="latest-offers" aria-busy={offers.status === 'loading'}>
      <div className="flex items-end justify-between gap-4">
        <h2 id="latest-offers" className="text-xl font-semibold">
          Latest offers
        </h2>
        <Link to={paths.searchList} className="flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
          See all offers
        </Link>
      </div>

      {offers.status === 'error' ? (
        <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted">The latest offers could not be loaded. Is the backend running?</p>
          <button
            type="button"
            onClick={offers.reload}
            className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium transition hover:border-accent"
          >
            Try again
          </button>
        </div>
      ) : offers.status === 'success' && offers.data.length === 0 ? (
        <p className="mt-4 rounded-xl border border-border bg-surface p-6 text-muted">
          No offers yet. Be the first to{' '}
          <Link to={paths.addCar.mainInfo} className="text-accent hover:underline">
            sell a car
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
          {offers.status === 'success'
            ? offers.data.map((offer) => (
                <li key={offer.id}>
                  <OfferCard offer={offer} />
                </li>
              ))
            : Array.from({ length: 4 }, (_, i) => (
                <li key={i}>
                  <OfferCardSkeleton />
                </li>
              ))}
        </ul>
      )}
    </section>
  )
}
