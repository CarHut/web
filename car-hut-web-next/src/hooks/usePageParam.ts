import { useSearchParams } from 'react-router-dom'

/**
 * The current page of a paged list, kept in the URL as `?page=` (so reload, back and shared links keep it).
 * Changing it scrolls to the top, where the list starts.
 */
export function usePageParam(): [number, (page: number, replace?: boolean) => void] {
  const [params, setParams] = useSearchParams()
  const parsed = Number.parseInt(params.get('page') ?? '', 10)
  const page = Number.isFinite(parsed) && parsed > 1 ? parsed : 1

  /** `replace` swaps the history entry (used when correcting an out-of-range page). */
  const setPage = (next: number, replace = false) => {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current)
        if (next > 1) {
          updated.set('page', String(next))
        } else {
          updated.delete('page')
        }
        return updated
      },
      { preventScrollReset: true, replace },
    )
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return [page, setPage]
}
