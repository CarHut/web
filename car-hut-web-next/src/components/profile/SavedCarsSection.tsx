import { useState } from 'react'
import { Link } from 'react-router-dom'
import { savedCarsApi } from '../../api/endpoints'
import { useAuth } from '../../auth/useAuth'
import { compareList, MAX_COMPARE, useCompareList } from '../../compare/compareList'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { OfferListItem, OfferListItemSkeleton } from '../offers/OfferListItem'
import { EmptyState, Notice } from '../ui/Notice'
import { SectionHeader } from './SectionHeader'
import { primaryLinkButton, secondaryButton } from './styles'

/** Saved cars with remove (port of SavedCars). */
export function SavedCarsSection() {
  const { user } = useAuth()
  const saved = useAsync(() => savedCarsApi.list(), user ? `saved-cars:${user.id}` : null)
  const compared = useCompareList()
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [pending, setPending] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const remove = async (id: string) => {
    setError(null)
    setPending((p) => new Set(p).add(id))
    try {
      await savedCarsApi.remove(id)
      setRemoved((r) => new Set(r).add(id))
    } catch {
      setError('Cannot remove the car right now. Please try again.')
    } finally {
      setPending((p) => {
        const next = new Set(p)
        next.delete(id)
        return next
      })
    }
  }

  const offers = saved.status === 'success' ? saved.data.filter((o) => !removed.has(o.id)) : []

  return (
    <>
      <SectionHeader
        title="Saved cars"
        description={saved.status === 'success' ? `${offers.length} saved car${offers.length === 1 ? '' : 's'}` : 'Cars you marked with the heart.'}
      />
      {error && <Notice tone="error" className="mb-4">{error}</Notice>}
      {saved.status === 'loading' && (
        <div className="space-y-4">
          <OfferListItemSkeleton />
          <OfferListItemSkeleton />
        </div>
      )}
      {saved.status === 'error' && (
        <EmptyState
          title="Cannot load your saved cars"
          text="Please try again in a moment."
          action={
            <button type="button" onClick={saved.reload} className={secondaryButton}>
              Try again
            </button>
          }
        />
      )}
      {saved.status === 'success' && offers.length === 0 && (
        <EmptyState
          title="No saved cars yet"
          text="Tap the heart on any offer to keep it here."
          action={
            <Link to={paths.searchList} className={primaryLinkButton}>
              Browse cars
            </Link>
          }
        />
      )}
      {offers.length > 0 && (
        <ul className="space-y-4">
          {offers.map((offer) => {
            const inCompare = compared.includes(offer.id)
            return (
              <li key={offer.id}>
                <OfferListItem
                  offer={offer}
                  saved={{ isSaved: true, pending: pending.has(offer.id), onToggle: () => void remove(offer.id) }}
                  compare={{
                    selected: inCompare,
                    disabled: !inCompare && compared.length >= MAX_COMPARE,
                    onToggle: () => compareList.toggle(offer.id),
                  }}
                />
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
