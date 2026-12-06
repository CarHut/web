/*
 * Typed calls to the CarHut backend (all under /api, see backend ENDPOINTS.md).
 * Every function returns the plain payload and throws ApiError for non-2xx answers.
 */
import { session } from '../auth/session'
import { ApiError, apiClient } from './client'
import { resolveSort, toOfferFilterModel, toPage, toPerPage, type CatalogLookup, type SortInput } from './filters'
import { API_BASE_URL } from '../config/env'
import type {
  Brand,
  ChatMessage,
  Color,
  ComparisonGraphFlags,
  ComparisonGraphsData,
  Feature,
  GenericResponse,
  LoginCredentials,
  Model,
  NewOffer,
  NewSavedSearch,
  Offer,
  OfferFilterModel,
  PageResponse,
  ComparisonRequest,
  PublicUser,
  SavedSearch,
  SearchFilter,
  SellerRating,
  SortOrder,
  UserProfile,
  UserRegistration,
} from './types'

const enc = encodeURIComponent
const PUBLIC = { auth: false } as const

const requireUserId = (): string => {
  const userId = session.get()?.user.id
  if (!userId) {
    throw new ApiError(401, { message: 'You are not logged in.' }, null)
  }
  return userId
}

const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404

// ---- catalog lookups, cached per page load ----
let brandsCache: Promise<Brand[]> | null = null
const modelsCache = new Map<string, Promise<Model[]>>()

const catalog: CatalogLookup = {
  getBrands: () => {
    brandsCache ??= apiClient.get<Brand[]>('/brands', PUBLIC).catch((error: unknown) => {
      brandsCache = null
      throw error
    })
    return brandsCache
  },
  getModels: (brandId) => {
    let pending = modelsCache.get(brandId)
    if (!pending) {
      pending = apiClient.get<Model[]>(`/brands/${enc(brandId)}/models`, PUBLIC).catch((error: unknown) => {
        modelsCache.delete(brandId)
        throw error
      })
      modelsCache.set(brandId, pending)
    }
    return pending
  },
}

/** Caches successful catalog lookups for the page load (they rarely change). */
const lookupCache = new Map<string, Promise<unknown>>()
function cachedGet<T>(path: string, query?: Record<string, string>): Promise<T> {
  const key = path + (query ? '?' + new URLSearchParams(query).toString() : '')
  let pending = lookupCache.get(key) as Promise<T> | undefined
  if (!pending) {
    pending = apiClient.get<T>(path, { ...PUBLIC, query }).catch((error: unknown) => {
      lookupCache.delete(key)
      throw error
    })
    lookupCache.set(key, pending)
  }
  return pending
}

type AnyFilter = SearchFilter | Partial<OfferFilterModel> | null | undefined

// Public seller info per user id, cached for the page load; failed lookups are not cached.
const publicUserCache = new Map<string, Promise<PublicUser | null>>()

/** "First Surname", falling back to the username, or null. */
export const sellerDisplayName = (user: PublicUser | null | undefined): string | null => {
  if (!user) {
    return null
  }
  const fullName = [user.firstName, user.surname].filter((part) => part && part.trim()).join(' ')
  return fullName || user.username || null
}

// ---------------------------------------------------------------- auth

export const authApi = {
  /** Username/password login; returns the JWT. Wrong credentials -> ApiError 401. */
  login: (credentials: LoginCredentials) =>
    apiClient.post<string>('/auth/login', credentials, { auth: false, logoutOn401: false }),

  /** URL of Google's consent page (503 when Google login is not configured). */
  googleAuthorizationUrl: () =>
    apiClient.get<string>('/auth/google/authorization-url', { auth: false, logoutOn401: false }),

  /** Exchanges the Google authorization code for a CarHut JWT. */
  googleToken: (code: string) =>
    apiClient.get<string>('/auth/google/token', { query: { code }, auth: false, logoutOn401: false }),

  register: (registration: UserRegistration) =>
    apiClient.post<GenericResponse>('/auth/register', registration, { auth: false, logoutOn401: false }),

  verifyRegistration: (token: string) =>
    apiClient.get<GenericResponse>('/auth/verify-registration', { query: { token }, auth: false, logoutOn401: false }),

  /** Not available in the backend yet: always throws ApiError 501. */
  resetPasswordSendEmail: async (_email: string): Promise<never> => {
    throw new ApiError(501, { message: 'Password reset is not available yet.' }, null)
  },
  resetPassword: async (_token: string, _password: string, _repeatedPassword: string): Promise<never> => {
    throw new ApiError(501, { message: 'Password reset is not available yet.' }, null)
  },
}

// ---------------------------------------------------------------- users

