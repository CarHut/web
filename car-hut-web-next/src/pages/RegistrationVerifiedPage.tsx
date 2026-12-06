import { Link, useSearchParams } from 'react-router-dom'
import { authApi } from '../api/endpoints'
import { MessageCard } from '../components/ui/MessageCard'
import { Spinner } from '../components/ui/Notice'
import { useAsync } from '../hooks/useAsync'
import { paths } from '../routes/paths'

const buttonClass = 'rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-on transition hover:brightness-110'

/** /register/successfulVerification?token=: verifies the account from the e-mail link. */
export default function RegistrationVerifiedPage() {
  const [params] = useSearchParams()
  const token = params.get('token')?.trim() ?? ''
  const result = useAsync(async () => (await authApi.verifyRegistration(token))?.bodyPayload === true, token ? `verify:${token}` : null)

  if (!token) {
    return (
      <MessageCard
        icon="error"
        title="Verification link is incomplete"
        actions={
          <Link to={`${paths.login}?mode=register`} className={buttonClass}>
            Register again
          </Link>
        }
      >
        Open the link from the e-mail we sent you, or copy the whole address into the browser.
      </MessageCard>
    )
  }
  if (result.status === 'loading') {
    return (
      <div className="flex justify-center px-4 py-24">
        <Spinner label="Verifying your account" />
      </div>
    )
  }
  if (result.status === 'success' && result.data) {
    return (
      <MessageCard
        icon="check"
        title="Your account is verified"
        actions={
          <Link to={paths.login} className={buttonClass}>
            Log in
          </Link>
        }
      >
        Brilliant! You can log in now.
      </MessageCard>
    )
  }
  return (
    <MessageCard
      icon="error"
      title="We could not verify your account"
      actions={
        <>
          <button type="button" onClick={result.reload} className="rounded-lg border border-border px-5 py-2.5 font-semibold transition hover:border-muted">
            Try again
          </button>
          <Link to={`${paths.login}?mode=register`} className={buttonClass}>
            Register again
          </Link>
        </>
      }
    >
      The link may have expired or already been used. If you already verified your account, just log in.
    </MessageCard>
  )
}
