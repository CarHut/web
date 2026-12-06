import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { catalogApi, offersApi } from '../../api/endpoints'
import { useAsync } from '../../hooks/useAsync'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import {
  FALLBACK_FUEL_TYPES,
  MILEAGE_OPTIONS,
  PRICE_OPTIONS,
  REGISTRATION_YEAR_OPTIONS,
  type Option,
} from '../../search/options'
import { emptySearchQuery, toSearchFilter, toSearchParams, type SearchQuery } from '../../search/searchQuery'
import { paths } from '../../routes/paths'
import { SelectField } from '../ui/SelectField'
import { BodyTypeChips } from './BodyTypeChips'

const toOptions = (values: string[]): Option[] => values.map((v) => ({ value: v, label: v }))

type QuickSearch = Pick<
  SearchQuery,
  'brand' | 'model' | 'priceTo' | 'mileageTo' | 'registrationFrom' | 'fuelType' | 'carTypes'
>

const initialQuickSearch: QuickSearch = {
  brand: '',
  model: '',
  priceTo: '',
  mileageTo: '',
  registrationFrom: '',
  fuelType: '',
  carTypes: [],
}

/** Full search query for the URL (same parameter names as the old app). */
const toQuery = (search: QuickSearch): SearchQuery => ({
  ...emptySearchQuery,
  ...search,
  models: search.brand ? [{ brand: search.brand, model: search.model || null }] : [],
})

const countFormat = new Intl.NumberFormat('en-US')

export function SearchCard() {
  const navigate = useNavigate()
  const [search, setSearch] = useState<QuickSearch>(initialQuickSearch)
  const set = <K extends keyof QuickSearch>(key: K, value: QuickSearch[K]) =>
    setSearch((s) => ({ ...s, [key]: value }))

  const brands = useAsync(() => catalogApi.getBrands(), 'brands')
  const models = useAsync(
    () => catalogApi.getModelsByBrandName(search.brand),
    search.brand ? `models:${search.brand}` : null,
  )
  const fuelTypes = useAsync(() => catalogApi.getFuelTypes(), 'fuel-types')

  const brandOptions = useMemo<Option[]>(
    () =>
      brands.status === 'success'
        ? [...brands.data].sort((a, b) => a.brand.localeCompare(b.brand)).map((b) => ({ value: b.brand, label: b.brand }))
        : [],
    [brands.status, brands.data],
  )
  const modelOptions = useMemo<Option[]>(
    () =>
      models.status === 'success'
        ? [...models.data].sort((a, b) => a.model.localeCompare(b.model)).map((m) => ({ value: m.model, label: m.model }))
        : [],
    [models.status, models.data],
  )
  const fuelOptions = toOptions(fuelTypes.status === 'success' ? fuelTypes.data : FALLBACK_FUEL_TYPES)

  // Live offer count for the button, after the user stops changing filters.
  const query = toQuery(search)
  const countKey = useDebouncedValue(toSearchParams(query).toString(), 300)
  const count = useAsync(() => offersApi.count(toSearchFilter(query)), `count:${countKey}`)

  const queryString = toSearchParams(query).toString()
  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    navigate(`${paths.searchList}${queryString ? `?${queryString}` : ''}`)
  }

  const buttonLabel =
    count.status === 'success'
      ? `Show ${countFormat.format(count.data)} ${count.data === 1 ? 'offer' : 'offers'}`
      : 'Show offers'

  return (
    <form
      onSubmit={onSubmit}
      aria-label="Search offers"
      className="mx-auto w-full max-w-[1040px] rounded-[20px] border border-border bg-surface p-4 shadow-2xl shadow-black/30 sm:p-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SelectField
          label="Brand"
          value={search.brand}
          onChange={(brand) => setSearch((s) => ({ ...s, brand, model: '' }))}
          options={brandOptions}
          placeholder={brands.status === 'loading' ? 'Loading brands…' : 'Any brand'}
          hint={brands.status === 'error' ? 'Brands could not be loaded.' : undefined}
        />
        <SelectField
          label="Model"
          value={search.model}
          onChange={(model) => set('model', model)}
          options={modelOptions}
          disabled={!search.brand}
          placeholder={!search.brand ? 'Choose a brand first' : models.status === 'loading' ? 'Loading models…' : 'Any model'}
        />
        <SelectField
          label="Price up to"
          value={search.priceTo}
          onChange={(v) => set('priceTo', v)}
          options={PRICE_OPTIONS}
          placeholder="Any price"
        />
        <SelectField
          label="Mileage up to"
          value={search.mileageTo}
          onChange={(v) => set('mileageTo', v)}
          options={MILEAGE_OPTIONS}
          placeholder="Any mileage"
        />
        <SelectField
          label="First registration from"
          value={search.registrationFrom}
          onChange={(v) => set('registrationFrom', v)}
          options={REGISTRATION_YEAR_OPTIONS}
          placeholder="Any year"
        />
        <SelectField
          label="Fuel"
          value={search.fuelType}
          onChange={(v) => set('fuelType', v)}
          options={fuelOptions}
          placeholder="Any fuel"
        />
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          aria-live="polite"
          className="min-h-12 flex-1 rounded-xl bg-accent px-6 text-base font-semibold text-accent-on transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          {buttonLabel}
        </button>
        <Link
          to={`${paths.moreFilters}${queryString ? `?${queryString}` : ''}`}
          className="flex min-h-12 items-center justify-center rounded-xl border border-border px-6 font-medium text-text transition hover:border-accent"
        >
          More filters
        </Link>
      </div>

      <div className="mt-5">
        <BodyTypeChips selected={search.carTypes} onChange={(carTypes) => set('carTypes', carTypes)} />
      </div>
    </form>
  )
}