export const usersApi = {
  /** Profile of the logged-in user. */
  me: (token?: string) =>
    apiClient.get<UserProfile>('/users/me', token ? { auth: false, headers: { Authorization: `Bearer ${token}` } } : {}),

  /** Public seller info; null when the user does not exist or the request fails. */
  getPublic: (userId: string | null | undefined): Promise<PublicUser | null> => {
    if (!userId) {
      return Promise.resolve(null)
    }
    let pending = publicUserCache.get(userId)
    if (!pending) {
      pending = apiClient.get<PublicUser>(`/users/${enc(userId)}/public`, PUBLIC).catch(() => {
        publicUserCache.delete(userId)
        return null
      })
      publicUserCache.set(userId, pending)
    }
    return pending
  },
}

// ---------------------------------------------------------------- catalog

export const catalogApi = {
  getBrands: () => catalog.getBrands(),
  getModelsByBrandId: (brandId: string | number) => catalog.getModels(String(brandId)),
  getModelsByBrandName: (brand: string) => cachedGet<Model[]>('/models', { brand }),
  getBrandIdByName: (name: string) => apiClient.get<number>('/brands/id', { ...PUBLIC, query: { name } }),
  getModelIdByName: (brandId: string | number, name: string) =>
    apiClient.get<number>(`/brands/${enc(String(brandId))}/models/id`, { ...PUBLIC, query: { name } }),
  getColors: () => cachedGet<Color[]>('/colors'),
  getColorName: (colorId: string) => apiClient.get<string>(`/colors/${enc(colorId)}/name`, PUBLIC),
  getFeatures: () => cachedGet<Feature[]>('/features'),
  getFeatureIdByName: (name: string) => apiClient.get<number>('/features/id', { ...PUBLIC, query: { name } }),
  getFeatureName: (featureId: string | number) =>
    apiClient.get<string>(`/features/${enc(String(featureId))}/name`, PUBLIC),
  getFeatureNames: (featureIds: Array<string | number>) =>
    featureIds.length === 0
      ? Promise.resolve<string[]>([])
      : apiClient.get<string[]>('/features/names', { ...PUBLIC, query: { ids: featureIds.join(',') } }),
  getBodyTypes: () => cachedGet<string[]>('/body-types'),
  getGearboxTypes: () => cachedGet<string[]>('/gearbox-types'),
  getFuelTypes: () => cachedGet<string[]>('/fuel-types'),
  getPowertrainTypes: () => cachedGet<string[]>('/powertrain-types'),
}

// ---------------------------------------------------------------- offers

export interface SearchParams {
  sortBy?: SortInput
  sortOrder?: SortOrder | null
  offersPerPage?: number
  /** 1-based. */
  page?: number
}

export const offersApi = {
  getById: (offerId: string) => apiClient.get<Offer>(`/offers/${enc(offerId)}`, PUBLIC),

  search: async (filter: AnyFilter, params: SearchParams = {}) => {
    const [sort, order] = resolveSort(params.sortBy, params.sortOrder)
    return apiClient.post<Offer[]>('/offers/search', await toOfferFilterModel(catalog, filter), {
      ...PUBLIC,
      query: {
        'sort-by': sort,
        'sort-order': order,
        'offers-per-page': toPerPage(params.offersPerPage),
        'current-page': toPage(params.page),
      },
    })
  },

  /** Number of offers matching the filter. */
  count: async (filter: AnyFilter) => {
    const count = await apiClient.post<number | string>(
      '/offers/search/count',
      await toOfferFilterModel(catalog, filter),
      PUBLIC,
    )
    const n = Number(count)
    return Number.isNaN(n) ? 0 : n
  },

  searchMedianPoint: async (medianValue: number, filter: AnyFilter, offersPerPage?: number, page?: number) =>
    apiClient.post<Offer[]>('/offers/search/median-point', await toOfferFilterModel(catalog, filter), {
      ...PUBLIC,
      query: {
        'median-val': Math.round(medianValue),
        'offers-per-page': toPerPage(offersPerPage),
        'current-page': toPage(page),
      },
    }),

  searchMinMaxPoint: async (
    value: number,
    type: 'min' | 'max',
    filter: AnyFilter,
    offersPerPage?: number,
    page?: number,
  ) =>
    apiClient.post<Offer[]>('/offers/search/minmax-point', await toOfferFilterModel(catalog, filter), {
      ...PUBLIC,
      query: {
        'minmax-val': Math.round(value),
        'minmax-val-type': type,
        'offers-per-page': toPerPage(offersPerPage),
        'current-page': toPage(page),
      },
    }),

  statistics: (request: ComparisonRequest, flags: ComparisonGraphFlags = {}) =>
    apiClient.post<ComparisonGraphsData>('/offers/statistics', request, {
      ...PUBLIC,
      query: {
        'show-median': flags.showMedian ?? false,
        'show-price-range': flags.showPriceRange ?? false,
        'show-price-distribution': flags.showPriceDistribution ?? false,
        'show-price-fluctuation': flags.showPriceFluctuation ?? false,
        'show-offers-volume': flags.showOffersVolume ?? false,
      },
    }),

  /** Listings of the logged-in user. */
  myListings: () => apiClient.get<Offer[]>(`/offers/seller/${enc(requireUserId())}`),

  /** One page of the user's listings (active first, then newest); size 1-50. */
  myListingsPage: (page: number, size: number) =>
    apiClient.get<PageResponse<Offer>>(`/offers/seller/${enc(requireUserId())}/page`, { query: { page, size } }),

  /** Removes (deactivates) an own offer. */
  remove: (offerId: string) => apiClient.delete(`/offers/${enc(offerId)}`),

  /** Creates an offer (multipart: `json` + `files`); returns the new offer id. */
  create: (offer: NewOffer, files: File[] = []) => {
    const formData = new FormData()
    formData.append(
      'json',
      new Blob([JSON.stringify({ ...offer, sellerId: requireUserId() })], { type: 'application/json' }),
    )
    for (const file of files) {
      formData.append('files', file)
    }
    return apiClient.post<string>('/offers', formData)
  },

  getByIds: (ids: string[]) => apiClient.post<Offer[]>('/offers/by-ids', ids),
}

