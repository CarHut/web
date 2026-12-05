import apiClient, { ApiError } from './apiClient.js';

/*
 * All calls go to the CarHut monolith (/api, see backend ENDPOINTS.md).
 * Every method returns the plain payload (no UnifiedRESTResponseModel wrapper anymore)
 * and throws ApiError (status, message, body) when the server answers with a non-2xx status.
 */

const SUCCESS_STATUSES = [200, 201, 204];
export const isSuccessStatus = (status) => SUCCESS_STATUSES.includes(status);

const currentUserId = () => localStorage.getItem('userId');

const requireUserId = () => {
    const userId = currentUserId();
    if (!userId) {
        throw new ApiError(401, { message: 'You are not logged in.' }, null);
    }
    return userId;
};

const emptyToNull = (value) => (value === undefined || value === null || value === '' || value === 'null' ? null : value);

const toNumberString = (value) => {
    const v = emptyToNull(value);
    if (v === null) {
        return null;
    }
    const digits = String(v).replace(/[^0-9]/g, '');
    return digits === '' ? null : digits;
};

/** Converts image bytes from the API (byte array as JSON numbers or base64 string) to a data URL. */
export const imageBytesToDataUrl = (bytes) => {
    if (bytes === null || bytes === undefined) {
        return null;
    }
    if (typeof bytes === 'string') {
        return bytes.length === 0 ? null : `data:image/png;base64,${bytes}`;
    }
    if (Array.isArray(bytes)) {
        if (bytes.length === 0) {
            return null;
        }
        const u8 = Uint8Array.from(bytes, (b) => b & 0xff);
        let binary = '';
        const chunk = 0x8000;
        for (let i = 0; i < u8.length; i += chunk) {
            binary += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
        }
        return `data:image/png;base64,${btoa(binary)}`;
    }
    return null;
};

// ---- catalog lookups used to turn brand/model names into ids (cached per page load) ----
let brandsCache = null;
const modelsCache = {};

const getBrandsCached = async () => {
    if (brandsCache === null) {
        brandsCache = await apiClient.get('/brands', { auth: false });
    }
    return brandsCache;
};

const getModelsForBrandIdCached = async (brandId) => {
    if (modelsCache[brandId] === undefined) {
        modelsCache[brandId] = await apiClient.get(`/brands/${encodeURIComponent(brandId)}/models`, { auth: false });
    }
    return modelsCache[brandId];
};

const resolveBrandId = async (brand) => {
    const value = emptyToNull(brand);
    if (value === null) {
        return null;
    }
    if (/^\d+$/.test(String(value))) {
        return String(value);
    }
    const brands = await getBrandsCached();
    const found = brands.find((b) => String(b.brand).toLowerCase() === String(value).toLowerCase());
    return found ? String(found.id) : null;
};

const resolveModelId = async (brandId, model) => {
    const value = emptyToNull(model);
    if (value === null || brandId === null) {
        return null;
    }
    if (/^\d+$/.test(String(value))) {
        // Model names like "100" exist, so a numeric value is looked up by name first.
        const models = await getModelsForBrandIdCached(brandId);
        const byName = models.find((m) => String(m.model) === String(value));
        return byName ? String(byName.id) : String(value);
    }
    const models = await getModelsForBrandIdCached(brandId);
    const found = models.find((m) => String(m.model).toLowerCase() === String(value).toLowerCase());
    return found ? String(found.id) : null;
};

const looksLikeOfferFilterModel = (filter) =>
    filter && ('brandId' in filter || 'modelId' in filter || 'bodyTypes' in filter || 'fuel' in filter);

/**
 * Turns the filter objects used by the pages (brand/model names, fuelType, carTypes, ...)
 * into the backend OfferFilterModel (ids as strings, fuel, bodyTypes, models [{brand, model}] with ids).
 * Objects that already are an OfferFilterModel are only cleaned up.
 */
