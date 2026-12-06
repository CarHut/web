import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { authApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { Notice } from '../components/ui/Notice'
import { TextField } from '../components/ui/TextField'
import { paths } from '../routes/paths'
import {
  isValidEmail,
  passwordChecks,
  validateRegistration,
  type RegistrationErrors,
  type RegistrationForm,
} from '../utils/validation'

interface LoginLocationState {
  /** Where to go after logging in (set by RequireAuth and "log in to …" links). */
  from?: string
  error?: string
}

type Mode = 'login' | 'register' | 'reset'

const primaryButton =
  'flex min-h-11 w-full items-center justify-center rounded-lg bg-accent px-4 font-semibold text-accent-on transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  )
}

function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const { startGoogleLogin } = useAuth()
  const [busy, setBusy] = useState(false)
  const onClick = async () => {
    setBusy(true)
    try {
      await startGoogleLogin()
    } catch {
      onError('Google login is not available right now.')
      setBusy(false)
    }
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-border bg-bg px-4 font-medium transition hover:border-muted disabled:opacity-60"
    >
      <GoogleIcon />
      {busy ? 'Opening Google…' : 'Continue with Google'}
    </button>
  )
}

function LoginForm({ from, initialError, onForgot }: { from: string; initialError: string | null; onForgot: () => void }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState<string | null>(initialError)
  const [busy, setBusy] = useState(false)

  const usernameError = touched && !username.trim() ? 'Enter your username.' : null
  const passwordError = touched && !password ? 'Enter your password.' : null

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (!username.trim() || !password) {
      return
    }
    setBusy(true)
    setError(null)
    try {
      await login(username.trim(), password)
      navigate(from, { replace: true })
    } catch (e) {
      setError(
        e instanceof ApiError && (e.status === 401 || e.status === 400)
          ? 'Wrong username or password.'
          : e instanceof ApiError && e.status === 429
            ? 'Too many attempts. Please wait a minute and try again.'
            : 'Cannot log in right now. Please try again later.',
      )
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && <Notice tone="error">{error}</Notice>}
      <TextField
        label="Username"
        name="username"
        autoComplete="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        error={usernameError}
      />
      <div>
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
        />
        <button type="button" onClick={onForgot} className="mt-2 min-h-11 text-sm font-medium text-accent hover:underline sm:min-h-0">
          Forgot password?
        </button>
      </div>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  )
}

const emptyRegistration: RegistrationForm = { firstName: '', surname: '', username: '', email: '', password: '', repeatedPassword: '' }

function RegisterForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState<RegistrationForm>(emptyRegistration)
  // Errors show once a field was left, or after the first submit.
  const [touched, setTouched] = useState<Partial<Record<keyof RegistrationForm, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  // A backend error that names a field (taken username or e-mail); shown under that field until it changes.
  const [serverFieldError, setServerFieldError] = useState<{ name: keyof RegistrationForm; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const errors: RegistrationErrors = validateRegistration(form)
  const shown = (name: keyof RegistrationForm): string | null => {
    const clientError = submitted || touched[name] ? errors[name] : undefined
    return clientError ?? (serverFieldError?.name === name ? serverFieldError.message : null)
  }

  const field = (name: keyof RegistrationForm) => ({
    name,
    value: form[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [name]: e.target.value }))
      if (serverFieldError?.name === name) {
        setServerFieldError(null)
      }
    },
    onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
    error: shown(name),
  })

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    setServerError(null)
    setServerFieldError(null)
    const formElement = event.currentTarget
    if (Object.keys(errors).length > 0) {
      // Focus the first invalid field once the errors are rendered.
      requestAnimationFrame(() => formElement.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try {
      const response = await authApi.register({
        firstName: form.firstName.trim(),
        surname: form.surname.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        repeatedPassword: form.repeatedPassword,
      })
      if (response && response.bodyPayload === true) {
        navigate(`${paths.registerEmailSent}?email=${encodeURIComponent(form.email.trim())}`)
        return
      }
      setServerError(response?.statusMessage || 'Registration failed. Please try again later.')
    } catch (e) {
      const fieldName = e instanceof ApiError && e.body && typeof e.body === 'object' ? e.body.field : undefined
      if (e instanceof ApiError && (fieldName === 'username' || fieldName === 'email')) {
        setServerFieldError({ name: fieldName, message: e.message })
        requestAnimationFrame(() => formElement.querySelector<HTMLInputElement>(`[name="${fieldName}"]`)?.focus())
        setBusy(false)
        return
      }
      setServerError(
        e instanceof ApiError && e.status === 503
          ? 'Registration is not available right now: this server cannot send verification e-mails.'
          : e instanceof ApiError && e.status === 429
            ? 'Too many attempts. Please wait a minute and try again.'
            : e instanceof ApiError && e.status < 500
              ? e.message
              : 'Registration failed. Please try again later.',
      )
    }
    setBusy(false)
  }

  const checks = passwordChecks(form.password)

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {serverError && <Notice tone="error">{serverError}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" autoComplete="given-name" {...field('firstName')} />
        <TextField label="Surname" autoComplete="family-name" {...field('surname')} />
      </div>
      <TextField label="Username" autoComplete="username" hint="At least 5 characters, no spaces." {...field('username')} />
      <TextField label="E-mail" type="email" autoComplete="email" inputMode="email" {...field('email')} />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={
          form.password ? (
            <ul className="grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2" aria-label="Password rules">
              {checks.map((check) => (
                <li key={check.label} className={check.ok ? 'text-emerald-400' : 'text-muted'}>
                  <span aria-hidden="true">{check.ok ? '✓' : '○'}</span> {check.label}
                  <span className="sr-only">{check.ok ? ' (met)' : ' (missing)'}</span>
                </li>
              ))}
            </ul>
          ) : (
            '8+ characters with upper and lower case letters, a digit and a special character.'
          )
        }
        {...field('password')}
      />
      <TextField label="Repeat password" type="password" autoComplete="new-password" {...field('repeatedPassword')} />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? 'Creating account…' : 'Create account'}
      </button>
      <p className="text-center text-xs text-muted">We will send you an e-mail to verify your address.</p>
    </form>
  )
}

function ResetRequestForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const emailError = touched && !isValidEmail(email.trim()) ? 'Enter the e-mail address of your account.' : null

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (!isValidEmail(email.trim())) {
      return
    }
    setBusy(true)
    setStatus(null)
    try {
      await authApi.resetPasswordSendEmail(email.trim())
      setStatus({ tone: 'success', text: `If an account uses ${email.trim()}, we sent it a link to set a new password.` })
    } catch (e) {
      setStatus({
        tone: 'error',
        text:
          e instanceof ApiError && e.status === 501
            ? 'Password reset is not available yet. Please contact us if you cannot log in.'
            : 'Cannot send the e-mail right now. Please try again later.',
      })
    }
    setBusy(false)
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <p className="text-sm text-muted">Enter the e-mail address of your account and we will send you a link to set a new password.</p>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <TextField
        label="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={() => setTouched(true)}
        error={emailError}
      />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? 'Sending…' : 'Send reset link'}
      </button>
      <button type="button" onClick={onBack} className="min-h-11 w-full text-sm font-medium text-accent hover:underline">
        Back to log in
      </button>
    </form>
  )
}

/** /login: log in, register (?mode=register) and the password reset request (?mode=reset). */
export default function LoginPage() {
  const { isLoggedIn } = useAuth()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const state = (location.state ?? {}) as LoginLocationState
  const [googleError, setGoogleError] = useState<string | null>(null)
  const raw = params.get('mode')
  const mode: Mode = raw === 'register' || raw === 'reset' ? raw : 'login'
  const from = state.from ?? paths.main

  // Switching tabs keeps the router state, so the redirect target survives.
  const setMode = (next: Mode) => {
    setGoogleError(null)
    setParams(next === 'login' ? {} : { mode: next }, { replace: true, state: location.state })
  }

  useEffect(() => {
    const titles: Record<Mode, string> = { login: 'Log in', register: 'Create account', reset: 'Reset password' }
    document.title = `${titles[mode]} – CarHut`
    return () => {
      document.title = 'CarHut'
    }
  }, [mode])

  if (isLoggedIn) {
    return <Navigate to={from} replace />
  }

  const tab = (value: Exclude<Mode, 'reset'>, label: string) => (
    <button
      type="button"
      role="tab"
      id={`tab-${value}`}
      aria-selected={mode === value}
      aria-controls="auth-panel"
      onClick={() => setMode(value)}
      className={`min-h-11 flex-1 rounded-md text-sm font-semibold transition ${
        mode === value ? 'bg-surface text-text shadow' : 'text-muted hover:text-text'
      }`}
    >
      {label}
    </button>
  )

  return (
    <section className="mx-auto w-full max-w-md px-4 py-8 sm:py-14">
      <h1 className="text-2xl font-bold sm:text-3xl">
        {mode === 'register' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Welcome back'}
      </h1>
      <p className="mt-1 text-sm text-muted">
        {mode === 'register'
          ? 'Save cars and searches, list your own car and chat with sellers.'
          : mode === 'reset'
            ? 'We will help you get back into your account.'
            : 'Log in to see your saved cars, listings and chats.'}
      </p>
      {state.from && mode === 'login' && <Notice className="mt-4">Please log in to continue.</Notice>}

      <div className="mt-6 rounded-2xl border border-border bg-surface/60 p-5 sm:p-6">
        {mode !== 'reset' && (
          <div role="tablist" aria-label="Log in or register" className="mb-6 flex gap-1 rounded-lg bg-bg p-1">
            {tab('login', 'Log in')}
            {tab('register', 'Register')}
          </div>
        )}
        <div
          id="auth-panel"
          role={mode === 'reset' ? undefined : 'tabpanel'}
          aria-labelledby={mode === 'reset' ? undefined : `tab-${mode}`}
        >
          {mode === 'login' && <LoginForm from={from} initialError={state.error ?? null} onForgot={() => setMode('reset')} />}
          {mode === 'register' && <RegisterForm />}
          {mode === 'reset' && <ResetRequestForm onBack={() => setMode('login')} />}
        </div>

        {mode !== 'reset' && (
          <>
            <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-muted" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            {googleError && (
              <Notice tone="error" className="mb-3">
                {googleError}
              </Notice>
            )}
            <GoogleButton onError={setGoogleError} />
          </>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        <Link to={paths.main} className="inline-flex min-h-11 items-center hover:text-text">
          ← Back to CarHut
        </Link>
      </p>
    </section>
  )
}
