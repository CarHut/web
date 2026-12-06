interface StarRatingProps {
  /** 0-5, fractions allowed. */
  value: number
  className?: string
}

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8L12 2.5z'

/** Read-only row of five stars, partly filled for fractional ratings. */
export function StarRating({ value, className = 'h-5 w-5' }: StarRatingProps) {
  const clamped = Math.max(0, Math.min(5, value))
  return (
    <span className="inline-flex" role="img" aria-label={`Rated ${clamped.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, clamped - i))
        return (
          <span key={i} className={`relative inline-block ${className}`}>
            <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full text-border" fill="currentColor" aria-hidden="true">
              <path d={STAR} />
            </svg>
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <svg viewBox="0 0 24 24" className={`h-full text-accent ${className}`} fill="currentColor" aria-hidden="true">
                <path d={STAR} />
              </svg>
            </span>
          </span>
        )
      })}
    </span>
  )
}

export { STAR as STAR_PATH }
