import { useState } from 'react'
import { Link } from 'react-router-dom'
import { imagesApi, offersApi } from '../../api/endpoints'
import type { Offer } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { formatMileage, formatPrice } from '../../utils/format'
import { clean, formatDate, formatPower } from '../../utils/offerDetails'
import { EmptyState, Notice } from '../ui/Notice'
import { SectionHeader } from './SectionHeader'
import { primaryLinkButton, secondaryButton } from './styles'

function ListingCard({ offer, onDeleted }: { offer: Offer; onDeleted: () => void }) {
  const image = useAsync(() => imagesApi.getFirstDataUrl(offer.id), `image:${offer.id}`)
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
        <div className="flex h-40 items-center justify-center bg-border/40 text-muted sm:h-full sm:min-h-40">
          {image.status === 'success' && image.data ? (
            <img src={image.data} alt="" className="h-full w-full object-cover" />
          ) : image.status === 'loading' ? (
            <div className="h-full w-full animate-pulse bg-border/60" />
          ) : (
            <span className="text-xs">No photo</span>
          )}
        </div>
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

/** The user's own offers with status and delete (port of MyListings). */
export function MyListingsSection() {
  const { user } = useAuth()
  const [version, setVersion] = useState(0)
  const listings = useAsync(() => offersApi.myListings(), user ? `my-listings:${user.id}:${version}` : null)
  const addCar = (
    <Link to={paths.addCar.root} className={primaryLinkButton}>
      + Add a car
    </Link>
  )
  const offers = listings.status === 'success' ? [...listings.data].sort((a, b) => Number(b.active !== false) - Number(a.active !== false)) : []
  const activeCount = offers.filter((o) => o.active !== false).length

  return (
    <>
      <SectionHeader
        title="My listings"
        description={listings.status === 'success' ? `${activeCount} active listing${activeCount === 1 ? '' : 's'}` : 'Cars you are selling.'}
        actions={addCar}
      />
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
      {listings.status === 'success' && offers.length === 0 && (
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
    </>
  )
}
