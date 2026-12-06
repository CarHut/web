import { API_BASE_URL } from '../config/env'
import { session } from '../auth/session'
import type { ApiErrorBody } from './types'

/** Error thrown for every non-2xx answer; carries the backend error body when there is one. */
export class ApiError extends Error {
  readonly status: number
  readonly body: ApiErrorBody | string | null
  readonly path: string | null

  constructor(status: number, body: ApiErrorBody | string | null, path: string | null) {
    const message =
      (body && typeof body === 'object' && (body.message || body.statusMessage || body.error)) ||
      (typeof body === 'string' && body) ||
      `Request failed with status ${status}`
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
    this.path = (body && typeof body === 'object' && body.path) || path
  }
}

type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** Objects are sent as JSON; FormData and strings as they are. */
  body?: unknown
  query?: Record<string, QueryValue>
  /** Send the Bearer token when there is one (default true). */
  auth?: boolean
  /** On 401: clear the session so the app sends the user to /login (default true). */
  logoutOn401?: boolean
  headers?: Record<string, string>
  signal?: AbortSignal
}

const buildUrl = (path: string, query?: Record<string, QueryValue>): string => {
  let url = API_BASE_URL + path
  if (query) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value))
      }
    }
    const queryString = params.toString()
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString
    }
  }
  return url
}

const parseBody = async (response: Response): Promise<unknown> => {
  if (response.status === 204) {
    return null
  }
  const text = await response.text()
  if (text === '') {
    return null
  }
  const contentType = response.headers.get('Content-Type') ?? ''
  if (contentType.includes('json')) {
    try {
      return JSON.parse(text)
    } catch {
      return text
    }
  }
  return text
}

/** fetch wrapper for the CarHut API: returns the parsed body, throws ApiError for non-2xx answers. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true, logoutOn401 = true, headers = {}, signal } = options

  const requestHeaders: Record<string, string> = { ...headers }
  const token = session.getToken()
  if (auth && token) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  let requestBody: BodyInit | undefined
  if (body instanceof FormData) {
    requestBody = body
  } else if (typeof body === 'string') {
    requestBody = body
    requestHeaders['Content-Type'] ??= 'application/json'
  } else if (body !== undefined && body !== null) {
    requestBody = JSON.stringify(body)
    requestHeaders['Content-Type'] = 'application/json'
  }

  const response = await fetch(buildUrl(path, query), {
    method,
    headers: requestHeaders,
    body: requestBody,
    signal,
  })
  const data = await parseBody(response)

  if (!response.ok) {
    if (response.status === 401 && logoutOn401 && auth && token) {
      session.clear()
    }
    throw new ApiError(response.status, data as ApiErrorBody | string | null, path)
  }
  return data as T
}

export const apiClient = {
  request,
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),
  delete: <T = null>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
}
