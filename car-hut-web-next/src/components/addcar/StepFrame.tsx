import { useEffect, type FormEvent, type ReactNode } from 'react'

interface StepFrameProps {
  title: string
  description?: ReactNode
  children: ReactNode
  onNext: () => void
  onBack: (() => void) | null
  nextLabel?: string
  /** Disables the buttons and shows the next button as busy. */
  busy?: boolean
  /** Replaces the default next button (summary step). */
  footerExtra?: ReactNode
}

/** Card of one wizard step: heading, fields, and Back / Next at the bottom (Enter submits). */
export function StepFrame({ title, description, children, onNext, onBack, nextLabel = 'Next', busy = false, footerExtra }: StepFrameProps) {
  useEffect(() => {
    document.title = `${title} · Add a car · CarHut`
  }, [title])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!busy) {
      onNext()
    }
  }

  return (
    <form noValidate onSubmit={submit} className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
      {footerExtra}
      <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-5">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            disabled={busy}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:border-muted disabled:opacity-50"
          >
            <span aria-hidden="true">←</span> Back
          </button>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={busy}
          aria-busy={busy || undefined}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-on transition hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
        >
          {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent-on/30 border-t-accent-on" aria-hidden="true" />}
          {nextLabel} {!busy && <span aria-hidden="true">→</span>}
        </button>
      </div>
    </form>
  )
}
