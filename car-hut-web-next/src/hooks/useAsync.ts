import { useEffect, useState } from 'react'

export type AsyncState<T> =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'success'; data: T; error?: undefined }
  | { status: 'error'; data?: undefined; error: unknown }

type Settled<T> = { key: string } & ({ status: 'success'; data: T } | { status: 'error'; error: unknown })

/**
 * Runs an async loader whenever `key` changes and tracks loading / success / error.
 * `key` identifies the inputs (for example a brand name); results of outdated runs are ignored.
 * Pass `null` as key to skip loading.
 */
export function useAsync<T>(loader: () => Promise<T>, key: string | null): AsyncState<T> & { reload: () => void } {
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const [attempt, setAttempt] = useState(0)
  const runKey = key === null ? null : `${key}#${attempt}`

  useEffect(() => {
    if (runKey === null) {
      return
    }
    let cancelled = false
    loader().then(
      (data) => {
        if (!cancelled) {
          setSettled({ key: runKey, status: 'success', data })
        }
      },
      (error: unknown) => {
        if (!cancelled) {
          setSettled({ key: runKey, status: 'error', error })
        }
      },
    )
    return () => {
      cancelled = true
    }
    // The loader is expected to depend only on what `key` describes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey])

  const reload = () => setAttempt((a) => a + 1)

  if (!settled || settled.key !== runKey) {
    return { status: 'loading', reload }
  }
  return settled.status === 'success'
    ? { status: 'success', data: settled.data, reload }
    : { status: 'error', error: settled.error, reload }
}
