/**
 * Add-car wizard: the draft, its reducer, per-step validation and the payload for POST /api/offers.
 *
 * The draft (all text fields and chosen features) lives in sessionStorage so a reload or a detour to
 * another page keeps it. Photos are File objects and can't go there: they live in memory (photoStore).
 */
import type { NewOffer } from '../api/types'
import { paths } from '../routes/paths'

export interface Draft {
  // main info
  brand: string
  model: string
  header: string
  price: string
  mileage: string
  year: string
  location: string
  // engine
  fuel: string
  gearbox: string
  powertrain: string
  power: string
  displacement: string
  // additional info
  bodyType: string
  color: string
  vin: string
  description: string
  // features (names, as /features returns them)
  features: string[]
}

export const EMPTY_DRAFT: Draft = {
  brand: '',
  model: '',
  header: '',
  price: '',
  mileage: '',
  year: '',
  location: '',
  fuel: '',
  gearbox: '',
  powertrain: '',
  power: '',
  displacement: '',
  bodyType: '',
  color: '',
  vin: '',
  description: '',
  features: [],
}

export type DraftAction =
  | { type: 'set'; field: Exclude<keyof Draft, 'features'>; value: string }
  | { type: 'toggleFeature'; feature: string }
  | { type: 'clearFeatures' }
  | { type: 'reset' }

export function draftReducer(draft: Draft, action: DraftAction): Draft {
  switch (action.type) {
    case 'set':
      if (action.field === 'brand' && action.value !== draft.brand) {
        // A model only belongs to one brand.
        return { ...draft, brand: action.value, model: '' }
      }
      return { ...draft, [action.field]: action.value }
    case 'toggleFeature':
      return {
        ...draft,
        features: draft.features.includes(action.feature)
          ? draft.features.filter((f) => f !== action.feature)
          : [...draft.features, action.feature],
      }
    case 'clearFeatures':
      return { ...draft, features: [] }
    case 'reset':
      return EMPTY_DRAFT
  }
}

// ---------------------------------------------------------------- persistence

const STORAGE_KEY = 'carhut.addCarDraft'

export const loadDraft = (): Draft => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return EMPTY_DRAFT
    }
    const parsed = JSON.parse(raw) as Partial<Draft>
    const draft: Draft = { ...EMPTY_DRAFT }
    for (const key of Object.keys(EMPTY_DRAFT) as Array<keyof Draft>) {
      const value = parsed[key]
      if (key === 'features') {
        draft.features = Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
      } else if (typeof value === 'string') {
        draft[key] = value
      }
    }
    return draft
  } catch {
    return EMPTY_DRAFT
  }
}

export const saveDraft = (draft: Draft) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Storage full or blocked: the draft still works for this page view.
  }
}

export const clearStoredDraft = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------- steps

export type StepKey = 'mainInfo' | 'engineInfo' | 'additionalInfo' | 'features' | 'addPhotos' | 'summary'

export interface StepInfo {
  key: StepKey
  label: string
  path: string
}

export const STEPS: StepInfo[] = [
  { key: 'mainInfo', label: 'Main info', path: paths.addCar.mainInfo },
  { key: 'engineInfo', label: 'Engine', path: paths.addCar.engineInfo },
  { key: 'additionalInfo', label: 'Details', path: paths.addCar.additionalInfo },
  { key: 'features', label: 'Features', path: paths.addCar.features },
  { key: 'addPhotos', label: 'Photos', path: paths.addCar.addPhotos },
  { key: 'summary', label: 'Summary', path: paths.addCar.summary },
]

export const stepIndexOf = (pathname: string): number =>
  STEPS.findIndex((step) => pathname === step.path || pathname.startsWith(`${step.path}/`))

// ---------------------------------------------------------------- validation

export type Errors = Partial<Record<keyof Draft | 'photos', string>>

export const PHOTO_LIMITS = {
  maxCount: 20,
  maxBytes: 10 * 1024 * 1024,
  /** The backend stores image/jpeg as .jpeg and everything else as .png, so only these two are accepted. */
  types: ['image/jpeg', 'image/png'],
  accept: '.jpg,.jpeg,.png,image/jpeg,image/png',
}

const CURRENT_YEAR = new Date().getFullYear()
export const MIN_YEAR = 1900
export const MAX_YEAR = CURRENT_YEAR + 1

const isElectric = (fuel: string) => /electric/i.test(fuel)
export const needsDisplacement = (fuel: string) => !isElectric(fuel)

const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/
export const DESCRIPTION_MAX = 4000

