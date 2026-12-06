/**
 * Price statistics on the compare page: filter state (kept in the URL), the request for
 * POST /api/offers/statistics and the filter for the matching offers.
 */
import type { ComparisonGraphsData, ComparisonRequest, OfferFilterModel } from '../api/types'

export interface StatsFilter {
  brand: string
  model: string
  fuel: string
  yearFrom: string
  yearTo: string
  priceFrom: string
  priceTo: string
  mileageFrom: string
  mileageTo: string
  powerFrom: string
  powerTo: string
  displacementFrom: string
  displacementTo: string
  /** yyyy-mm-dd */
  dateFrom: string
  dateTo: string
  /** Number of periods the date range is split into (2–15). */
  points: string
}

export const MIN_POINTS = 2
export const MAX_POINTS = 15

const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const TODAY = new Date()
export const TODAY_ISO = isoDate(TODAY)

export const monthsAgo = (months: number) => {
  const d = new Date(TODAY)
  d.setMonth(d.getMonth() - months)
  return isoDate(d)
}

export const DATE_PRESETS = [
  { label: '3 months', from: monthsAgo(3) },
  { label: '1 year', from: monthsAgo(12) },
  { label: '2 years', from: monthsAgo(24) },
  { label: '5 years', from: monthsAgo(60) },
]

export const DEFAULT_FILTER: StatsFilter = {
  brand: '',
  model: '',
  fuel: '',
  yearFrom: '',
  yearTo: '',
  priceFrom: '',
  priceTo: '',
  mileageFrom: '',
  mileageTo: '',
  powerFrom: '',
  powerTo: '',
  displacementFrom: '',
  displacementTo: '',
  dateFrom: monthsAgo(24),
  dateTo: TODAY_ISO,
  points: '6',
}

/** Short URL keys, so a statistics view can be bookmarked and shared. */
const URL_KEYS: Record<keyof StatsFilter, string> = {
  brand: 'brand',
  model: 'model',
  fuel: 'fuel',
  yearFrom: 'yearFrom',
  yearTo: 'yearTo',
  priceFrom: 'priceFrom',
  priceTo: 'priceTo',
  mileageFrom: 'mileageFrom',
  mileageTo: 'mileageTo',
  powerFrom: 'powerFrom',
  powerTo: 'powerTo',
  displacementFrom: 'dispFrom',
  displacementTo: 'dispTo',
  dateFrom: 'from',
  dateTo: 'to',
  points: 'points',
}

const FIELDS = Object.keys(URL_KEYS) as Array<keyof StatsFilter>

export const filterFromParams = (params: URLSearchParams): StatsFilter => {
  const filter = { ...DEFAULT_FILTER }
  for (const field of FIELDS) {
    const value = params.get(URL_KEYS[field])
    if (value !== null) {
      filter[field] = value
    }
  }
  return filter
}

