import { useState } from 'react'
import { Link } from 'react-router-dom'
import { offersApi } from '../../api/endpoints'
import type { Offer } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { usePageParam } from '../../hooks/usePageParam'
import { paths } from '../../routes/paths'
import { formatMileage, formatPrice } from '../../utils/format'
import { clean, formatDate, formatPower } from '../../utils/offerDetails'
import { EmptyState, Notice } from '../ui/Notice'
import { OfferPhoto } from '../ui/OfferPhoto'
import { Pagination } from '../searchlist/Pagination'
import { PageOutOfRange } from './PageOutOfRange'
import { SectionHeader } from './SectionHeader'
import { primaryLinkButton, secondaryButton } from './styles'

function ListingCard({ offer, onDeleted }: { offer: Offer; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const active = offer.active !== false
  const href = `${paths.carOffer}?carId=${encodeURIComponent(offer.id)}`
  const added = formatDate(offer.date ?? offer.dateAdded)
  const specs = [clean(offer.year), formatMileage(offer.mileage), clean(offer.fuel), formatPower(offer.power)].filter(
    (s): s is string => Boolean(s),
  )

  const remove = async () => {
    setBusy(true)
    setError(null)
    try {
      await offersApi.remove(offer.id)
      onDeleted()
    } catch {
      setError('Cannot delete the listing right now. Please try again.')
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <article className={`flex flex-col overflow-hidden rounded-xl border border-border bg-surface sm:flex-row ${active ? '' : 'opacity-70'}`}>
      <Link to={href} className="block shrink-0 sm:w-52" tabIndex={-1} aria-hidden="true">
        <OfferPhoto offerId={offer.id} className="h-40 sm:h-full sm:min-h-40" fallback={<span className="text-xs">No photo</span>} />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold">
            <Link to={href} className="hover:text-accent">
              {offer.header}
            </Link>
          </h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${active ? 'bg-emerald-400/15 text-emerald-300' : 'bg-border text-muted'}`}
          >
            {active ? 'Active' : 'Removed'}
          </span>
        </div>
        <p className="text-xl font-bold text-accent">{formatPrice(offer.price)}</p>
        {specs.length > 0 && <p className="text-sm text-muted">{specs.join(' · ')}</p>}
        {added && <p className="text-xs text-muted">Added {added}</p>}
        {error && <Notice tone="error">{error}</Notice>}
        {active && (
          <div className="mt-auto flex flex-wrap justify-end gap-2 pt-2">
            {confirming ? (
              <>
                <span className="mr-auto self-center text-sm text-muted">Delete this listing?</span>
                <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={secondaryButton}>
                  Keep
                </button>
                <button
                  type="button"
                  onClick={remove}
                  disabled={busy}
                  className="inline-flex min-h-11 items-center rounded-lg bg-red-500/90 px-4 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
                >
                  {busy ? 'Deleting…' : 'Delete'}
                </button>
              </>
            ) : (
              <>
                <Link to={href} className={secondaryButton}>
                  View
                </Link>
                <button type="button" onClick={() => setConfirming(true)} className={`${secondaryButton} text-red-300 hover:border-red-400/60`}>
                  Delete
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

/** Listings per page. */
const PAGE_SIZE = 10

/** The user's own offers with status and delete, a page at a time (active first, then newest). */
export function MyListingsSection() {
  const { user } = useAuth()
  const [page, setPage] = usePageParam()
  const [version, setVersion] = useState(0)
  const listings = useAsync(
    () => offersApi.myListingsPage(page, PAGE_SIZE),
    user ? `my-listings:${user.id}:${page}:${version}` : null,
  )
  const addCar = (
    <Link to={paths.addCar.root} className={primaryLinkButton}>
      + Add a car
    </Link>
  )
  const data = listings.status === 'success' ? listings.data : null
  const offers = data?.items ?? []

  return (
    <>
      <SectionHeader
        title="My listings"
        description={data ? `${data.totalItems} listing${data.totalItems === 1 ? '' : 's'}` : 'Cars you are selling.'}
        actions={addCar}
      />
      {data && <PageOutOfRange page={page} totalPages={data.totalPages} onChange={setPage} />}
      {listings.status === 'loading' && (
        <div className="space-y-4" aria-label="Loading listings">
          <div className="h-40 animate-pulse rounded-xl bg-border/50" />
          <div className="h-40 animate-pulse rounded-xl bg-border/50" />
        </div>
      )}
      {listings.status === 'error' && (
        <EmptyState
          title="Cannot load your listings"
          text="Please try again in a moment."
          action={
            <button type="button" onClick={listings.reload} className={secondaryButton}>
              Try again
            </button>
          }
        />
      )}
      {data && data.totalItems === 0 && (
        <EmptyState title="You are not selling any cars yet" text="Create a listing in a few steps." action={addCar} />
      )}
      {offers.length > 0 && (
        <ul className="space-y-4">
          {offers.map((offer) => (
            <li key={offer.id}>
              <ListingCard offer={offer} onDeleted={() => setVersion((v) => v + 1)} />
            </li>
          ))}
        </ul>
      )}
      {data && (
        <div className="mt-6">
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </>
  )
}
