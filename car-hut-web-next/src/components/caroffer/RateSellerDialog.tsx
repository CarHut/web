import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/client'
import { ratingsApi } from '../../api/endpoints'
import { STAR_PATH } from './StarRating'

interface RateSellerDialogProps {
  sellerId: string
  sellerName: string
  /** Current average, used as the starting selection. */
  currentRating: number | null
  onClose: () => void
  /** Called after the rating was saved. */
  onRated: () => void
}

type Status = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; message: string }

/** Modal to give a seller 1-5 stars (port of RateSellerOverlay). */
export function RateSellerDialog({ sellerId, sellerName, currentRating, onClose, onRated }: RateSellerDialogProps) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const dialog = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)

  useEffect(() => {
    close.current = onClose
  }, [onClose])

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialog.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        close.current()
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [])

  const shown = hover || rating || Math.round(currentRating ?? 0)

  const submit = async () => {
    if (rating < 1 || rating > 5) {
      return
    }
    setStatus({ kind: 'saving' })
    try {
      await ratingsApi.give(sellerId, rating)
      setStatus({ kind: 'saved' })
      onRated()
    } catch (error) {
      const message =
        error instanceof ApiError && error.status === 400
          ? error.message || 'This rating cannot be saved.'
          : 'Cannot save the rating right now. Please try again later.'
      setStatus({ kind: 'error', message })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rate-seller-title"
        className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="rate-seller-title" className="text-lg font-semibold">
              Rate seller
            </h2>
            <p className="text-sm text-muted">{sellerName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:text-text"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {status.kind === 'saved' ? (
          <p className="mt-6 rounded-lg bg-accent/10 px-4 py-3 text-sm text-accent">Thank you, your rating was saved.</p>
        ) : (
          <>
            <div className="mt-6 flex justify-center gap-1" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} star${value > 1 ? 's' : ''}`}
                  onClick={() => setRating(value)}
                  onMouseEnter={() => setHover(value)}
                  className="flex h-12 w-12 items-center justify-center rounded-lg transition hover:scale-110"
                >
                  <svg viewBox="0 0 24 24" className={`h-9 w-9 ${value <= shown ? 'text-accent' : 'text-border'}`} fill="currentColor" aria-hidden="true">
                    <path d={STAR_PATH} />
                  </svg>
                </button>
              ))}
            </div>
            {status.kind === 'error' && <p className="mt-4 text-center text-sm text-red-400">{status.message}</p>}
            <button
              type="button"
              onClick={submit}
              disabled={rating === 0 || status.kind === 'saving'}
              className="mt-6 min-h-11 w-full rounded-lg bg-accent px-4 font-semibold text-accent-on transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status.kind === 'saving' ? 'Saving…' : rating === 0 ? 'Pick 1 to 5 stars' : `Give ${rating} star${rating > 1 ? 's' : ''}`}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
