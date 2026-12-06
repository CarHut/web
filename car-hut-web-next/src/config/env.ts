const DEFAULT_API_BASE_URL = 'http://localhost:8090/api'

/** Base URL of the CarHut backend API, without a trailing slash. */
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

/** ws(s)://<host>/api/chat/ws, derived from the API base URL (http -> ws, https -> wss). */
export const CHAT_SOCKET_URL: string = (() => {
  const url = new URL(API_BASE_URL, window.location.origin)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${url.toString().replace(/\/+$/, '')}/chat/ws`
})()
