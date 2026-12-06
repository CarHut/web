import { useState } from 'react'
import { useStep } from '../../addcar/useStep'
import { catalogApi } from '../../api/endpoints'
import { useAsync } from '../../hooks/useAsync'
import { Notice, Spinner } from '../ui/Notice'
import { StepFrame } from './StepFrame'

/** Step 4: equipment, picked as chips (optional). */
export function FeaturesStep() {
  const { draft, dispatch, next, back } = useStep('features')
  const features = useAsync(() => catalogApi.getFeatures(), 'features')
  const [query, setQuery] = useState('')

  const all = features.status === 'success' ? [...features.data].sort((a, b) => a.feature.localeCompare(b.feature)) : []
  const q = query.trim().toLowerCase()
  const shown = q ? all.filter((f) => f.feature.toLowerCase().includes(q)) : all
  const count = draft.features.length

  return (
    <StepFrame
      title="Features"
      description="Pick the equipment your car has. This step is optional."
      onNext={next}
      onBack={back}
      nextLabel={count === 0 ? 'Skip' : 'Next'}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search features</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
              }
            }}
            placeholder="Search features, e.g. camera"
            className="h-11 w-full rounded-lg border border-border bg-bg px-3 text-text placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </label>
        <p className="flex items-center gap-3 text-sm text-muted" aria-live="polite">
          {count} selected
          {count > 0 && (
            <button type="button" onClick={() => dispatch({ type: 'clearFeatures' })} className="min-h-11 font-semibold text-accent hover:underline">
              Clear
            </button>
          )}
        </p>
      </div>

      <div className="mt-4">
        {features.status === 'loading' && <Spinner label="Loading features" />}
        {features.status === 'error' && (
          <Notice tone="error">
            Features could not be loaded.{' '}
            <button type="button" onClick={features.reload} className="font-semibold underline">
              Try again
            </button>{' '}
            or skip this step.
          </Notice>
        )}
        {features.status === 'success' && shown.length === 0 && <p className="text-sm text-muted">No feature matches “{query}”.</p>}
        <ul className="flex max-h-[28rem] flex-wrap gap-2 overflow-y-auto pr-1">
          {shown.map((f) => {
            const selected = draft.features.includes(f.feature)
            return (
              <li key={f.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => dispatch({ type: 'toggleFeature', feature: f.feature })}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                    selected ? 'border-accent bg-accent/15 font-semibold text-text' : 'border-border text-muted hover:border-muted hover:text-text'
                  }`}
                >
                  {selected && <span aria-hidden="true">✓</span>}
                  {f.feature}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </StepFrame>
  )
}
