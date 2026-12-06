import { useId, useState, type DragEvent } from 'react'
import { PHOTO_LIMITS } from '../../addcar/draft'
import { photoStore } from '../../addcar/photoStore'
import { useStep } from '../../addcar/useStep'
import { Notice } from '../ui/Notice'
import { StepFrame } from './StepFrame'

const PHOTO_DRAG_TYPE = 'application/x-carhut-photo'

const iconButton =
  'flex h-10 w-10 items-center justify-center rounded-lg bg-black/70 text-white transition hover:bg-black/90 disabled:opacity-30 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

/** Step 5: photos with previews, drag and drop (files and order), move / remove, main-photo marker. */
export function PhotosStep() {
  const { photos, errors, next, back } = useStep('addPhotos')
  const inputId = useId()
  const [problems, setProblems] = useState<string[]>([])
  const [dropActive, setDropActive] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const addFiles = (files: FileList | null) => {
    if (files && files.length > 0) {
      setProblems(photoStore.add(Array.from(files)))
    }
  }

  const onZoneDrop = (event: DragEvent) => {
    event.preventDefault()
    setDropActive(false)
    if (!event.dataTransfer.types.includes(PHOTO_DRAG_TYPE)) {
      addFiles(event.dataTransfer.files)
    }
  }

  const move = (id: string, to: number, label: string) => {
    photoStore.move(id, to)
    setAnnouncement(`${label} moved to position ${to + 1}${to === 0 ? ', now the main photo' : ''}.`)
  }

  const isFull = photos.length >= PHOTO_LIMITS.maxCount

  return (
    <StepFrame
      title="Photos"
      description={`Add up to ${PHOTO_LIMITS.maxCount} photos (JPEG or PNG, max ${PHOTO_LIMITS.maxBytes / 1024 / 1024} MB each). The first photo is the main photo.`}
      onNext={next}
      onBack={back}
    >
      <div
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes(PHOTO_DRAG_TYPE)) {
            e.preventDefault()
            setDropActive(true)
          }
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={onZoneDrop}
        aria-invalid={errors.photos ? true : undefined}
        tabIndex={errors.photos ? -1 : undefined}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition focus:outline-none ${
          dropActive ? 'border-accent bg-accent/10' : errors.photos ? 'border-red-400/70' : 'border-border'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-10 w-10 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h3l2-2h6l2 2h3v12H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        <p className="mt-3 text-sm">
          <span className="hidden sm:inline">Drag photos here or </span>
          <label htmlFor={inputId} className={`font-semibold text-accent ${isFull ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:underline'}`}>
            <span className="sm:hidden">Choose photos</span>
            <span className="hidden sm:inline">choose files</span>
          </label>
        </p>
        <input
          id={inputId}
          type="file"
          multiple
          accept={PHOTO_LIMITS.accept}
          disabled={isFull}
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
          className="sr-only"
        />
        <p className="mt-1 text-xs text-muted">
          {photos.length}/{PHOTO_LIMITS.maxCount} photos
        </p>
      </div>

      {errors.photos && <p className="mt-2 text-sm text-red-400">{errors.photos}</p>}
      {problems.length > 0 && (
        <Notice tone="error" className="mt-3">
          <p className="font-semibold">Some files were not added:</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Notice>
      )}

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {photos.length > 0 && (
        <>
          <p className="mt-5 text-xs text-muted">
            <span className="hidden sm:inline">Drag photos to change the order, or use the arrows.</span>
            <span className="sm:hidden">Use the arrows to change the order.</span>
          </p>
          <ol className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo, i) => {
              const label = `Photo ${i + 1}`
              return (
                <li
                  key={photo.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(PHOTO_DRAG_TYPE, photo.id)
                    e.dataTransfer.effectAllowed = 'move'
                    setDragId(photo.id)
                  }}
                  onDragEnd={() => setDragId(null)}
                  onDragOver={(e) => {
                    if (e.dataTransfer.types.includes(PHOTO_DRAG_TYPE)) {
                      e.preventDefault()
                    }
                  }}
                  onDrop={(e) => {
                    const id = e.dataTransfer.getData(PHOTO_DRAG_TYPE)
                    if (id) {
                      e.preventDefault()
                      e.stopPropagation()
                      move(id, i, 'Photo')
                    }
                  }}
                  className={`group relative overflow-hidden rounded-xl border bg-bg ${i === 0 ? 'border-accent' : 'border-border'} ${
                    dragId === photo.id ? 'opacity-40' : ''
                  } sm:cursor-grab`}
                >
                  <img src={photo.url} alt={`${label}: ${photo.file.name}`} className="aspect-[4/3] w-full object-cover" draggable={false} />
                  {i === 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-on">Main photo</span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6">
                    <div className="flex gap-1">
                      <button type="button" className={iconButton} disabled={i === 0} onClick={() => move(photo.id, i - 1, label)} aria-label={`Move ${label.toLowerCase()} earlier`}>
                        ←
                      </button>
                      <button
                        type="button"
                        className={iconButton}
                        disabled={i === photos.length - 1}
                        onClick={() => move(photo.id, i + 1, label)}
                        aria-label={`Move ${label.toLowerCase()} later`}
                      >
                        →
                      </button>
                    </div>
                    {i !== 0 && (
                      <button type="button" className={iconButton} onClick={() => move(photo.id, 0, label)} aria-label={`Make ${label.toLowerCase()} the main photo`} title="Make main photo">
                        ★
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`${iconButton} absolute right-2 top-2`}
                    onClick={() => {
                      photoStore.remove(photo.id)
                      setAnnouncement(`${label} removed.`)
                    }}
                    aria-label={`Remove ${label.toLowerCase()}`}
                    title="Remove"
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ol>
        </>
      )}
      <p className="mt-4 text-xs text-muted">Photos stay while you move between steps but are not kept if you reload the page.</p>
    </StepFrame>
  )
}
