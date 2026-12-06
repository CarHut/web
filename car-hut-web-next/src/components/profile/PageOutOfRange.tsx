import { useEffect } from 'react'

/**
 * When the page in the URL is past the last page (the last item of the last page was removed, or an old link),
 * moves to the last page. Renders nothing.
 */
export function PageOutOfRange({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number, replace?: boolean) => void }) {
  const target = totalPages > 0 && page > totalPages ? totalPages : null
  useEffect(() => {
    if (target !== null) {
      onChange(target, true)
    }
    // onChange changes identity on every render; the target alone decides
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])
  return null
}