const numberIn = (value: string, min: number, max: number, label: string, unit = ''): string | undefined => {
  if (value === '') {
    return `Enter the ${label}.`
  }
  const n = Number(value)
  if (!Number.isFinite(n) || n < min || n > max) {
    const fmt = (x: number) => x.toLocaleString('en-US').replace(/,/g, ' ')
    return `The ${label} must be between ${fmt(min)} and ${fmt(max)}${unit}.`
  }
  return undefined
}

const required = (value: string, message: string) => (value.trim() === '' ? message : undefined)

const compact = (errors: Errors): Errors =>
  Object.fromEntries(Object.entries(errors).filter(([, v]) => v !== undefined)) as Errors

export function validateStep(step: StepKey, draft: Draft, photoCount: number): Errors {
  switch (step) {
    case 'mainInfo': {
      const header = draft.header.trim()
      return compact({
        brand: required(draft.brand, 'Choose the brand.'),
        model: required(draft.model, 'Choose the model.'),
        header:
          header.length < 5 ? 'Write a title of at least 5 characters.' : header.length > 80 ? 'Keep the title under 80 characters.' : undefined,
        price: numberIn(draft.price, 1, 10_000_000, 'price', ' €'),
        mileage: numberIn(draft.mileage, 0, 2_000_000, 'mileage', ' km'),
        year: numberIn(draft.year, MIN_YEAR, MAX_YEAR, 'year of first registration'),
        location:
          draft.location.trim().length < 2
            ? 'Enter where the car is (city or region).'
            : draft.location.trim().length > 100
              ? 'Keep the location under 100 characters.'
              : undefined,
      })
    }
    case 'engineInfo':
      return compact({
        fuel: required(draft.fuel, 'Choose the fuel.'),
        gearbox: required(draft.gearbox, 'Choose the gearbox.'),
        powertrain: required(draft.powertrain, 'Choose the drivetrain.'),
        power: numberIn(draft.power, 1, 1500, 'power', ' kW'),
        displacement: needsDisplacement(draft.fuel)
          ? numberIn(draft.displacement, 50, 10_000, 'engine displacement', ' cm³')
          : undefined,
      })
    case 'additionalInfo':
      return compact({
        bodyType: required(draft.bodyType, 'Choose the body type.'),
        vin: draft.vin !== '' && !VIN_PATTERN.test(draft.vin) ? 'A VIN has 17 letters and digits (no I, O or Q).' : undefined,
        description:
          draft.description.length > DESCRIPTION_MAX ? `Keep the description under ${DESCRIPTION_MAX} characters.` : undefined,
      })
    case 'features':
      return {}
    case 'addPhotos':
      return compact({
        photos:
          photoCount === 0
            ? 'Add at least one photo.'
            : photoCount > PHOTO_LIMITS.maxCount
              ? `Add at most ${PHOTO_LIMITS.maxCount} photos.`
              : undefined,
      })
    case 'summary':
      return {}
  }
}

export const isStepValid = (step: StepKey, draft: Draft, photoCount: number) =>
  Object.keys(validateStep(step, draft, photoCount)).length === 0

/** Index of the first step before `index` that is not valid yet, or -1. */
export const firstInvalidBefore = (index: number, draft: Draft, photoCount: number): number =>
  STEPS.slice(0, index).findIndex((step) => !isStepValid(step.key, draft, photoCount))

// ---------------------------------------------------------------- payload

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * The offer has no feature column: like the scraped offers, features go into `moreInfo` as a list,
 * which the offer page shows as chips. Without features `moreInfo` is the plain description.
 */
export const buildMoreInfo = (draft: Draft): string | null => {
  const description = draft.description.trim()
  if (draft.features.length === 0) {
    return description || null
  }
  const paragraphs = description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('')
  const list = `<ul>${draft.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>`
  return paragraphs + list
}

/** Same field mapping as the old Summary step; numbers are sent as digit strings. */
export const buildOffer = (draft: Draft, brandId: number, modelId: number): NewOffer => ({
  brandId,
  modelId,
  header: draft.header.trim(),
  imagePath: null,
  link: null,
  price: draft.price,
  fuel: draft.fuel,
  year: draft.year,
  displacement: needsDisplacement(draft.fuel) ? draft.displacement : 'Not stated',
  mileage: draft.mileage,
  vin: draft.vin || null,
  bodyType: draft.bodyType || 'Not stated',
  gearbox: draft.gearbox,
  drivetrain: draft.powertrain,
  color: draft.color || 'Not stated',
  location: draft.location.trim(),
  moreInfo: buildMoreInfo(draft),
  power: draft.power,
})

export const digitsOnly = (value: string) => value.replace(/\D/g, '')

const nf = new Intl.NumberFormat('en-US')
export const formatNumber = (value: string) => (value === '' ? '' : nf.format(Number(value)).replace(/,/g, ' '))
