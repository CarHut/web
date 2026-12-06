import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { savedSearchesApi } from '../../api/endpoints'
import type { NewSavedSearch } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { paths } from '../../routes/paths'
import type { SearchQuery } from '../../search/searchQuery'

const toSavedSearch = (query: SearchQuery, sortBy: string, perPage: number): NewSavedSearch => ({
  sortBy: sortBy || null,
  offersPerPage: perPage,
  brandsAndModels: query.models.length > 0 ? query.models : query.brand ? [{ brand: query.brand, model: query.model || null }] : [],
  priceFrom: query.priceFrom || null,
  priceTo: query.priceTo || null,
  mileageFrom: query.mileageFrom || null,
  mileageTo: query.mileageTo || null,
  fuelType: query.fuelType || null,
  gearboxType: query.gearbox || null,
  powertrainType: query.powertrain || null,
  powerFrom: query.powerFrom || null,
  powerTo: query.powerTo || null,
})

type Status = 'idle' | 'saving' | 'saved' | 'error'

export function SaveSearchButton({ query, sortBy, perPage }: { query: SearchQuery; sortBy: string; perPage: number }) {
  const { isLoggedIn } = useAuth()
  const location = useLocation()
  const [status, setStatus] = useState<Status>('idle')

  const className =
    'flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:border-accent disabled:opacity-60'

  if (!isLoggedIn) {
    return (
      <Link to={paths.login} state={{ from: location.pathname + location.search }} className={className}>
        Log in to save this search
      </Link>
    )
  }

  const save = async () => {
    setStatus('saving')
    try {
      await savedSearchesApi.add(toSavedSearch(query, sortBy, perPage))
      setStatus('saved')
    } catch {
      setStatus('error')
    }
    setTimeout(() => setStatus('idle'), 4000)
  }

  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={save} disabled={status === 'saving'} className={className}>
        {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Search saved ✓' : 'Save this search'}
      </button>
      <span role="status" className="text-sm text-red-400">
        {status === 'error' ? 'Could not save the search.' : ''}
      </span>
    </div>
  )
}
