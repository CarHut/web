import { createContext } from 'react'
import type { SessionUser } from './session'

export interface AuthContextValue {
  user: SessionUser | null
  isLoggedIn: boolean
  /** Throws ApiError (401 for wrong credentials). */
  login: (username: string, password: string) => Promise<void>
  /** Finishes Google login with the code Google sent back. */
  loginWithGoogleCode: (code: string) => Promise<void>
  /** Sends the browser to Google's consent page. */
  startGoogleLogin: () => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
