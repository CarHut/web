import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { paths } from '../routes/paths'

/**
 * "/" : Google sends the user back here with ?code=... after login.
 * With a code, finish the Google login; otherwise go to the main page.
 */
export default function RootRedirectPage() {
  const [searchParams] = useSearchParams()
  const code = searchParams.get('code')
  const { loginWithGoogleCode } = useAuth()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (!code || started.current) {
      return
    }
    started.current = true
    loginWithGoogleCode(code)
      .then(() => navigate(paths.main, { replace: true }))
      .catch(() => setFailed(true))
  }, [code, loginWithGoogleCode, navigate])

  if (!code) {
    return <Navigate to={paths.main} replace />
  }
  if (failed) {
    return <Navigate to={paths.login} replace state={{ error: 'Google login failed. Please try again.' }} />
  }
  return <p className="px-4 py-20 text-center text-muted">Signing you in…</p>
}
