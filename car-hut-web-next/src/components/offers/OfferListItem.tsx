import { Link, useLocation } from 'react-router-dom'
import { imagesApi, sellerDisplayName, usersApi } from '../../api/endpoints'
import type { Offer } from '../../api/types'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { formatMileage, formatPrice } from '../../utils/format'

interface OfferListItemProps {
  offer: Offer
  saved?: { isSaved: boolean; pending: boolean; onToggle: () => void }
  compare: { selected: boolean; disabled: boolean; onToggle: () => void }
}

const clean = (value: string | null | undefined): string | null =>
  value && value !== 'null' && value !== 'Not stated' && !value.startsWith('JSHandle:') ? value : null

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 20s-7-4.4-9-8.7C1.6 8.2 3.6 5 6.8 5c2 0 3.3 1.1 4.2 2.4C11.9 6.1 13.2 5 15.2 5c3.2 0 5.2 3.2 3.8 6.3-2 4.3-7 8.7-7 8.7Z" strokeLinejoin="round" />
    </svg>
  )
}

/** Wide result card for the search list. */
export function OfferListItem({ offer, saved, compare }: OfferListItemProps) {
  const image = useAsync(() => imagesApi.getFirstDataUrl(offer.id), `image:${offer.id}`)
  const seller = useAsync(() => usersApi.getPublic(offer.sellerId), offer.sellerId ? `seller:${offer.sellerId}` : null)
  const location = useLocation()
  const from = { from: location.pathname + location.search }
  const href = `${paths.carOffer}?carId=${encodeURIComponent(offer.id)}`

  const specs = [
    clean(offer.year),
    formatMileage(offer.mileage),
    clean(offer.power) && `${offer.power} kW`,
    clean(offer.fuel),
    clean(offer.gearbox),
    clean(offer.bodyType),
    clean(offer.drivetrain),
  ].filter((s): s is string => Boolean(s))

  const sellerName = seller.status === 'success' ? sellerDisplayName(seller.data) : null

  return (
    <article className="relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition hover:border-accent/70 sm:flex-row">
      <Link to={href} state={from} className="block shrink-0 sm:w-60" tabIndex={-1} aria-hidden="true">
        <div className="flex h-44 items-center justify-center bg-border/40 text-muted sm:h-full sm:min-h-44">
          {image.status === 'success' && image.data ? (
            <img src={image.data} alt="" className="h-full w-full object-cover" />
          ) : image.status === 'loading' ? (
            <div className="h-full w-full animate-pulse bg-border/60" />
          ) : (
            <svg viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-10 w-20" aria-hidden="true">
              <path d="M4 17h40M8 17l3-7c1-2 2-3 5-3h14c3 0 5 1 7 3l5 4c1 1 2 2 2 3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="13" cy="18" r="3" />
              <circle cx="35" cy="18" r="3" />
            </svg>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <h3 className="text-lg font-semibold">
            <Link to={href} state={from} className="hover:text-accent">
              {offer.header}
            </Link>
          </h3>
          <p className="shrink-0 text-xl font-bold text-accent">{formatPrice(offer.price)}</p>
        </div>

        {specs.length > 0 && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
            {specs.map((spec) => (
              <li key={spec} className="after:ml-3 after:text-border after:content-['•'] last:after:content-none">
                {spec}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-sm text-muted">{sellerName ? `Seller: ${sellerName}` : ' '}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={compare.onToggle}
              disabled={compare.disabled}
              aria-pressed={compare.selected}
              title={compare.disabled ? 'You can compare up to 4 offers' : undefined}
              className={`min-h-11 rounded-lg border px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                compare.selected ? 'border-accent text-accent' : 'border-border text-muted hover:border-muted hover:text-text'
              }`}
            >
              {compare.selected ? 'In compare' : 'Compare'}
            </button>
            {saved && (
              <button
                type="button"
                onClick={saved.onToggle}
                disabled={saved.pending}
                aria-pressed={saved.isSaved}
                aria-label={saved.isSaved ? 'Remove from saved cars' : 'Save car'}
                className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg border transition disabled:opacity-60 ${
                  saved.isSaved ? 'border-accent text-accent' : 'border-border text-muted hover:border-muted hover:text-text'
                }`}
              >
                <HeartIcon filled={saved.isSaved} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export function OfferListItemSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface sm:flex-row" aria-hidden="true">
      <div className="h-44 animate-pulse bg-border/60 sm:w-60" />
      <div className="flex-1 space-y-3 p-4">
        <div className="h-5 w-2/3 animate-pulse rounded bg-border/60" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-border/60" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-border/60" />
      </div>
    </div>
  )
}
