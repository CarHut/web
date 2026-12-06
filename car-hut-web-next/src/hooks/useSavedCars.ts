import { useCallback, useState } from 'react'
import { savedCarsApi } from '../api/endpoints'
import { useAuth } from '../auth/useAuth'
import { useAsync } from './useAsync'

/** Ids of the logged-in user's saved cars, with a toggle that updates the server. */
export function useSavedCars() {
  const { user } = useAuth()
  const saved = useAsync(async () => new Set((await savedCarsApi.list()).map((o) => o.id)), user ? `saved:${user.id}` : null)
  // Local changes on top of what the server returned.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})
  const [pending, setPending] = useState<Set<string>>(new Set())

  const isSaved = useCallback(
    (id: string) => overrides[id] ?? (saved.status === 'success' ? saved.data.has(id) : false),
    [overrides, saved.status, saved.data],
  )

  const toggle = useCallback(
    async (id: string) => {
      const next = !isSaved(id)
      setOverrides((o) => ({ ...o, [id]: next }))
      setPending((p) => new Set(p).add(id))
      try {
        if (next) {
          await savedCarsApi.add(id)
        } else {
          await savedCarsApi.remove(id)
        }
      } catch {
        setOverrides((o) => ({ ...o, [id]: !next }))
      } finally {
        setPending((p) => {
          const copy = new Set(p)
          copy.delete(id)
          return copy
        })
      }
    },
    [isSaved],
  )

  return { enabled: user !== null, isSaved, isPending: (id: string) => pending.has(id), toggle }
}
