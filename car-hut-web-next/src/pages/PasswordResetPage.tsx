import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { authApi } from '../api/endpoints'
import { MessageCard } from '../components/ui/MessageCard'
import { Notice } from '../components/ui/Notice'
import { TextField } from '../components/ui/TextField'
import { paths } from '../routes/paths'
import { passwordChecks, passwordError } from '../utils/validation'

/** /passwordReset?resetPasswordToken= (or ?token=): set a new password from the e-mail link. */
export default function PasswordResetPage() {
  const [params] = useSearchParams()
  const token = (params.get('resetPasswordToken') ?? params.get('token') ?? '').trim()
  const [password, setPassword] = useState('')
  const [repeated, setRepeated] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  if (!token) {
    return (
      <MessageCard
        icon="key"
        title="This reset link is incomplete"
        actions={
          <Link to={`${paths.login}?mode=reset`} className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-on transition hover:brightness-110">
            Request a new link
          </Link>
        }
      >
        Open the link from the password reset e-mail, or request a new one.
      </MessageCard>
    )
  }

  const pwdError = submitted ? passwordError(password) : null
  const repeatError = submitted ? (!repeated ? 'Repeat the new password.' : repeated !== password ? 'The passwords do not match.' : null) : null

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    setStatus(null)
    if (passwordError(password) || repeated !== password) {
      return
    }
    setBusy(true)
    try {
      await authApi.resetPassword(token, password, repeated)
      setStatus({ tone: 'success', text: 'Your password was changed. You can log in with it now.' })
    } catch (e) {
      setStatus({
        tone: 'error',
        text:
          e instanceof ApiError && e.status === 501
            ? 'Password reset is not available yet, so your password was not changed.'
            : e instanceof ApiError && e.status < 500
              ? 'This reset link is not valid any more. Please request a new one.'
              : 'Cannot change the password right now. Please try again later.',
      })
    }
    setBusy(false)
  }

  return (
    <section className="mx-auto w-full max-w-md px-4 py-8 sm:py-14">
      <h1 className="text-2xl font-bold sm:text-3xl">Set a new password</h1>
      <p className="mt-1 text-sm text-muted">Choose a password you do not use anywhere else.</p>
      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4 rounded-2xl border border-border bg-surface/60 p-5 sm:p-6">
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={pwdError}
          hint={
            <ul className="grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2" aria-label="Password rules">
              {passwordChecks(password).map((check) => (
                <li key={check.label} className={check.ok ? 'text-emerald-400' : 'text-muted'}>
                  <span aria-hidden="true">{check.ok ? '✓' : '○'}</span> {check.label}
                </li>
              ))}
            </ul>
          }
        />
        <TextField
          label="Repeat new password"
          type="password"
          autoComplete="new-password"
          value={repeated}
          onChange={(e) => setRepeated(e.target.value)}
          error={repeatError}
        />
        <button
          type="submit"
          disabled={busy}
          className="flex min-h-11 w-full items-center justify-center rounded-lg bg-accent px-4 font-semibold text-accent-on transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? 'Saving…' : 'Change password'}
        </button>
        <Link to={paths.login} className="flex min-h-11 items-center justify-center text-sm font-medium text-accent hover:underline">
          Back to log in
        </Link>
      </form>
    </section>
  )
}
