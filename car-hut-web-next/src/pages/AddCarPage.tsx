import { useEffect, useMemo, useReducer } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AddCarContext } from '../addcar/context'
import { draftReducer, firstInvalidBefore, isStepValid, loadDraft, saveDraft, STEPS, stepIndexOf } from '../addcar/draft'
import { usePhotos } from '../addcar/photoStore'
import { Stepper } from '../components/addcar/Stepper'
import { paths } from '../routes/paths'

/**
 * /addCar/*: the add-car wizard. One draft for all steps (persisted to sessionStorage);
 * a step can only be opened when every earlier step is valid.
 */
export default function AddCarPage() {
  const [draft, dispatch] = useReducer(draftReducer, undefined, loadDraft)
  const photos = usePhotos()
  const { pathname } = useLocation()

  useEffect(() => {
    saveDraft(draft)
  }, [draft])

  const context = useMemo(() => ({ draft, dispatch }), [draft])
  const current = stepIndexOf(pathname)
  const isSuccess = pathname === paths.addCar.success

  const valid = STEPS.map((step) => isStepValid(step.key, draft, photos.length))
  const reachable = STEPS.map((_, i) => valid.slice(0, i).every(Boolean))
  // A check only for steps the user can have gone through (the summary is never "done").
  const done = STEPS.map((step, i) => step.key !== 'summary' && valid[i] && reachable[i])

  if (!isSuccess && current !== -1) {
    const invalid = firstInvalidBefore(current, draft, photos.length)
    if (invalid !== -1) {
      return <Navigate to={STEPS[invalid].path} replace />
    }
  }

  return (
    <AddCarContext.Provider value={context}>
      <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
        {!isSuccess && (
          <>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Sell your car</h1>
            <p className="mt-1 text-sm text-muted">Your draft is kept while you move between steps.</p>
            {current !== -1 && (
              <div className="mt-6">
                <Stepper current={current} done={done} reachable={reachable} />
              </div>
            )}
          </>
        )}
        <div className={isSuccess ? '' : 'mt-6'}>
          <Outlet />
        </div>
      </div>
    </AddCarContext.Provider>
  )
}
