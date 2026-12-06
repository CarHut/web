/**
 * Photos of the add-car draft. File objects can't be put in sessionStorage, so they are kept in memory
 * for the life of the tab: they survive moving between steps and pages, but not a reload.
 * The first photo is the main photo (sent first, shown on the listing card).
 */
import { useSyncExternalStore } from 'react'
import { PHOTO_LIMITS } from './draft'

export interface DraftPhoto {
  id: string
  file: File
  url: string
}

let photos: DraftPhoto[] = []
const listeners = new Set<() => void>()
let nextId = 1

const set = (next: DraftPhoto[]) => {
  photos = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const MB = 1024 * 1024

export const photoStore = {
  get: () => photos,

  /** Adds the valid files; returns one message per rejected file. */
  add(files: Iterable<File>): string[] {
    const problems: string[] = []
    const added: DraftPhoto[] = []
    for (const file of files) {
      if (!PHOTO_LIMITS.types.includes(file.type)) {
        problems.push(`${file.name}: only JPEG and PNG photos are accepted.`)
      } else if (file.size > PHOTO_LIMITS.maxBytes) {
        problems.push(`${file.name}: larger than ${PHOTO_LIMITS.maxBytes / MB} MB.`)
      } else if (photos.length + added.length >= PHOTO_LIMITS.maxCount) {
        problems.push(`${file.name}: you can add at most ${PHOTO_LIMITS.maxCount} photos.`)
      } else {
        added.push({ id: `photo-${nextId++}`, file, url: URL.createObjectURL(file) })
      }
    }
    if (added.length > 0) {
      set([...photos, ...added])
    }
    return problems
  },

  remove(id: string) {
    const photo = photos.find((p) => p.id === id)
    if (photo) {
      URL.revokeObjectURL(photo.url)
      set(photos.filter((p) => p.id !== id))
    }
  },

  /** Moves the photo to position `to` (0 = main photo). */
  move(id: string, to: number) {
    const from = photos.findIndex((p) => p.id === id)
    if (from === -1 || to < 0 || to >= photos.length || from === to) {
      return
    }
    const next = [...photos]
    const [photo] = next.splice(from, 1)
    next.splice(to, 0, photo)
    set(next)
  },

  clear() {
    photos.forEach((p) => URL.revokeObjectURL(p.url))
    set([])
  },
}

export const usePhotos = () => useSyncExternalStore(subscribe, photoStore.get)
