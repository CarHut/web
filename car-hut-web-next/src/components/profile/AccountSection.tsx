import { useNavigate } from 'react-router-dom'
import { usersApi } from '../../api/endpoints'
import { useAuth } from '../../auth/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { paths } from '../../routes/paths'
import { EmptyState, Notice } from '../ui/Notice'
import { SectionHeader } from './SectionHeader'
import { secondaryButton } from './styles'

const accountAge = (registered: string | null): string | null => {
  if (!registered) {
    return null
  }
  const start = new Date(registered)
  if (Number.isNaN(start.getTime())) {
    return null
  }
  const days = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86_400_000))
  const years = Math.floor(days / 365)
  const rest = days - years * 365
  const parts = [years > 0 ? `${years} year${years > 1 ? 's' : ''}` : null, `${rest} day${rest === 1 ? '' : 's'}`]
  return `${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} (${parts.filter(Boolean).join(' and ')})`
}

const REGISTRATION_TYPES: Record<string, string> = { BASIC: 'Username and password', GOOGLE: 'Google', OAUTH2: 'Google' }

/** Account details (port of Account). The backend has no endpoints to edit them yet. */
export function AccountSection() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const me = useAsync(() => usersApi.me(), user ? `me:${user.id}` : null)

  const onLogout = () => {
    logout()
    navigate(paths.main)
  }

  const logoutButton = (
    <button type="button" onClick={onLogout} className={secondaryButton}>
      Log out
    </button>
  )

  if (me.status === 'loading') {
    return (
      <>
        <SectionHeader title="Account" actions={logoutButton} />
        <div className="h-72 animate-pulse rounded-xl bg-border/50" aria-label="Loading account" />
      </>
    )
  }
  if (me.status === 'error') {
    return (
      <>
        <SectionHeader title="Account" actions={logoutButton} />
        <EmptyState
          title="Cannot load your account"
          text="Please try again in a moment."
          action={
            <button type="button" onClick={me.reload} className={secondaryButton}>
              Try again
            </button>
          }
        />
      </>
    )
  }

  const profile = me.data
  const fullName = [profile.firstName, profile.surname].filter((p) => p && p.trim()).join(' ')
  const rows: Array<[string, string | null]> = [
    ['Name', fullName || null],
    ['Username', profile.username],
    ['E-mail', profile.email],
    ['Member since', accountAge(profile.dateRegistered)],
    ['Sign-in method', profile.registrationType ? (REGISTRATION_TYPES[profile.registrationType] ?? profile.registrationType) : null],
    ['Offers posted', profile.numOfOfferedCars !== null ? String(profile.numOfOfferedCars) : null],
  ]

  return (
    <>
      <SectionHeader title="Account" description="Your profile details." actions={logoutButton} />
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <dl className="divide-y divide-border">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="break-all font-medium sm:text-right">{value ?? <span className="text-muted">Not set</span>}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-6 rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-semibold">Password</h2>
        <p className="mt-1 text-sm text-muted">Change the password you use to log in.</p>
        <Notice className="mt-4">
          Changing your password and editing profile details are not available yet. They will appear here once the server
          supports them.
        </Notice>
      </div>
    </>
  )
}
