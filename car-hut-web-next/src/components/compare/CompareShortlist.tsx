import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { imagesApi, offersApi } from '../../api/endpoints'
import type { Offer } from '../../api/types'
import { compareList, MAX_COMPARE, useCompareList } from '../../compare/compareList'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { formatMileage, formatPrice } from '../../utils/format'
import { clean, formatDrivetrain, formatPower, parseLocation } from '../../utils/offerDetails'
import { Notice, Spinner } from '../ui/Notice'

type Best = 'low' | 'high'

interface Row {
  label: string
  value: (offer: Offer) => ReactNode
  /** Numeric value to mark the best offer in the row. */
  number?: (offer: Offer) => number | null
  best?: Best
}

const num = (value: string | null | undefined): number | null => {
  const v = clean(value)
  if (v === null) return null
  const n = Number(v.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) && n > 0 ? n : null
}

const ROWS: Row[] = [
  { label: 'Price', value: (o) => formatPrice(o.price), number: (o) => num(o.price), best: 'low' },
  { label: 'First registration', value: (o) => clean(o.year), number: (o) => num(o.year), best: 'high' },
  { label: 'Mileage', value: (o) => formatMileage(o.mileage), number: (o) => num(o.mileage), best: 'low' },
  { label: 'Power', value: (o) => formatPower(o.power), number: (o) => num(o.power), best: 'high' },
  { label: 'Fuel', value: (o) => clean(o.fuel) },
  { label: 'Gearbox', value: (o) => clean(o.gearbox) },
  { label: 'Drivetrain', value: (o) => formatDrivetrain(o.drivetrain) },
  { label: 'Body', value: (o) => clean(o.bodyType) },
  { label: 'Location', value: (o) => parseLocation(o.location).label },
]

function Thumb({ offerId, alt }: { offerId: string; alt: string }) {
  const image = useAsync(() => imagesApi.getFirstDataUrl(offerId), `image:${offerId}`)
  return (
    <div className="h-24 w-full overflow-hidden rounded-lg bg-bg sm:h-32">
      {image.status === 'success' && image.data ? (
        <img src={image.data} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-xs text-muted">{image.status === 'loading' ? '' : 'No photo'}</div>
      )}
    </div>
  )
}

const loadOffers = async (ids: string[]) => {
  const results = await Promise.allSettled(ids.map((id) => offersApi.getById(id)))
  return results.map((r, i) => ({ id: ids[i], offer: r.status === 'fulfilled' ? r.value : null }))
}

/** Offers the user picked with "Compare" in the search, side by side; the best value per row is marked. */
export function CompareShortlist() {
  const ids = useCompareList()
  const offers = useAsync(() => loadOffers(ids), ids.length > 0 ? `compare:${ids.join(',')}` : null)

  if (ids.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted">
        <p className="font-medium text-text">Compare cars side by side</p>
        <p className="mt-1">
          Tick “Compare” on up to {MAX_COMPARE} offers in the{' '}
          <Link to={paths.searchList} className="font-semibold text-accent hover:underline">
            search results
          </Link>{' '}
          or in the list below, and they show up here.
        </p>
      </div>
    )
  }

  const loaded = offers.status === 'success' ? offers.data.filter((e): e is { id: string; offer: Offer } => e.offer !== null) : []
  const missing = offers.status === 'success' ? offers.data.filter((e) => e.offer === null).map((e) => e.id) : []

  const bestIn = (row: Row): string | null => {
    if (!row.number || !row.best || loaded.length < 2) return null
    let bestId: string | null = null
    let bestValue: number | null = null
    for (const { id, offer } of loaded) {
      const v = row.number(offer)
      if (v === null) continue
      if (bestValue === null || (row.best === 'low' ? v < bestValue : v > bestValue)) {
        bestValue = v
        bestId = id
      }
    }
    return bestId
  }

  return (
    <section aria-labelledby="shortlist-title" className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="shortlist-title" className="text-lg font-semibold">
          Your shortlist ({ids.length}/{MAX_COMPARE})
        </h2>
        <button type="button" onClick={() => compareList.clear()} className="min-h-11 text-sm font-semibold text-accent hover:underline">
          Clear all
        </button>
      </div>

      {offers.status === 'loading' && (
        <div className="mt-4">
          <Spinner label="Loading the shortlist" />
        </div>
      )}
      {offers.status === 'error' && (
        <Notice tone="error" className="mt-4">
          The shortlist could not be loaded.{' '}
          <button type="button" onClick={offers.reload} className="font-semibold underline">
            Try again
          </button>
        </Notice>
      )}
      {missing.length > 0 && (
        <Notice tone="info" className="mt-4">
          {missing.length === 1 ? 'One offer' : `${missing.length} offers`} could not be found any more.{' '}
          <button type="button" onClick={() => missing.forEach((id) => compareList.toggle(id))} className="font-semibold text-accent underline">
            Remove from the list
          </button>
        </Notice>
      )}

      {loaded.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[30rem] table-fixed border-collapse text-sm">
            <caption className="sr-only">Shortlisted offers compared; the best value in a row is marked “best”.</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-24 bg-surface sm:w-40">
                  <span className="sr-only">Attribute</span>
                </th>
                {loaded.map(({ id, offer }) => (
                  <th key={id} scope="col" className="px-2 pb-3 text-left align-top font-normal">
                    <Thumb offerId={id} alt="" />
                    <Link
                      to={`${paths.carOffer}?carId=${encodeURIComponent(id)}`}
                      className="mt-2 line-clamp-2 font-semibold text-text hover:text-accent"
                    >
                      {offer.header}
                    </Link>
                    {offer.active === false && <span className="mt-1 inline-block rounded-full bg-border px-2 py-0.5 text-xs text-muted">Removed</span>}
                    <button
                      type="button"
                      onClick={() => compareList.toggle(id)}
                      className="mt-1 block min-h-9 text-xs font-medium text-muted hover:text-text"
                      aria-label={`Remove ${offer.header} from the shortlist`}
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => {
                const best = bestIn(row)
                return (
                  <tr key={row.label} className="border-t border-border/60">
                    <th scope="row" className="sticky left-0 z-10 bg-surface py-2 pr-2 text-left font-normal text-muted">
                      {row.label}
                    </th>
                    {loaded.map(({ id, offer }) => (
                      <td key={id} className={`px-2 py-2 ${best === id ? 'font-semibold text-accent' : ''}`}>
                        {row.value(offer) ?? <span className="text-muted">—</span>}
                        {best === id && <span className="ml-1 text-xs font-normal">(best)</span>}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
