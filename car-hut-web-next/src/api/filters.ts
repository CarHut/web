import type {
  Brand,
  BrandModelPair,
  Model,
  OfferFilterModel,
  SearchFilter,
  SortCode,
  SortField,
  SortOrder,
} from './types'

type Loose = string | number | null | undefined

const emptyToNull = (value: Loose): string | null =>
  value === undefined || value === null || value === '' || value === 'null' ? null : String(value)

const toNumberString = (value: Loose): string | null => {
  const v = emptyToNull(value)
  if (v === null) {
    return null
  }
  const digits = v.replace(/[^0-9]/g, '')
  return digits === '' ? null : digits
}

export interface CatalogLookup {
  getBrands: () => Promise<Brand[]>
  getModels: (brandId: string) => Promise<Model[]>
}

const resolveBrandId = async (catalog: CatalogLookup, brand: Loose): Promise<string | null> => {
  const value = emptyToNull(brand)
  if (value === null) {
    return null
  }
  if (/^\d+$/.test(value)) {
    return value
  }
  const brands = await catalog.getBrands()
  const found = brands.find((b) => b.brand.toLowerCase() === value.toLowerCase())
  return found ? String(found.id) : null
}

const resolveModelId = async (
  catalog: CatalogLookup,
  brandId: string | null,
  model: Loose,
): Promise<string | null> => {
  const value = emptyToNull(model)
  if (value === null || brandId === null) {
    return null
  }
  const models = await catalog.getModels(brandId)
  if (/^\d+$/.test(value)) {
    // Model names like "100" exist, so a numeric value is looked up by name first.
    const byName = models.find((m) => String(m.model) === value)
    return byName ? String(byName.id) : value
  }
  const found = models.find((m) => m.model.toLowerCase() === value.toLowerCase())
  return found ? String(found.id) : null
}

const isOfferFilterModel = (filter: object): filter is Partial<OfferFilterModel> =>
  'brandId' in filter || 'modelId' in filter || 'bodyTypes' in filter || 'fuel' in filter

/**
 * Turns a page filter (brand/model names, UI field names) into the backend OfferFilterModel.
 * Objects that already are an OfferFilterModel are only cleaned up.
 */
export async function toOfferFilterModel(
  catalog: CatalogLookup,
  filter: SearchFilter | Partial<OfferFilterModel> | null | undefined,
): Promise<OfferFilterModel> {
  const f = filter ?? {}

  if (isOfferFilterModel(f)) {
    return {
      brandId: toNumberString(f.brandId),
      modelId: toNumberString(f.modelId),
      priceFrom: toNumberString(f.priceFrom),
      priceTo: toNumberString(f.priceTo),
      mileageFrom: toNumberString(f.mileageFrom),
      mileageTo: toNumberString(f.mileageTo),
      yearFrom: toNumberString(f.yearFrom),
      yearTo: toNumberString(f.yearTo),
      location: emptyToNull(f.location),
      fuel: emptyToNull(f.fuel),
      powerFrom: toNumberString(f.powerFrom),
      powerTo: toNumberString(f.powerTo),
      displacementFrom: toNumberString(f.displacementFrom),
      displacementTo: toNumberString(f.displacementTo),
      gearbox: emptyToNull(f.gearbox),
      drivetrain: emptyToNull(f.drivetrain),
      models: Array.isArray(f.models) ? f.models : [],
      bodyTypes: Array.isArray(f.bodyTypes) ? f.bodyTypes : [],
      dateFrom: emptyToNull(f.dateFrom),
      dateTo: emptyToNull(f.dateTo),
    }
  }

  const sf = f as SearchFilter
  const brandId = await resolveBrandId(catalog, sf.brand)
  const modelId = await resolveModelId(catalog, brandId, sf.model)

  const models: BrandModelPair[] = []
  for (const entry of sf.models ?? []) {
    if (!entry) {
      continue
    }
    const entryBrandId = await resolveBrandId(catalog, entry.brand)
    if (entryBrandId === null) {
      continue
    }
    models.push({ brand: entryBrandId, model: await resolveModelId(catalog, entryBrandId, entry.model) })
  }

  return {
    brandId,
    modelId,
    priceFrom: toNumberString(sf.priceFrom),
    priceTo: toNumberString(sf.priceTo),
    mileageFrom: toNumberString(sf.mileageFrom),
    mileageTo: toNumberString(sf.mileageTo),
    yearFrom: toNumberString(sf.registrationFrom),
    yearTo: toNumberString(sf.registrationTo),
    location: emptyToNull(sf.location),
    fuel: emptyToNull(sf.fuelType),
    powerFrom: toNumberString(sf.powerFrom),
    powerTo: toNumberString(sf.powerTo),
    displacementFrom: toNumberString(sf.displacementFrom),
    displacementTo: toNumberString(sf.displacementTo),
    gearbox: emptyToNull(sf.gearbox),
    drivetrain: emptyToNull(sf.powertrain),
    models,
    bodyTypes: (sf.carTypes ?? []).filter((t) => emptyToNull(t) !== null),
    dateFrom: null,
    dateTo: null,
  }
}

/** Sort codes used by the search list UI -> backend sort-by / sort-order. */
export const SORT_CODES: Record<SortCode, [SortField, SortOrder]> = {
  PFL: ['price', 'ASC'],
  PFH: ['price', 'DESC'],
  AFL: ['header', 'ASC'],
  AFH: ['header', 'DESC'],
  MFL: ['mileage', 'ASC'],
  MFH: ['mileage', 'DESC'],
  SFL: ['power', 'ASC'],
  SFH: ['power', 'DESC'],
  DAO: ['dateAdded', 'ASC'],
  DAN: ['dateAdded', 'DESC'],
}

export type SortInput = SortCode | SortField | null | undefined

export const resolveSort = (sortBy: SortInput, sortOrder?: SortOrder | null): [SortField | null, SortOrder | null] => {
  if (sortBy && sortBy in SORT_CODES) {
    return SORT_CODES[sortBy as SortCode]
  }
  if (sortBy && (sortOrder === 'ASC' || sortOrder === 'DESC')) {
    return [sortBy as SortField, sortOrder]
  }
  return [null, null]
}

/** Pages are 1-based end to end; anything below 1 becomes the first page. */
export const toPage = (page: number | string | null | undefined): number => {
  const n = Number.parseInt(String(page), 10)
  return Number.isNaN(n) || n < 1 ? 1 : n
}

export const toPerPage = (perPage: number | string | null | undefined): number => {
  const n = Number.parseInt(String(perPage), 10)
  return Number.isNaN(n) || n < 1 ? 10 : n
}
