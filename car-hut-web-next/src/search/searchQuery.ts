/*
 * Search state <-> URL query, using the same parameter names as the old app
 * (its StateUtil.flattenState output, read back by SearchList's parseQuery):
 * brand, model, price_priceFrom, price_priceTo, mileage_mileageFrom, mileage_mileageTo,
 * registration_registrationFrom, registration_registrationTo, fuelType, powertrain, gearbox,
 * power_powerFrom, power_powerTo, displacement_displacementFrom, displacement_displacementTo,
 * location, postalCode, seatingConfig, doors, models (JSON), carTypes (JSON).
 * New in this app: sortBy, offersPerPage, page.
 */
import type { BrandModelPair, SearchFilter } from '../api/types'

export interface SearchQuery {
  brand: string
  model: string
  priceFrom: string
  priceTo: string
  mileageFrom: string
  mileageTo: string
  registrationFrom: string
  registrationTo: string
  fuelType: string
  powertrain: string
  gearbox: string
  powerFrom: string
  powerTo: string
  displacementFrom: string
  displacementTo: string
  location: string
  postalCode: string
  /** Not filtered by the backend yet (kept for the old URLs). */
  seatingConfig: string
  /** Not filtered by the backend yet (kept for the old URLs). */
  doors: string
  /** Sort code (PFL, PFH, ...). */
  sortBy: string
  offersPerPage: string
  page: string
  models: BrandModelPair[]
  carTypes: string[]
}

export const emptySearchQuery: SearchQuery = {
  brand: '',
  model: '',
  priceFrom: '',
  priceTo: '',
  mileageFrom: '',
  mileageTo: '',
  registrationFrom: '',
  registrationTo: '',
  fuelType: '',
  powertrain: '',
  gearbox: '',
  powerFrom: '',
  powerTo: '',
  displacementFrom: '',
  displacementTo: '',
  location: '',
  postalCode: '',
  seatingConfig: '',
  doors: '',
  sortBy: '',
  offersPerPage: '',
  page: '',
  models: [],
  carTypes: [],
}

type ScalarKey = Exclude<keyof SearchQuery, 'models' | 'carTypes'>

/** Query parameter name of each scalar field (old app names). */
const PARAM_NAMES: Record<ScalarKey, string> = {
  brand: 'brand',
  model: 'model',
  priceFrom: 'price_priceFrom',
  priceTo: 'price_priceTo',
  mileageFrom: 'mileage_mileageFrom',
  mileageTo: 'mileage_mileageTo',
  registrationFrom: 'registration_registrationFrom',
  registrationTo: 'registration_registrationTo',
  fuelType: 'fuelType',
  powertrain: 'powertrain',
  gearbox: 'gearbox',
  powerFrom: 'power_powerFrom',
  powerTo: 'power_powerTo',
  displacementFrom: 'displacement_displacementFrom',
  displacementTo: 'displacement_displacementTo',
  location: 'location',
  postalCode: 'postalCode',
  seatingConfig: 'seatingConfig',
  doors: 'doors',
  sortBy: 'sortBy',
  offersPerPage: 'offersPerPage',
  page: 'page',
}

const SCALAR_KEYS = Object.keys(PARAM_NAMES) as ScalarKey[]

const parseJsonArray = <T>(raw: string | null): T[] => {
  if (!raw) {
    return []
  }
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? (value as T[]) : []
  } catch {
    return []
  }
}

/** Builds the query string (without "?"); empty values are left out. */
export function toSearchParams(query: Partial<SearchQuery>): URLSearchParams {
  const params = new URLSearchParams()
  for (const key of SCALAR_KEYS) {
    const value = query[key]
    if (value) {
      params.set(PARAM_NAMES[key], value)
    }
  }
  const models = (query.models ?? []).filter((m) => m.brand)
  if (models.length > 0) {
    params.set('models', JSON.stringify(models))
  }
  if (query.carTypes && query.carTypes.length > 0) {
    params.set('carTypes', JSON.stringify(query.carTypes))
  }
  return params
}

export function parseSearchParams(params: URLSearchParams): SearchQuery {
  const query: SearchQuery = { ...emptySearchQuery }
  for (const key of SCALAR_KEYS) {
    const value = params.get(PARAM_NAMES[key])
    query[key] = value && value !== 'null' ? value : ''
  }
  query.models = parseJsonArray<BrandModelPair>(params.get('models'))
  query.carTypes = parseJsonArray<string>(params.get('carTypes'))
  return query
}

/** Search query -> the filter object the API layer turns into an OfferFilterModel. */
export function toSearchFilter(query: Partial<SearchQuery>): SearchFilter {
  return {
    brand: query.brand || null,
    model: query.model || null,
    models: query.models ?? [],
    priceFrom: query.priceFrom || null,
    priceTo: query.priceTo || null,
    mileageFrom: query.mileageFrom || null,
    mileageTo: query.mileageTo || null,
    registrationFrom: query.registrationFrom || null,
    registrationTo: query.registrationTo || null,
    location: query.location || null,
    fuelType: query.fuelType || null,
    powerFrom: query.powerFrom || null,
    powerTo: query.powerTo || null,
    displacementFrom: query.displacementFrom || null,
    displacementTo: query.displacementTo || null,
    gearbox: query.gearbox || null,
    powertrain: query.powertrain || null,
    carTypes: query.carTypes ?? [],
  }
}

/** Sets brand and model and keeps the old app's `models` list in step. */
export function withBrandModel(query: SearchQuery, brand: string, model: string): SearchQuery {
  return { ...query, brand, model, models: brand ? [{ brand, model: model || null }] : [], page: '' }
}

/** Query string of the filters only (without sort and paging), e.g. for counting. */
export function filterKey(query: SearchQuery): string {
  return toSearchParams({ ...query, sortBy: '', offersPerPage: '', page: '' }).toString()
}
