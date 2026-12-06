import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ratingsApi, sellerDisplayName, usersApi } from '../../api/endpoints'
import type { Offer } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { parseLocation } from '../../utils/offerDetails'
import { RateSellerDialog } from './RateSellerDialog'
import { StarRating } from './StarRating'

/** Where the contact button leads: the chat when logged in, otherwise /login (and back to the chat after it). */
function useContactLink(sellerUsername: string | null, sellerId: string | null) {
  const { user } = useAuth()
  const chat = sellerUsername
    ? `${paths.userProfile.chatWith}?${new URLSearchParams(sellerId ? { userId: sellerId, username: sellerUsername } : { username: sellerUsername }).toString()}`
    : null
  if (!user) {
    return { to: paths.login, state: chat ? { from: chat } : undefined, label: 'Log in to contact seller' }
  }
  return { to: chat, state: undefined, label: 'Message seller' }
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 5h16v11H9l-5 4V5z" strokeLinejoin="round" />
    </svg>
  )
}

export function ContactButton({
  sellerUsername,
  sellerId = null,
  isOwnOffer,
  className = '',
}: {
  sellerUsername: string | null
  sellerId?: string | null
  isOwnOffer: boolean
  className?: string
}) {
  const contact = useContactLink(sellerUsername, sellerId)
  const base = `flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold transition ${className}`
  if (isOwnOffer) {
    return (
      <Link to={paths.userProfile.myListings} className={`${base} border border-border text-text hover:border-muted`}>
        This is your offer
      </Link>
    )
  }
  if (!contact.to) {
    return (
      <button type="button" disabled className={`${base} cursor-not-allowed bg-accent text-accent-on opacity-50`}>
        <ChatIcon /> Seller unavailable
      </button>
    )
  }
  return (
    <Link to={contact.to} state={contact.state} className={`${base} bg-accent text-accent-on hover:brightness-110`}>
      <ChatIcon /> {contact.label}
    </Link>
  )
}

interface SellerCardProps {
  offer: Offer
}

/** Seller name, rating, location, contact and rating actions. */
export function SellerCard({ offer }: SellerCardProps) {
  const { user } = useAuth()
  const [ratingVersion, setRatingVersion] = useState(0)
  const [rateOpen, setRateOpen] = useState(false)
  const seller = useAsync(() => usersApi.getPublic(offer.sellerId), offer.sellerId ? `seller:${offer.sellerId}` : null)
  const rating = useAsync(
    () => ratingsApi.get(offer.sellerId).catch(() => null),
    offer.sellerId ? `rating:${offer.sellerId}:${ratingVersion}` : null,
  )

  const sellerData = seller.status === 'success' ? seller.data : null
  const name = sellerDisplayName(sellerData) ?? (seller.status === 'loading' ? null : 'Private seller')
  const ratingData = rating.status === 'success' ? rating.data : null
  const location = parseLocation(offer.location)
  const isOwnOffer = user !== null && user.id === offer.sellerId
  const canRate = user !== null && !isOwnOffer && Boolean(offer.sellerId)

  return (
    <section aria-labelledby="seller-heading" className="rounded-xl border border-border bg-surface p-5">
      <h2 id="seller-heading" className="text-xs font-semibold uppercase tracking-wider text-muted">
        Seller
      </h2>

      <div className="mt-3 flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/15 text-lg font-bold text-accent" aria-hidden="true">
          {(name ?? '?').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          {name === null ? (
            <div className="h-5 w-32 animate-pulse rounded bg-border/60" />
          ) : (
            <p className="truncate font-semibold">{name}</p>
          )}
          {sellerData?.username && <p className="truncate text-sm text-muted">@{sellerData.username}</p>}
        </div>
      </div>

      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted">Rating</dt>
          <dd className="flex items-center gap-2">
            {ratingData ? (
              <>
                <StarRating value={ratingData.rating} className="h-4 w-4" />
                <span className="text-muted">
                  {ratingData.rating.toFixed(1)} ({ratingData.numOfRatings})
                </span>
              </>
            ) : (
              <span className="text-muted">{rating.status === 'loading' ? '…' : 'No ratings yet'}</span>
            )}
          </dd>
        </div>
        {sellerData?.numOfOfferedCars !== null && sellerData?.numOfOfferedCars !== undefined && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Offers</dt>
            <dd>{sellerData.numOfOfferedCars}</dd>
          </div>
        )}
        {(location.label || location.mapUrl) && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted">Location</dt>
            <dd className="min-w-0 truncate text-right">
              {location.mapUrl ? (
                <a href={location.mapUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                  {location.label ?? 'Show on map'}
                </a>
              ) : (
                location.label
              )}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-5 flex flex-col gap-2">
        <ContactButton sellerUsername={sellerData?.username ?? null} sellerId={offer.sellerId} isOwnOffer={isOwnOffer} />
        {canRate && (
          <button
            type="button"
            onClick={() => setRateOpen(true)}
            className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium text-text transition hover:border-muted"
          >
            Rate seller
          </button>
        )}
      </div>

      {rateOpen && (
        <RateSellerDialog
          sellerId={offer.sellerId}
          sellerName={name ?? 'Seller'}
          currentRating={ratingData?.rating ?? null}
          onClose={() => setRateOpen(false)}
          onRated={() => setRatingVersion((v) => v + 1)}
        />
      )}
    </section>
  )
}
