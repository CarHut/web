import Constants from '../constants/Constants.js';

/**
 * Error thrown for every non-2xx answer. Carries the backend error JSON
 * {timestamp, status, error, message, path} when the server sent one.
 */
export class ApiError extends Error {
    constructor(status, body, path) {
        const message = (body && (body.message || body.statusMessage || body.error))
            || (typeof body === 'string' && body)
            || `Request failed with status ${status}`;
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.body = body;
        this.error = body && body.error;
        this.timestamp = body && body.timestamp;
        this.path = (body && body.path) || path;
    }
}

/** Removes everything the app keeps about the logged-in user. */
export const clearSession = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('userId');
    localStorage.removeItem('chats');
    localStorage.removeItem('socket');
};

const handleUnauthorized = () => {
    clearSession();
    window.dispatchEvent(new Event('storage'));
    if (window.location.pathname !== '/login') {
        window.location.assign('/login');
    }
};

const parseBody = async (response) => {
    if (response.status === 204) {
        return null;
    }
    const text = await response.text();
    if (text === '') {
        return null;
    }
    const contentType = response.headers.get('Content-Type') || '';
    if (contentType.includes('json')) {
        try {
            return JSON.parse(text);
        } catch (e) {
            return text;
        }
    }
    return text;
};

/**
 * fetch wrapper for the CarHut API.
 *
 * @param path      path below the API base, e.g. '/brands'
 * @param options   method, body (object -> JSON, FormData/string as is), query (object),
 *                  auth (default true: send the Bearer token if present),
 *                  redirectOn401 (default true: clear the session and go to /login on 401)
 * @returns the parsed body (JSON, text or null for empty answers)
 * @throws ApiError for non-2xx answers
 */
const request = async (path, options = {}) => {
    const { method = 'GET', body, query, auth = true, redirectOn401 = true, headers = {} } = options;

    let url = Constants.apiBaseUrl + path;
    if (query) {
        const params = new URLSearchParams();
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, value);
            }
        });
        const queryString = params.toString();
        if (queryString) {
            url += (url.includes('?') ? '&' : '?') + queryString;
        }
    }

    const requestHeaders = { ...headers };
    const token = localStorage.getItem('token');
    if (auth && token) {
        requestHeaders['Authorization'] = 'Bearer ' + token;
    }

    let requestBody = body;
    if (body !== undefined && body !== null && !(body instanceof FormData) && typeof body !== 'string') {
        requestBody = JSON.stringify(body);
        requestHeaders['Content-Type'] = 'application/json';
    } else if (typeof body === 'string' && !requestHeaders['Content-Type']) {
        requestHeaders['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, { method, headers: requestHeaders, body: requestBody });
    const data = await parseBody(response);

    if (!response.ok) {
        if (response.status === 401 && redirectOn401) {
            handleUnauthorized();
        }
        throw new ApiError(response.status, data, path);
    }
    return data;
};

const apiClient = {
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' })
};

export default apiClient;