export const toOfferFilterModel = async (filter) => {
    const f = filter || {};

    if (looksLikeOfferFilterModel(f)) {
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
            dateTo: emptyToNull(f.dateTo)
        };
    }

    const brandId = await resolveBrandId(f.brand);
    const modelId = await resolveModelId(brandId, f.model);

    const models = [];
    if (Array.isArray(f.models)) {
        for (const entry of f.models) {
            if (!entry) {
                continue;
            }
            const entryBrandId = await resolveBrandId(entry.brand);
            if (entryBrandId === null) {
                continue;
            }
            const entryModelId = await resolveModelId(entryBrandId, entry.model);
            models.push({ brand: entryBrandId, model: entryModelId });
        }
    }

    const registrationFrom = f.registrationFrom ?? (f.registration && f.registration.registrationFrom);
    const registrationTo = f.registrationTo ?? (f.registration && f.registration.registrationTo);

    return {
        brandId: brandId,
        modelId: modelId,
        priceFrom: toNumberString(f.priceFrom),
        priceTo: toNumberString(f.priceTo),
        mileageFrom: toNumberString(f.mileageFrom),
        mileageTo: toNumberString(f.mileageTo),
        yearFrom: toNumberString(registrationFrom),
        yearTo: toNumberString(registrationTo),
        location: emptyToNull(f.location),
        fuel: emptyToNull(f.fuelType ?? f.fuel),
        powerFrom: toNumberString(f.powerFrom),
        powerTo: toNumberString(f.powerTo),
        displacementFrom: toNumberString(f.displacementFrom),
        displacementTo: toNumberString(f.displacementTo),
        gearbox: emptyToNull(f.gearbox),
        drivetrain: emptyToNull(f.powertrain ?? f.drivetrain),
        models: models,
        bodyTypes: Array.isArray(f.carTypes) ? f.carTypes.filter((t) => emptyToNull(t) !== null) : [],
        dateFrom: null,
        dateTo: null
    };
};

/**
 * Sort codes used by the search list (PFL, PFH, AFL, ...) -> backend sort-by/sort-order.
 * The backend sorts by price, mileage, power, header and dateAdded.
 */
const SORT_CODES = {
    PFL: ['price', 'ASC'], PFH: ['price', 'DESC'],
    AFL: ['header', 'ASC'], AFH: ['header', 'DESC'],
    MFL: ['mileage', 'ASC'], MFH: ['mileage', 'DESC'],
    SFL: ['power', 'ASC'], SFH: ['power', 'DESC'],
    DAO: ['dateAdded', 'ASC'], DAN: ['dateAdded', 'DESC']
};

const resolveSort = (sortBy, sortOrder) => {
    if (sortBy && SORT_CODES[sortBy]) {
        return SORT_CODES[sortBy];
    }
    if (sortBy && ['price', 'mileage', 'power', 'header', 'dateAdded'].includes(sortBy) && (sortOrder === 'ASC' || sortOrder === 'DESC')) {
        return [sortBy, sortOrder];
    }
    return [null, null];
};

/** Pages are 1-based end to end; anything below 1 is clamped to the first page. */
const toPage = (currentPage) => {
    const page = parseInt(currentPage, 10);
    return Number.isNaN(page) || page < 1 ? 1 : page;
};

const toPerPage = (offersPerPage) => {
    const perPage = parseInt(offersPerPage, 10);
    return Number.isNaN(perPage) || perPage < 1 ? 10 : perPage;
};

// Public seller info per user id, cached for the page load (one request per seller, even when
// several offers of the same seller are shown at once). Failed lookups are not cached.
const publicUserCache = new Map();

/** "First Surname", falling back to the username, or null. */
export const sellerDisplayName = (publicUser) => {
    if (!publicUser) {
        return null;
    }
    const fullName = [publicUser.firstName, publicUser.surname].filter((part) => part && String(part).trim()).join(' ');
    return fullName || publicUser.username || null;
};

