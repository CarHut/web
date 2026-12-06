/*
 * The logged-in session (JWT + basic user info), persisted in localStorage.
 * Components read it through AuthContext; this module is the single place that
 * touches localStorage and notifies subscribers (no window "storage" event hacks).
 */

export interface SessionUser {
  id: string
  username: string
}

export interface Session {
  token: string
  user: SessionUser
}

const TOKEN_KEY = 'carhut.token'
const USER_KEY = 'carhut.user'

type Listener = (session: Session | null) => void
const listeners = new Set<Listener>()

const read = (): Session | null => {
  const token = localStorage.getItem(TOKEN_KEY)
  const rawUser = localStorage.getItem(USER_KEY)
  if (!token || !rawUser) {
    return null
  }
  try {
    const user = JSON.parse(rawUser) as SessionUser
    return user && user.id && user.username ? { token, user } : null
  } catch {
    return null
  }
}

let current: Session | null = read()

const notify = () => listeners.forEach((listener) => listener(current))

// Keep tabs in sync: another tab logging in/out changes localStorage.
window.addEventListener('storage', (event) => {
  if (event.key === TOKEN_KEY || event.key === USER_KEY || event.key === null) {
    current = read()
    notify()
  }
})

export const session = {
  get: (): Session | null => current,

  getToken: (): string | null => current?.token ?? localStorage.getItem(TOKEN_KEY),


  set: (next: Session) => {
    localStorage.setItem(TOKEN_KEY, next.token)
    localStorage.setItem(USER_KEY, JSON.stringify(next.user))
    current = next
    notify()
  },

  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    const wasLoggedIn = current !== null
    current = null
    if (wasLoggedIn) {
      notify()
    }
  },

  subscribe: (listener: Listener): (() => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
