/*
 * Offers the user picked to compare (ids, at most MAX_COMPARE), kept in localStorage.
 * The compare page will read this list when it is ported.
 */
import { useSyncExternalStore } from 'react'

export const MAX_COMPARE = 4
const KEY = 'carhut.compare'

const read = (): string[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string').slice(0, MAX_COMPARE) : []
  } catch {
    return []
  }
}

let ids: string[] = read()
const listeners = new Set<() => void>()

const write = (next: string[]) => {
  ids = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}

window.addEventListener('storage', (event) => {
  if (event.key === KEY) {
    ids = read()
    listeners.forEach((l) => l())
  }
})

export const compareList = {
  get: () => ids,
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /** Adds or removes an offer; returns false when the list is full. */
  toggle: (id: string): boolean => {
    if (ids.includes(id)) {
      write(ids.filter((x) => x !== id))
      return true
    }
    if (ids.length >= MAX_COMPARE) {
      return false
    }
    write([...ids, id])
    return true
  },
  clear: () => write([]),
}

export function useCompareList(): string[] {
  return useSyncExternalStore(compareList.subscribe, compareList.get)
}
