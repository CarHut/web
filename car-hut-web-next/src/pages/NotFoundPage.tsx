import { Link } from 'react-router-dom'
import { paths } from '../routes/paths'

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-20 text-center">
      <p className="text-6xl font-extrabold text-accent">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted">The page you are looking for does not exist or was moved.</p>
      <Link
        to={paths.main}
        className="mt-8 rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-on transition hover:brightness-110"
      >
        Back to the main page
      </Link>
    </section>
  )
}