// ---------------------------------------------------------------- images

/** thumb: 480 px wide (cards), full: the whole photo (offer page). */
export type ImageSize = 'thumb' | 'full'

/**
 * Images are plain files (`<img src>`), cached by the browser; the backend answers 404 when there is none.
 * The JSON byte-array endpoints are only used by the old web app.
 */
export const imagesApi = {
  /** URL of the offer's first photo. */
  firstFileUrl: (offerId: string, size: ImageSize = 'thumb') =>
    `${API_BASE_URL}/images/offers/${enc(offerId)}/first/file?size=${size}`,

  /** URL of one photo (ids from {@link imagesApi.getIds}). */
  fileUrl: (imageId: string, size: ImageSize = 'full') => `${API_BASE_URL}/images/files/${enc(imageId)}?size=${size}`,

  /** Ids of the offer's photos, in gallery order. */
  getIds: (offerId: string) => apiClient.get<string[]>(`/images/offers/${enc(offerId)}/ids`, PUBLIC),
}

// ---------------------------------------------------------------- saved cars

export const savedCarsApi = {
  list: () => apiClient.get<Offer[]>(`/saved-cars/${enc(requireUserId())}`),
  /** One page of the user's saved cars; size 1-50. */
  listPage: (page: number, size: number) =>
    apiClient.get<PageResponse<Offer>>(`/saved-cars/${enc(requireUserId())}/page`, { query: { page, size } }),
  add: (carId: string) => apiClient.post<null>('/saved-cars', { carId, userId: requireUserId() }),
  remove: (carId: string) => apiClient.delete(`/saved-cars/${enc(requireUserId())}/${enc(carId)}`),
}

// ---------------------------------------------------------------- saved searches

export const savedSearchesApi = {
  list: () => apiClient.get<SavedSearch[]>(`/saved-searches/${enc(requireUserId())}`),
  /** Returns the new id. */
  add: (search: NewSavedSearch) =>
    apiClient.post<string>('/saved-searches', { ...search, userId: requireUserId() }),
  remove: (searchId: string) => apiClient.delete(`/saved-searches/${enc(requireUserId())}/${enc(searchId)}`),
}

// ---------------------------------------------------------------- ratings

export const ratingsApi = {
  /** Seller rating; null when the seller has no ratings yet. */
  get: async (sellerId: string): Promise<SellerRating | null> => {
    try {
      return await apiClient.get<SellerRating>(`/ratings/${enc(sellerId)}`, PUBLIC)
    } catch (error) {
      if (isNotFound(error)) {
        return null
      }
      throw error
    }
  },
  /** rating 0-5. */
  give: (sellerId: string, rating: number) =>
    apiClient.post<null>('/ratings', { sellerId, userId: requireUserId(), rating }),
}

// ---------------------------------------------------------------- chat

export const chatApi = {
  /** Last message of each conversation of the logged-in user, newest first. */
  conversations: () => apiClient.get<ChatMessage[]>('/chat/conversations'),
  /** Latest messages with another user, newest first (limit 1-50). */
  messagesWith: (otherUserId: string, limit = 50) =>
    apiClient.get<ChatMessage[]>(`/chat/conversations/${enc(otherUserId)}/messages`, { query: { limit } }),
}