/** Writes only the values that differ from the defaults. */
export const filterToParams = (filter: StatsFilter): URLSearchParams => {
  const params = new URLSearchParams()
  for (const field of FIELDS) {
    if (filter[field] !== DEFAULT_FILTER[field]) {
      params.set(URL_KEYS[field], filter[field])
    }
  }
  return params
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** Problem that stops the statistics from loading, or null. */
export const filterProblem = (filter: StatsFilter): string | null => {
  if (!DATE_PATTERN.test(filter.dateFrom) || !DATE_PATTERN.test(filter.dateTo)) {
    return 'Choose both dates of the period.'
  }
  if (filter.dateFrom >= filter.dateTo) {
    return 'The start of the period must be before its end.'
  }
  const points = Number(filter.points)
  if (!Number.isInteger(points) || points < MIN_POINTS || points > MAX_POINTS) {
    return `Choose between ${MIN_POINTS} and ${MAX_POINTS} points.`
  }
  return null
}

const orNull = (value: string) => (value === '' ? null : value)

export interface CatalogIds {
  brandId: number | null
  modelId: number | null
}

export const toComparisonRequest = (filter: StatsFilter, ids: CatalogIds): ComparisonRequest => ({
  brand: ids.brandId === null ? null : String(ids.brandId),
  model: ids.modelId === null ? null : String(ids.modelId),
  fuel: orNull(filter.fuel),
  yearFrom: orNull(filter.yearFrom),
  yearTo: orNull(filter.yearTo),
  priceFrom: orNull(filter.priceFrom),
  priceTo: orNull(filter.priceTo),
  mileageFrom: orNull(filter.mileageFrom),
  mileageTo: orNull(filter.mileageTo),
  powerFrom: orNull(filter.powerFrom),
  powerTo: orNull(filter.powerTo),
  displacementFrom: orNull(filter.displacementFrom),
  displacementTo: orNull(filter.displacementTo),
  dateRangeFrom: filter.dateFrom,
  dateRangeTo: filter.dateTo,
  numOfLabels: Number(filter.points),
})

/** Same filter for the offer searches (only active offers come back from those). */
export const toOfferFilter = (filter: StatsFilter, ids: CatalogIds): OfferFilterModel => ({
  brandId: ids.brandId === null ? null : String(ids.brandId),
  modelId: ids.modelId === null ? null : String(ids.modelId),
  priceFrom: orNull(filter.priceFrom),
  priceTo: orNull(filter.priceTo),
  mileageFrom: orNull(filter.mileageFrom),
  mileageTo: orNull(filter.mileageTo),
  yearFrom: orNull(filter.yearFrom),
  yearTo: orNull(filter.yearTo),
  location: null,
  fuel: orNull(filter.fuel),
  powerFrom: orNull(filter.powerFrom),
  powerTo: orNull(filter.powerTo),
  displacementFrom: orNull(filter.displacementFrom),
  displacementTo: orNull(filter.displacementTo),
  gearbox: null,
  drivetrain: null,
  models: [],
  bodyTypes: [],
  dateFrom: filter.dateFrom,
  dateTo: filter.dateTo,
})

// ---------------------------------------------------------------- chart data

export type ChartKey = 'median' | 'minMax' | 'priceDistribution' | 'priceFluctuation' | 'offersVolume'

export const CHARTS: Array<{ key: ChartKey; title: string; description: string }> = [
  { key: 'median', title: 'Median price', description: 'The middle price of the offers added in each period.' },
  { key: 'minMax', title: 'Cheapest and most expensive', description: 'Lowest and highest price in each period.' },
  {
    key: 'priceFluctuation',
    title: 'Price change',
    description: 'How the average price moved from one period to the next.',
  },
  { key: 'priceDistribution', title: 'Price distribution', description: 'Offers in the low, mid and high price range.' },
  { key: 'offersVolume', title: 'Offers added', description: 'How many offers were added in each period.' },
]

const meaningful = (v: number | null | undefined) => v !== null && v !== undefined && v !== 0

/** Whether a chart has anything to draw (all-null / all-zero series show an empty state). */
export const chartHasData = (data: ComparisonGraphsData | null, key: ChartKey): boolean => {
  if (!data) {
    return false
  }
  switch (key) {
    case 'median':
      return (data.median?.medianPrices ?? []).some(meaningful)
    case 'minMax':
      return (data.minMax?.minMaxData ?? []).some(([min, max]) => meaningful(min) || meaningful(max))
    case 'priceDistribution':
      return (data.priceDistribution?.priceDistributionData ?? []).some((row) => row.some(meaningful))
    case 'priceFluctuation':
      return (data.priceFluctuation?.priceFluctuationData ?? []).some((p) => p.priceFrom !== null && p.priceTo !== null && p.priceTo > 0)
    case 'offersVolume':
      return (data.offersVolume?.offerVolumes ?? []).some(meaningful)
  }
}

/** A chart point the user picked: lists the offers at that price. */
export type PricePoint =
  | { type: 'median'; value: number; label: string }
  | { type: 'min' | 'max'; value: number; label: string }

const nf = new Intl.NumberFormat('en-US')
export const euro = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${nf.format(value).replace(/,/g, ' ')} €`

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const formatDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime()) ? iso : dateFormat.format(d)
}
