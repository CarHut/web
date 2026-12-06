import { useId } from 'react'
import { DESCRIPTION_MAX } from '../../addcar/draft'
import { useStep } from '../../addcar/useStep'
import { catalogApi } from '../../api/endpoints'
import { useAsync } from '../../hooks/useAsync'
import { TextField } from '../ui/TextField'
import { StepFrame } from './StepFrame'

const FALLBACK_BODY_TYPES = ['Sedan', 'Hatchback', 'Combi', 'SUV', 'Coupé', 'Cabrio', 'Van', 'Minibus', 'Pickup', 'Other']

const chipClass = (selected: boolean) =>
  `inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
    selected ? 'border-accent bg-accent/15 font-semibold text-text' : 'border-border text-muted hover:border-muted hover:text-text'
  }`

/** Step 3: body type, colour, VIN and description. */
export function DetailsStep() {
  const { draft, errors, next, back, setField } = useStep('additionalInfo')
  const bodyTypes = useAsync(() => catalogApi.getBodyTypes(), 'body-types')
  const colors = useAsync(() => catalogApi.getColors(), 'colors')
  const descriptionId = useId()
  const bodyErrorId = useId()

  const bodyTypeValues = (bodyTypes.status === 'success' ? bodyTypes.data : FALLBACK_BODY_TYPES)
    .filter((t) => t !== 'Not stated')
    .sort((a, b) => (a === 'Other' ? 1 : b === 'Other' ? -1 : a.localeCompare(b)))
  const colorList = colors.status === 'success' ? colors.data : []

  return (
    <StepFrame title="Details" description="Body, colour and a description in your own words." onNext={next} onBack={back}>
      <fieldset>
        <legend className="text-sm font-medium">Body type</legend>
        <div
          role="group"
          aria-invalid={errors.bodyType ? true : undefined}
          aria-describedby={errors.bodyType ? bodyErrorId : undefined}
          tabIndex={errors.bodyType ? -1 : undefined}
          className="mt-2 flex flex-wrap gap-2 rounded-lg focus:outline-none"
        >
          {bodyTypeValues.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={draft.bodyType === type}
              onClick={() => setField('bodyType')(type)}
              className={chipClass(draft.bodyType === type)}
            >
              {type === 'Combi' ? 'Estate (Combi)' : type}
            </button>
          ))}
        </div>
        {errors.bodyType && (
          <p id={bodyErrorId} className="mt-1 text-sm text-red-400">
            {errors.bodyType}
          </p>
        )}
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-sm font-medium">
          Exterior colour <span className="font-normal text-muted">(optional)</span>
        </legend>
        {colors.status === 'loading' && <p className="mt-2 text-sm text-muted">Loading colours…</p>}
        {colors.status === 'error' && <p className="mt-2 text-sm text-muted">Colours could not be loaded; you can skip this.</p>}
        <div role="group" className="mt-2 flex flex-wrap gap-2">
          {colorList.map((c) => {
            const selected = draft.color === c.color
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setField('color')(selected ? '' : c.color)}
                className={chipClass(selected)}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                  style={{ backgroundColor: c.colorHex ?? 'transparent' }}
                  aria-hidden="true"
                />
                <span className="capitalize">{c.color}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <TextField
          label="VIN (optional)"
          value={draft.vin}
          onChange={(e) => setField('vin')(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17))}
          placeholder="17 characters"
          autoComplete="off"
          spellCheck={false}
          error={errors.vin}
          hint="Lets buyers check the car's history."
        />
      </div>

      <div className="mt-6">
        <label htmlFor={descriptionId} className="block text-sm font-medium">
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={descriptionId}
          value={draft.description}
          onChange={(e) => setField('description')(e.target.value)}
          rows={7}
          placeholder="Condition, service history, extras, reason for selling…"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={`${descriptionId}-count${errors.description ? ` ${descriptionId}-error` : ''}`}
          className={`mt-1 w-full rounded-lg border bg-bg px-3 py-2.5 text-text placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40 ${
            errors.description ? 'border-red-400/80' : 'border-border focus:border-accent'
          }`}
        />
        <p id={`${descriptionId}-count`} className={`mt-1 text-right text-xs ${draft.description.length > DESCRIPTION_MAX ? 'text-red-400' : 'text-muted'}`}>
          {draft.description.length}/{DESCRIPTION_MAX}
        </p>
        {errors.description && (
          <p id={`${descriptionId}-error`} className="text-sm text-red-400">
            {errors.description}
          </p>
        )}
      </div>
    </StepFrame>
  )
}
