import { Link, useLocation } from 'react-router-dom'
import { imagesApi } from '../../api/endpoints'
import type { Offer } from '../../api/types'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { formatMileage, formatPrice } from '../../utils/format'

function CarPlaceholderIcon() {
  return (
    <svg viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-10 w-20" aria-hidden="true">
      <path d="M4 17h40M8 17l3-7c1-2 2-3 5-3h14c3 0 5 1 7 3l5 4c1 1 2 2 2 3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13" cy="18" r="3" />
      <circle cx="35" cy="18" r="3" />
    </svg>
  )
}

/** Offer summary card: photo, title, price and key facts. */
export function OfferCard({ offer }: { offer: Offer }) {
  const location = useLocation()
  const image = useAsync(() => imagesApi.getFirstDataUrl(offer.id), `image:${offer.id}`)
  const facts = [offer.year, formatMileage(offer.mileage), offer.fuel, offer.gearbox].filter(
    (fact): fact is string => Boolean(fact && fact !== 'Not stated'),
  )

  return (
    <Link
      to={`${paths.carOffer}?carId=${encodeURIComponent(offer.id)}`}
      state={{ from: location.pathname + location.search }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition hover:-translate-y-0.5 hover:border-accent"
    >
      <div className="flex h-[150px] items-center justify-center bg-border/40 text-muted">
        {image.status === 'success' && image.data ? (
          <img src={image.data} alt="" className="h-full w-full object-cover" />
        ) : image.status === 'loading' ? (
          <div className="h-full w-full animate-pulse bg-border/60" />
        ) : (
          <CarPlaceholderIcon />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 font-semibold group-hover:text-accent">{offer.header}</h3>
          <p className="shrink-0 font-bold text-accent">{formatPrice(offer.price)}</p>
        </div>
        {facts.length > 0 && <p className="text-sm text-muted">{facts.join(' · ')}</p>}
      </div>
    </Link>
  )
}

export function OfferCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface" aria-hidden="true">
      <div className="h-[150px] animate-pulse bg-border/60" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-border/60" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-border/60" />
      </div>
    </div>
  )
}
