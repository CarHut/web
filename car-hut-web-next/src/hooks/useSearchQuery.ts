import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { parseSearchParams, toSearchParams, type SearchQuery } from '../search/searchQuery'

type Update = SearchQuery | ((prev: SearchQuery) => SearchQuery)

/** The search query kept in the URL (old parameter names). */
export function useSearchQuery() {
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parseSearchParams(params), [params])

  // The router's functional update still sees the last rendered URL, so two quick changes
  // would overwrite each other. Keep the not-yet-rendered value here and build on it.
  const pending = useRef<URLSearchParams | null>(null)
  useEffect(() => {
    pending.current = null
  }, [params])

  const setQuery = useCallback(
    (update: Update, options: { replace?: boolean } = {}) => {
      const base = parseSearchParams(pending.current ?? params)
      const next = toSearchParams(typeof update === 'function' ? update(base) : update)
      pending.current = next
      setParams(next, { replace: options.replace ?? true, preventScrollReset: true })
    },
    [params, setParams],
  )

  return [query, setQuery] as const
}
