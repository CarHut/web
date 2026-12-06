import { useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { authApi, usersApi } from '../api/endpoints'
import { chatSocket } from '../messaging/chatSocket'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { session } from './session'

/** Loads the profile for a fresh token and stores the session. */
async function startSession(token: string): Promise<void> {
  const me = await usersApi.me(token)
  session.set({ token, user: { id: me.id, username: me.username } })
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const current = useSyncExternalStore(session.subscribe, session.get)

  // Keep the chat socket in step with the session.
  useEffect(() => {
    if (current) {
      chatSocket.connect(current.token)
    } else {
      chatSocket.disconnect()
    }
  }, [current])

  const login = useCallback(async (username: string, password: string) => {
    const token = await authApi.login({ username, password })
    await startSession(token)
  }, [])

  const loginWithGoogleCode = useCallback(async (code: string) => {
    const token = await authApi.googleToken(code)
    await startSession(token)
  }, [])

  const startGoogleLogin = useCallback(async () => {
    const url = await authApi.googleAuthorizationUrl()
    window.location.assign(url)
  }, [])

  const logout = useCallback(() => {
    // Stateless JWT: there is no server-side logout.
    session.clear()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: current?.user ?? null,
      isLoggedIn: current !== null,
      login,
      loginWithGoogleCode,
      startGoogleLogin,
      logout,
    }),
    [current, login, loginWithGoogleCode, startGoogleLogin, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
