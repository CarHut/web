import { Link, useLocation } from 'react-router-dom'
import type { Offer } from '../../api/types'
import { paths } from '../../routes/paths'
import { formatMileage, formatPrice } from '../../utils/format'
import { OfferPhoto } from '../ui/OfferPhoto'

/** Offer summary card: photo, title, price and key facts. */
export function OfferCard({ offer }: { offer: Offer }) {
  const location = useLocation()
  const facts = [offer.year, formatMileage(offer.mileage), offer.fuel, offer.gearbox].filter(
    (fact): fact is string => Boolean(fact && fact !== 'Not stated'),
  )

  return (
    <Link
      to={`${paths.carOffer}?carId=${encodeURIComponent(offer.id)}`}
      state={{ from: location.pathname + location.search }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition hover:-translate-y-0.5 hover:border-accent"
    >
      <OfferPhoto offerId={offer.id} className="h-[150px]" />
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
