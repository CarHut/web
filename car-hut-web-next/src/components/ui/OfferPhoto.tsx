import { useState, type ReactNode } from 'react'
import { imagesApi, type ImageSize } from '../../api/endpoints'

export function CarPlaceholderIcon({ className = 'h-10 w-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden="true">
      <path d="M4 17h40M8 17l3-7c1-2 2-3 5-3h14c3 0 5 1 7 3l5 4c1 1 2 2 2 3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13" cy="18" r="3" />
      <circle cx="35" cy="18" r="3" />
    </svg>
  )
}

interface OfferPhotoProps {
  offerId: string
  /** thumb (480 px, for cards) or full. */
  size?: ImageSize
  alt?: string
  /** Size the box (height or aspect ratio); the photo covers it, so the layout does not move when it loads. */
  className?: string
  /** Shown when the offer has no photo (404) or it cannot be loaded. */
  fallback?: ReactNode
}

/**
 * The offer's first photo as a plain, lazily loaded image (cached by the browser). Shows a pulsing box until it
 * has loaded and the fallback when there is none.
 */
export function OfferPhoto({ offerId, size = 'thumb', alt = '', className = '', fallback }: OfferPhotoProps) {
  const src = imagesApi.firstFileUrl(offerId, size)
  // Keyed by src, so a recycled component (another offer) starts over without an effect.
  const [state, setState] = useState<{ src: string; status: 'loaded' | 'failed' } | null>(null)
  const status = state?.src === src ? state.status : 'loading'

  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-border/40 text-muted ${className}`}>
      {status === 'failed' ? (
        (fallback ?? <CarPlaceholderIcon />)
      ) : (
        <>
          {status === 'loading' && <div className="absolute inset-0 animate-pulse bg-border/60" aria-hidden="true" />}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={() => setState({ src, status: 'loaded' })}
            onError={() => setState({ src, status: 'failed' })}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
              status === 'loaded' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      )}
    </div>
  )
}
