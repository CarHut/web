import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { paths } from '../routes/paths'
import { useAuth } from './useAuth'

/** Route guard: sends logged-out users to /login and remembers where they wanted to go. */
export function RequireAuth() {
  const { isLoggedIn } = useAuth()
  const location = useLocation()

  if (!isLoggedIn) {
    return <Navigate to={paths.login} replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}
