/** Choices for the search form. */

export interface Option {
  value: string
  label: string
}

const nf = new Intl.NumberFormat('en-US')
const spaced = (n: number) => nf.format(n).replace(/,/g, ' ')

export const PRICE_OPTIONS: Option[] = [
  1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 100000, 150000, 200000,
].map((n) => ({ value: String(n), label: `${spaced(n)} €` }))

export const MILEAGE_OPTIONS: Option[] = [5000, 10000, 25000, 50000, 75000, 100000, 150000, 200000, 300000].map(
  (n) => ({ value: String(n), label: `${spaced(n)} km` }),
)

const CURRENT_YEAR = new Date().getFullYear()
export const REGISTRATION_YEAR_OPTIONS: Option[] = Array.from({ length: CURRENT_YEAR - 1980 + 1 }, (_, i) => {
  const year = String(CURRENT_YEAR - i)
  return { value: year, label: year }
})

/** Used until /fuel-types answers (same values as the backend's Fuel list). */
export const FALLBACK_FUEL_TYPES = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'LPG']

export interface BodyTypeChip {
  label: string
  /** Body type values the backend uses (see backend BodyType). */
  values: string[]
}

export const BODY_TYPE_CHIPS: BodyTypeChip[] = [
  { label: 'Sedan', values: ['Sedan'] },
  { label: 'Hatchback', values: ['Hatchback'] },
  { label: 'Estate', values: ['Combi'] },
  { label: 'SUV', values: ['SUV'] },
  { label: 'Coupe', values: ['Coupé'] },
  { label: 'Cabriolet', values: ['Cabrio'] },
  { label: 'Minivan', values: ['Van', 'Minibus'] },
  { label: 'Other', values: ['Other'] },
]

export const POWER_OPTIONS: Option[] = [25, 50, 70, 100, 150, 200, 250, 300, 400].map((n) => ({
  value: String(n),
  label: `${n} kW`,
}))

export const DISPLACEMENT_OPTIONS: Option[] = [1000, 1200, 1400, 1600, 1800, 2000, 2500, 3000, 4000, 5000, 6000].map(
  (n) => ({ value: String(n), label: `${spaced(n)} cm³` }),
)

/** Old app values (seats2 ... seatsMore). */
export const SEAT_OPTIONS: Option[] = [
  ...[2, 3, 4, 5, 6, 7].map((n) => ({ value: `seats${n}`, label: String(n) })),
  { value: 'seatsMore', label: '8 or more' },
]

/** Old app values. */
export const DOOR_OPTIONS: Option[] = [
  { value: 'doors23', label: '2/3' },
  { value: 'doors45', label: '4/5' },
  { value: 'doors67', label: '6/7' },
]

/** Used until the catalog endpoints answer (same values as the backend lists). */
export const FALLBACK_GEARBOX_TYPES = ['Manual', 'Automatic', 'Sequential', 'Not stated']
export const FALLBACK_POWERTRAIN_TYPES = ['FrontWheel', 'RearWheel', 'AllWheel', 'NotStated']

const POWERTRAIN_LABELS: Record<string, string> = {
  FrontWheel: 'Front-wheel drive',
  RearWheel: 'Rear-wheel drive',
  AllWheel: 'All-wheel drive',
  NotStated: 'Not stated',
}
export const powertrainLabel = (value: string) => POWERTRAIN_LABELS[value] ?? value

/** Sort codes of the old search list. */
export const SORT_OPTIONS: Option[] = [
  { value: 'DAN', label: 'Newest first' },
  { value: 'DAO', label: 'Oldest first' },
  { value: 'PFL', label: 'Price: lowest first' },
  { value: 'PFH', label: 'Price: highest first' },
  { value: 'MFL', label: 'Mileage: lowest first' },
  { value: 'MFH', label: 'Mileage: highest first' },
  { value: 'SFL', label: 'Power: lowest first' },
  { value: 'SFH', label: 'Power: highest first' },
  { value: 'AFL', label: 'Title: A to Z' },
  { value: 'AFH', label: 'Title: Z to A' },
]

export const PER_PAGE_OPTIONS: Option[] = [10, 20, 30, 50].map((n) => ({ value: String(n), label: `${n} per page` }))
export const DEFAULT_PER_PAGE = 20