const APIMethods = {

    // ---------------------------------------------------------------- users

    /**
     * Public seller info {id, username, firstName, surname, numOfOfferedCars} (GET /users/{id}/public, no token).
     * Returns null when the user does not exist or the request fails, so callers can show a fallback.
     */
    getPublicUser: async (userId) => {
        if (emptyToNull(userId) === null) {
            return null;
        }
        const key = String(userId);
        if (!publicUserCache.has(key)) {
            const pending = apiClient.get(`/users/${encodeURIComponent(key)}/public`, { auth: false })
                .catch((error) => {
                    publicUserCache.delete(key);
                    console.log(`[APIMethods][getPublicUser] - Cannot fetch seller ${key}: ${error}`);
                    return null;
                });
            publicUserCache.set(key, pending);
        }
        return publicUserCache.get(key);
    },

    /** Profile of the logged-in user: {id, username, email, firstName, surname, dateRegistered, numOfOfferedCars, ...}. */
    getCurrentUser: async () => apiClient.get('/users/me'),

    /** Kept for existing callers (Account, PasswordResetPage). */
    getUserDetailsInfo: async () => apiClient.get('/users/me'),

    // ---------------------------------------------------------------- catalog

    getAllBrands: async () => getBrandsCached(),

    getModelsByBrandId: async (brandId) => {
        if (emptyToNull(brandId) === null) {
            return [];
        }
        return getModelsForBrandIdCached(brandId);
    },

    /** Models of a brand by brand name: GET /models?brand= */
    getModelsByBrand: async (brandName) => {
        if (emptyToNull(brandName) === null) {
            return [];
        }
        return apiClient.get('/models', { query: { brand: brandName }, auth: false });
    },

    getModelsByBrandName: async (brandName) => APIMethods.getModelsByBrand(brandName),

    getBrandIdFromBrandName: async (brand) => apiClient.get('/brands/id', { query: { name: brand }, auth: false }),

    getModelIdByModelName: async (model, brandId) =>
        apiClient.get(`/brands/${encodeURIComponent(brandId)}/models/id`, { query: { name: model }, auth: false }),

    getColors: async () => apiClient.get('/colors', { auth: false }),

    getColorStringNameFromColorId: async (colorId) =>
        apiClient.get(`/colors/${encodeURIComponent(colorId)}/name`, { auth: false }),

    getFeatures: async () => apiClient.get('/features', { auth: false }),

    getFeatureIdByFeatureName: async (feature) => apiClient.get('/features/id', { query: { name: feature }, auth: false }),

    getFeatureNameByFeatureId: async (featureId) =>
        apiClient.get(`/features/${encodeURIComponent(featureId)}/name`, { auth: false }),

    /** Feature names for several ids: GET /features/names?ids=1,2,3 */
    getMultipleFeaturesByIds: async (featureIds) => {
        if (!Array.isArray(featureIds) || featureIds.length === 0) {
            return [];
        }
        return apiClient.get('/features/names', { query: { ids: featureIds.join(',') }, auth: false });
    },

    getBodyTypes: async () => apiClient.get('/body-types', { auth: false }),
    getGearboxTypes: async () => apiClient.get('/gearbox-types', { auth: false }),
    getFuelTypes: async () => apiClient.get('/fuel-types', { auth: false }),
    getPowertrainTypes: async () => apiClient.get('/powertrain-types', { auth: false }),

    // ---------------------------------------------------------------- offers

    getCarWithId: async (id) => apiClient.get(`/offers/${encodeURIComponent(id)}`, { auth: false }),

    /** Search with the page filter objects (names) or an OfferFilterModel; currentPage is 1-based. */
    getCarsWithFilters: async (filter, sortBy, sortOrder, offersPerPage, currentPage) => {
        const [sort, order] = resolveSort(sortBy, sortOrder);
        return apiClient.post('/offers/search', await toOfferFilterModel(filter), {
            auth: false,
            query: {
                'sort-by': sort,
                'sort-order': order,
                'offers-per-page': toPerPage(offersPerPage),
                'current-page': toPage(currentPage)
            }
        });
    },

    getOffersWithFilters: async (filter, sortBy, sortOrder, offersPerPage, currentPage) =>
        APIMethods.getCarsWithFilters(filter, sortBy, sortOrder, offersPerPage, currentPage),

    /** Number of offers matching the filter, as a plain number. */
    getNumberOfFilteredCars: async (filter) => {
        const count = await apiClient.post('/offers/search/count', await toOfferFilterModel(filter), { auth: false });
        const number = Number(count);
        return Number.isNaN(number) ? 0 : number;
    },

    getOffersForMedianPoint: async (medianVal, filter, offersPerPage, currentPage) =>
        apiClient.post('/offers/search/median-point', await toOfferFilterModel(filter), {
            auth: false,
            query: {
                'median-val': Math.round(Number(medianVal)),
                'offers-per-page': toPerPage(offersPerPage),
                'current-page': toPage(currentPage)
            }
        }),

    getOffersForMinMaxPoint: async (minmaxVal, minmaxValType, filter, offersPerPage, currentPage) =>
        apiClient.post('/offers/search/minmax-point', await toOfferFilterModel(filter), {
            auth: false,
            query: {
                'minmax-val': Math.round(Number(minmaxVal)),
                'minmax-val-type': minmaxValType,
                'offers-per-page': toPerPage(offersPerPage),
                'current-page': toPage(currentPage)
            }
        }),

    /** Price comparison graphs data (ComparisonGraphsData). */
    getPriceComparisonData: async (filters, showMedian = false, showPriceRange = false, showPriceDistribution = false,
                                   showPriceFluctuation = false, showOffersVolume = false) =>
        apiClient.post('/offers/statistics', filters, {
            auth: false,
            query: {
                'show-median': showMedian,
                'show-price-range': showPriceRange,
                'show-price-distribution': showPriceDistribution,
                'show-price-fluctuation': showPriceFluctuation,
                'show-offers-volume': showOffersVolume
            }
        }),

    /** Listings of the logged-in user. */
    getMyListings: async () => apiClient.get(`/offers/seller/${encodeURIComponent(requireUserId())}`),

    /** Removes (deactivates) an own offer. */
    removeOffer: async (offerId) => apiClient.delete(`/offers/${encodeURIComponent(offerId)}`),

    /**
     * Creates an offer: multipart part `json` (Offer, sellerId = logged-in user id) and parts `files` (images).
     * Returns the new offer id.
     */
    addOffer: async (offer, files = []) => {
        const formData = new FormData();
        formData.append('json', new Blob([JSON.stringify({ ...offer, sellerId: requireUserId() })], { type: 'application/json' }));
        for (const file of files || []) {
            formData.append('files', file);
        }
        return apiClient.post('/offers', formData);
    },

    getOffersByIds: async (ids) => apiClient.post('/offers/by-ids', ids),

    // ---------------------------------------------------------------- images

    /** All images of an offer as byte arrays. */
    getImages: async (offerId) => apiClient.get(`/images/offers/${encodeURIComponent(offerId)}`, { auth: false }),

    /** First image of an offer as raw bytes; null when the offer has no image (404). */
    getImageByOfferId: async (offerId) => {
        try {
            return await apiClient.get(`/images/offers/${encodeURIComponent(offerId)}/first`, { auth: false });
        } catch (error) {
            if (error instanceof ApiError && error.status === 404) {
                return null;
            }
            throw error;
        }
    },

    /** First image of an offer as data URL; null when there is none or it cannot be loaded. */
    getFirstImageDataUrl: async (offerId) => {
        try {
            return imageBytesToDataUrl(await APIMethods.getImageByOfferId(offerId));
        } catch (error) {
            console.log(`[APIMethods][getFirstImageDataUrl] - Cannot fetch image for offer ${offerId}: ${error}`);
            return null;
        }
    },

    // ---------------------------------------------------------------- saved cars

    getSavedCars: async () => apiClient.get(`/saved-cars/${encodeURIComponent(requireUserId())}`),

    addSavedCar: async (carId) => apiClient.post('/saved-cars', { carId: carId, userId: requireUserId() }),

    removeSavedCar: async (carId) =>
        apiClient.delete(`/saved-cars/${encodeURIComponent(requireUserId())}/${encodeURIComponent(carId)}`),

    // ---------------------------------------------------------------- saved searches

    getSavedSearches: async () => apiClient.get(`/saved-searches/${encodeURIComponent(requireUserId())}`),

    /** Saves a search (SavedSearch body; userId is set to the logged-in user). Returns the new id. */
    addNewSavedSearch: async (savedSearch) => {
        const body = { ...savedSearch, userId: requireUserId() };
        delete body.id;
        return apiClient.post('/saved-searches', body);
    },

    removeSavedSearch: async (searchId) =>
        apiClient.delete(`/saved-searches/${encodeURIComponent(requireUserId())}/${encodeURIComponent(searchId)}`),

    // ---------------------------------------------------------------- ratings

    /** Seller rating {sellerId, rating, numOfRatings}; null when the seller has no ratings yet (404). */
    getSellerRating: async (sellerId) => {
        try {
            return await apiClient.get(`/ratings/${encodeURIComponent(sellerId)}`, { auth: false });
        } catch (error) {
            if (error instanceof ApiError && error.status === 404) {
                return null;
            }
            throw error;
        }
    },

    giveSellerRating: async (sellerId, rating) =>
        apiClient.post('/ratings', { sellerId: sellerId, userId: requireUserId(), rating: rating }),

    // ---------------------------------------------------------------- registration

    /** Returns GenericResponseModel {bodyPayload, statusMessage, statusCode}; throws ApiError (message = statusMessage). */
    registerInitiate: async (registrationBody) =>
        apiClient.post('/auth/register', registrationBody, { auth: false, redirectOn401: false }),

    verifyAccount: async (token) =>
        apiClient.get('/auth/verify-registration', { query: { token: token }, auth: false, redirectOn401: false }),

    // ---------------------------------------------------------------- not available in the monolith
    // There is no backend endpoint for these (see backend ENDPOINTS.md). They fail with a clear error
    // so callers can fall back instead of calling a path that does not exist.

    resetPasswordSendEmail: async () => { throw new ApiError(501, { message: 'Password reset is not available yet.' }, null); },
    resetPasswordInitiate: async () => { throw new ApiError(501, { message: 'Password reset is not available yet.' }, null); }
};

export default APIMethods;
