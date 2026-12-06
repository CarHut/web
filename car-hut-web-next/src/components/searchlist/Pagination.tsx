interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

const pageButton =
  'flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40'

/** Page numbers around the current page (with first/last), plus previous/next. */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  const start = Math.max(1, Math.min(page - 2, totalPages - 4))
  const end = Math.min(totalPages, start + 4)
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i)

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" className={`${pageButton} border-border`} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <span aria-hidden="true">‹</span>
        <span className="sr-only">Previous page</span>
      </button>
      {start > 1 && (
        <>
          <button type="button" className={`${pageButton} border-border hover:border-muted`} onClick={() => onChange(1)}>
            1
          </button>
          {start > 2 && <span className="px-1 text-muted">…</span>}
        </>
      )}
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          aria-current={p === page ? 'page' : undefined}
          onClick={() => onChange(p)}
          className={`${pageButton} ${p === page ? 'border-accent bg-accent text-accent-on' : 'border-border hover:border-muted'}`}
        >
          {p}
        </button>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-muted">…</span>}
          <button type="button" className={`${pageButton} border-border hover:border-muted`} onClick={() => onChange(totalPages)}>
            {totalPages}
          </button>
        </>
      )}
      <button
        type="button"
        className={`${pageButton} border-border`}
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <span aria-hidden="true">›</span>
        <span className="sr-only">Next page</span>
      </button>
    </nav>
  )
}
