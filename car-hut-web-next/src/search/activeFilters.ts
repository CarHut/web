import { formatMileage, formatPrice } from '../utils/format'
import {
  BODY_TYPE_CHIPS,
  DOOR_OPTIONS,
  SEAT_OPTIONS,
  powertrainLabel,
} from './options'
import type { SearchQuery } from './searchQuery'

export interface ActiveFilter {
  key: string
  label: string
  remove: (query: SearchQuery) => SearchQuery
}

type RangeKeys = [keyof SearchQuery, keyof SearchQuery]

const optionLabel = (options: { value: string; label: string }[], value: string) =>
  options.find((o) => o.value === value)?.label ?? value

const range = (
  query: SearchQuery,
  [fromKey, toKey]: RangeKeys,
  name: string,
  format: (v: string) => string,
): ActiveFilter | null => {
  const from = query[fromKey] as string
  const to = query[toKey] as string
  if (!from && !to) {
    return null
  }
  const label = from && to ? `${format(from)} – ${format(to)}` : from ? `from ${format(from)}` : `up to ${format(to)}`
  return { key: name, label: `${name} ${label}`, remove: (q) => ({ ...q, [fromKey]: '', [toKey]: '', page: '' }) }
}

/** Removable chips describing the filters in the query. */
export function activeFilters(query: SearchQuery): ActiveFilter[] {
  const chips: (ActiveFilter | null)[] = []

  const pairs = query.models.length > 0 ? query.models : query.brand ? [{ brand: query.brand, model: query.model || null }] : []
  pairs.forEach((pair, index) => {
    chips.push({
      key: `model-${index}`,
      label: [pair.brand, pair.model].filter(Boolean).join(' '),
      remove: (q) => {
        const models = q.models.filter((_, i) => i !== index)
        const first = models[0]
        return { ...q, models, brand: first?.brand ?? '', model: first?.model ?? '', page: '' }
      },
    })
  })

  chips.push(range(query, ['priceFrom', 'priceTo'], 'Price', formatPrice))
  chips.push(range(query, ['mileageFrom', 'mileageTo'], 'Mileage', (v) => formatMileage(v) ?? v))
  chips.push(range(query, ['registrationFrom', 'registrationTo'], 'Year', (v) => v))
  chips.push(range(query, ['powerFrom', 'powerTo'], 'Power', (v) => `${v} kW`))
  chips.push(range(query, ['displacementFrom', 'displacementTo'], 'Engine', (v) => `${v} cm³`))

  const single = (key: keyof SearchQuery, label: (v: string) => string) => {
    const value = query[key] as string
    if (value) {
      chips.push({ key, label: label(value), remove: (q) => ({ ...q, [key]: '', page: '' }) })
    }
  }
  single('fuelType', (v) => v)
  single('gearbox', (v) => `${v} gearbox`)
  single('powertrain', powertrainLabel)
  single('seatingConfig', (v) => `${optionLabel(SEAT_OPTIONS, v)} seats`)
  single('doors', (v) => `${optionLabel(DOOR_OPTIONS, v)} doors`)
  single('location', (v) => v)

  for (const chip of BODY_TYPE_CHIPS) {
    if (chip.values.some((v) => query.carTypes.includes(v))) {
      chips.push({
        key: `body-${chip.label}`,
        label: chip.label,
        remove: (q) => ({ ...q, carTypes: q.carTypes.filter((v) => !chip.values.includes(v)), page: '' }),
      })
    }
  }
  // Body types from old URLs that no chip covers.
  const covered = new Set(BODY_TYPE_CHIPS.flatMap((c) => c.values))
  for (const value of query.carTypes.filter((v) => !covered.has(v))) {
    chips.push({
      key: `body-${value}`,
      label: value,
      remove: (q) => ({ ...q, carTypes: q.carTypes.filter((v) => v !== value), page: '' }),
    })
  }

  return chips.filter((c): c is ActiveFilter => c !== null)
}
