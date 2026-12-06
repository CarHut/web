import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAddCar } from './context'
import { STEPS, validateStep, type Draft, type Errors, type StepKey } from './draft'
import { usePhotos } from './photoStore'

const focusFirstInvalid = () => {
  window.setTimeout(() => {
    const field = document.querySelector<HTMLElement>('main [aria-invalid="true"]')
    field?.focus()
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, 0)
}

/**
 * State and navigation of one wizard step. Errors are shown once the user has tried to go on,
 * and then update as they type.
 */
export function useStep(key: StepKey) {
  const { draft, dispatch } = useAddCar()
  const photos = usePhotos()
  const navigate = useNavigate()
  const [attempted, setAttempted] = useState(false)

  const index = STEPS.findIndex((step) => step.key === key)
  const errors = validateStep(key, draft, photos.length)
  const shownErrors: Errors = attempted ? errors : {}

  const next = () => {
    if (Object.keys(errors).length > 0) {
      setAttempted(true)
      focusFirstInvalid()
      return
    }
    const following = STEPS[index + 1]
    if (following) {
      navigate(following.path)
    }
  }

  const back = index > 0 ? () => navigate(STEPS[index - 1].path) : null

  const setField = (field: Exclude<keyof Draft, 'features'>) => (value: string) =>
    dispatch({ type: 'set', field, value })

  return { draft, dispatch, photos, errors: shownErrors, next, back, setField, index }
}
