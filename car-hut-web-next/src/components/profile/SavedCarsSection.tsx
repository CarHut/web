import { useState } from 'react'
import { Link } from 'react-router-dom'
import { savedCarsApi } from '../../api/endpoints'
import { useAuth } from '../../auth/useAuth'
import { compareList, MAX_COMPARE, useCompareList } from '../../compare/compareList'
import { useAsync } from '../../hooks/useAsync'
import { usePageParam } from '../../hooks/usePageParam'
import { paths } from '../../routes/paths'
import { OfferListItem, OfferListItemSkeleton } from '../offers/OfferListItem'
import { EmptyState, Notice } from '../ui/Notice'
import { Pagination } from '../searchlist/Pagination'
import { PageOutOfRange } from './PageOutOfRange'
import { SectionHeader } from './SectionHeader'
import { primaryLinkButton, secondaryButton } from './styles'

/** Saved cars per page. */
const PAGE_SIZE = 10

/** Saved cars with remove (port of SavedCars), a page at a time. */
export function SavedCarsSection() {
  const { user } = useAuth()
  const [page, setPage] = usePageParam()
  const [version, setVersion] = useState(0)
  const saved = useAsync(
    () => savedCarsApi.listPage(page, PAGE_SIZE),
    user ? `saved-cars:${user.id}:${page}:${version}` : null,
  )
  const compared = useCompareList()
  const [pending, setPending] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const remove = async (id: string) => {
    setError(null)
    setPending((p) => new Set(p).add(id))
    try {
      await savedCarsApi.remove(id)
      // reload the page: the next car moves up; an emptied last page moves back (PageOutOfRange)
      setVersion((v) => v + 1)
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

  const data = saved.status === 'success' ? saved.data : null
  const offers = data?.items ?? []

  return (
    <>
      <SectionHeader
        title="Saved cars"
        description={data ? `${data.totalItems} saved car${data.totalItems === 1 ? '' : 's'}` : 'Cars you marked with the heart.'}
      />
      {data && <PageOutOfRange page={page} totalPages={data.totalPages} onChange={setPage} />}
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
      {data && data.totalItems === 0 && (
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
      {data && (
        <div className="mt-6">
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </>
  )
}
