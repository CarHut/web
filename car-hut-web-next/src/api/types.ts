/*
 * Types of the CarHut backend payloads (see backend ENDPOINTS.md).
 * Numbers that the backend keeps as strings (price, mileage, ...) stay strings here.
 */

/** Error body the backend sends with every non-2xx answer. */
export interface ApiErrorBody {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  path?: string
  statusMessage?: string
  /** Form field the error belongs to (registration: "username" or "email"). */
  field?: string
}

// ---------------------------------------------------------------- users

export interface UserProfile {
  id: string
  username: string
  email: string
  firstName: string | null
  surname: string | null
  dateRegistered: string | null
  numOfOfferedCars: number | null
  registrationType: string | null
  active: boolean | null
  authorityId: number | null
}

export interface PublicUser {
  id: string
  username: string
  firstName: string | null
  surname: string | null
  numOfOfferedCars: number | null
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface UserRegistration {
  username: string
  password: string
  repeatedPassword: string
  email: string
  firstName: string
  surname: string
}

export interface GenericResponse<B = unknown, S = string> {
  bodyPayload: B
  statusMessage: S
  statusCode: number
}

// ---------------------------------------------------------------- catalog

export interface Brand {
  id: number
  brand: string
}

export interface Model {
  id: number
  model: string
  brand_id: number
}

export interface Color {
  id: string
  color: string
  finish: string | null
  secondaryColor: string | null
  colorHex: string | null
}

export interface Feature {
  id: number
  feature: string
  description: string | null
}

// ---------------------------------------------------------------- offers

export interface Offer {
  id: string
  brandId: number
  modelId: number
  header: string
  imagePath: string | null
  link: string | null
  price: string
  fuel: string
  year: string
  displacement: string
  mileage: string
  vin: string | null
  bodyType: string
  gearbox: string
  drivetrain: string
  color: string
  location: string
  moreInfo: string | null
  power: string
  active: boolean | null
  sellerId: string
  dateAdded: string | null
  /** The backend currently serializes the date added as `date`. */
  date?: string | null
}

/** Offer as sent to POST /offers (id, sellerId and dates are filled in by the client/server). */
export type NewOffer = Omit<Offer, 'id' | 'sellerId' | 'active' | 'dateAdded' | 'date'>

/** {brand, model} pair; ids as strings in OfferFilterModel, names in saved searches. */
export interface BrandModelPair {
  brand: string | null
  model: string | null
}

/** Body of the offer search endpoints (all values as strings, null = no filter). */
export interface OfferFilterModel {
  brandId: string | null
  modelId: string | null
  priceFrom: string | null
  priceTo: string | null
  mileageFrom: string | null
  mileageTo: string | null
  yearFrom: string | null
  yearTo: string | null
  location: string | null
  fuel: string | null
  powerFrom: string | null
  powerTo: string | null
  displacementFrom: string | null
  displacementTo: string | null
  gearbox: string | null
  drivetrain: string | null
  models: BrandModelPair[]
  bodyTypes: string[]
  dateFrom: string | null
  dateTo: string | null
}

/** Filter as the pages build it: brand/model names and UI field names. */
export interface SearchFilter {
  brand?: string | null
  model?: string | null
  models?: BrandModelPair[]
  priceFrom?: string | number | null
  priceTo?: string | number | null
  mileageFrom?: string | number | null
  mileageTo?: string | number | null
  registrationFrom?: string | number | null
  registrationTo?: string | number | null
  location?: string | null
  fuelType?: string | null
  powerFrom?: string | number | null
  powerTo?: string | number | null
  displacementFrom?: string | number | null
  displacementTo?: string | number | null
  gearbox?: string | null
  powertrain?: string | null
  carTypes?: string[]
}

export type SortField = 'price' | 'mileage' | 'power' | 'header' | 'dateAdded'
export type SortOrder = 'ASC' | 'DESC'

/** Sort codes used by the search list UI. */
export type SortCode =
  | 'PFL' | 'PFH' | 'AFL' | 'AFH' | 'MFL' | 'MFH' | 'SFL' | 'SFH' | 'DAO' | 'DAN'

// ---------------------------------------------------------------- statistics

export interface ComparisonRequest {
  priceFrom?: string | null
  priceTo?: string | null
  brand?: string | null
  model?: string | null
  fuel?: string | null
  yearFrom?: string | null
  yearTo?: string | null
  displacementFrom?: string | null
  displacementTo?: string | null
  mileageFrom?: string | null
  mileageTo?: string | null
  powerFrom?: string | null
  powerTo?: string | null
  dateRangeFrom?: string | null
  dateRangeTo?: string | null
  numOfLabels?: number | null
}

export interface ComparisonGraphFlags {
  showMedian?: boolean
  showPriceRange?: boolean
  showPriceDistribution?: boolean
  showPriceFluctuation?: boolean
  showOffersVolume?: boolean
}

export interface MedianPriceFluctuationGraphData {
  numOfLabels: number
  labels: string[]
  /** null = no offers in that period. */
  medianPrices: Array<number | null>
  graphLabel: string
}

export interface PriceMinMaxComparisonGraphData {
  numberOfLabels: number
  labels: string[]
  minMaxData: Array<[number | null, number | null]>
  graphLabel: string
}

export interface PriceDistributionComparisonGraphData {
  numberOfLabels: number
  labels: string[]
  priceDistributionData: number[][]
  graphLabels: string[]
  priceDifference: number
}

export interface PriceFluctuation {
  priceFrom: number | null
  priceTo: number | null
  percentage: number
}

export interface PriceFluctuationGraphsData {
  numberOfLabels: number
  labels: string[]
  priceFluctuationData: PriceFluctuation[]
  graphLabel: string
}

export interface OffersVolumeGraphData {
  labels: string[]
  graphLabel: string
  offerVolumes: number[]
}

export interface ComparisonGraphsData {
  median: MedianPriceFluctuationGraphData | null
  minMax: PriceMinMaxComparisonGraphData | null
  priceDistribution: PriceDistributionComparisonGraphData | null
  priceFluctuation: PriceFluctuationGraphsData | null
  offersVolume: OffersVolumeGraphData | null
}

// ---------------------------------------------------------------- saved cars / searches

/** One page of a list (`page` counts from 1). */
export interface PageResponse<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface SavedSearch {
  id: string
  userId: string
  sortBy: string | null
  offersPerPage: number | null
  brandsAndModels: BrandModelPair[]
  priceFrom: string | null
  priceTo: string | null
  mileageFrom: string | null
  mileageTo: string | null
  fuelType: string | null
  gearboxType: string | null
  powertrainType: string | null
  powerFrom: string | null
  powerTo: string | null
}

export type NewSavedSearch = Omit<SavedSearch, 'id' | 'userId'>

// ---------------------------------------------------------------- ratings

export interface SellerRating {
  sellerId: string
  rating: number
  numOfRatings: number
}

// ---------------------------------------------------------------- chat

export interface ChatMessage {
  id: string
  senderId: string
  recipientId: string
  message: string
  date: string
  delivered: boolean
}

/** Payload sent over the chat WebSocket. */
export interface OutgoingChatMessage {
  recipient: string
  content: string
}

