import { Link, useSearchParams } from 'react-router-dom'
import { MessageCard } from '../components/ui/MessageCard'
import { paths } from '../routes/paths'

/** /register/emailSent?email=: shown after a successful registration request. */
export default function RegisterEmailSentPage() {
  const [params] = useSearchParams()
  const email = params.get('email')?.trim()

  return (
    <MessageCard
      icon="mail"
      title="Check your e-mail"
      actions={
        <Link to={paths.login} className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-on transition hover:brightness-110">
          Go to log in
        </Link>
      }
    >
      <p>
        We sent a verification link to {email ? <strong className="break-all text-text">{email}</strong> : 'your e-mail address'}.
        Open it to finish creating your account.
      </p>
      <p className="mt-3">Nothing there after a few minutes? Check your spam folder.</p>
    </MessageCard>
  )
}
