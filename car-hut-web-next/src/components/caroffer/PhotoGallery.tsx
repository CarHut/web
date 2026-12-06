import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

interface PhotoGalleryProps {
  /** The offer's photos: the large one and its small version for the thumbnail strip. */
  images: { src: string; thumb: string }[]
  loading: boolean
  title: string
}

const SWIPE_THRESHOLD = 40

function CarSilhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="1.2" className={className} aria-hidden="true">
      <path d="M4 17h40M8 17l3-7c1-2 2-3 5-3h14c3 0 5 1 7 3l5 4c1 1 2 2 2 3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13" cy="18" r="3" />
      <circle cx="35" cy="18" r="3" />
    </svg>
  )
}

function Arrow({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Large photo with previous/next, thumbnails, arrow keys and swipe. */
export function PhotoGallery({ images, loading, title }: PhotoGalleryProps) {
  const [index, setIndex] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const thumbs = useRef<HTMLDivElement>(null)
  const count = images.length
  const current = count === 0 ? 0 : Math.min(index, count - 1)

  const go = (next: number) => {
    if (count > 0) {
      setIndex((next + count) % count)
    }
  }

  // Keep the active thumbnail visible.
  useEffect(() => {
    const active = thumbs.current?.querySelector<HTMLElement>(`[data-index="${current}"]`)
    active?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [current])

  if (loading) {
    return <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-border/60" aria-label="Loading photos" />
  }

  if (count === 0) {
    return (
      <div className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface text-muted sm:aspect-[16/7]">
        <CarSilhouette className="h-16 w-32 opacity-70" />
        <p className="text-sm">No photos for this offer</p>
      </div>
    )
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go(current - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      go(current + 1)
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    start.current = { x: event.clientX, y: event.clientY }
  }

  const onPointerUp = (event: PointerEvent) => {
    const from = start.current
    start.current = null
    if (!from) {
      return
    }
    const dx = event.clientX - from.x
    const dy = event.clientY - from.y
    if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? current + 1 : current - 1)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        className="group relative aspect-[4/3] max-h-[70vh] w-full touch-pan-y select-none overflow-hidden rounded-xl bg-black outline-none focus-visible:ring-2 focus-visible:ring-accent"
        role="region"
        aria-roledescription="carousel"
        aria-label={`Photos of ${title}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
      >
        <img
          key={images[current].src}
          src={images[current].src}
          decoding="async"
          alt={`${title}, photo ${current + 1} of ${count}`}
          className="h-full w-full object-contain"
          draggable={false}
        />
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(current - 1)}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
            >
              <Arrow direction="left" />
            </button>
            <button
              type="button"
              onClick={() => go(current + 1)}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
            >
              <Arrow direction="right" />
            </button>
          </>
        )}
        <p className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-white" aria-live="polite">
          {current + 1} / {count}
        </p>
      </div>

      {count > 1 && (
        <div ref={thumbs} className="flex gap-2 overflow-x-auto pb-1" aria-label="Photo thumbnails">
          {images.map((image, i) => (
            <button
              key={image.src}
              type="button"
              data-index={i}
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === current}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === current ? 'border-accent' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={image.thumb} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
