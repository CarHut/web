import { digitsOnly, formatNumber, MAX_YEAR, MIN_YEAR } from '../../addcar/draft'
import { useStep } from '../../addcar/useStep'
import { useCatalog } from '../../hooks/useCatalog'
import { SelectField } from '../ui/SelectField'
import { TextField } from '../ui/TextField'
import { StepFrame } from './StepFrame'

const YEAR_OPTIONS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => {
  const year = String(MAX_YEAR - i)
  return { value: year, label: year }
})

/** Step 1: brand, model, title, price, mileage, first registration, location. */
export function MainInfoStep() {
  const { draft, errors, next, back, setField } = useStep('mainInfo')
  const { brandOptions, brandsStatus, modelOptions, modelsStatus } = useCatalog(draft.brand)

  const suggestedHeader = [draft.brand, draft.model].filter(Boolean).join(' ')

  return (
    <StepFrame title="Main info" description="The basics buyers look at first." onNext={next} onBack={back}>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Brand"
          value={draft.brand}
          onChange={setField('brand')}
          options={brandOptions}
          placeholder={brandsStatus === 'loading' ? 'Loading brands…' : 'Choose a brand'}
          error={errors.brand}
          hint={brandsStatus === 'error' ? 'Brands could not be loaded. Reload the page to try again.' : undefined}
        />
        <SelectField
          label="Model"
          value={draft.model}
          onChange={setField('model')}
          options={modelOptions}
          disabled={!draft.brand}
          placeholder={!draft.brand ? 'Choose a brand first' : modelsStatus === 'loading' ? 'Loading models…' : 'Choose a model'}
          error={errors.model}
        />
        <TextField
          className="sm:col-span-2"
          label="Title of the offer"
          value={draft.header}
          onChange={(e) => setField('header')(e.target.value)}
          placeholder={suggestedHeader ? `e.g. ${suggestedHeader}, full service history` : 'e.g. BMW 320d Touring, full service history'}
          maxLength={80}
          error={errors.header}
          hint={`${draft.header.trim().length}/80 · shown as the headline of your offer`}
        />
        <TextField
          label="Price (€)"
          inputMode="numeric"
          autoComplete="off"
          value={formatNumber(draft.price)}
          onChange={(e) => setField('price')(digitsOnly(e.target.value).slice(0, 9))}
          placeholder="e.g. 18 900"
          error={errors.price}
        />
        <TextField
          label="Mileage (km)"
          inputMode="numeric"
          autoComplete="off"
          value={formatNumber(draft.mileage)}
          onChange={(e) => setField('mileage')(digitsOnly(e.target.value).slice(0, 8))}
          placeholder="e.g. 85 000"
          error={errors.mileage}
        />
        <SelectField
          label="First registration (year)"
          value={draft.year}
          onChange={setField('year')}
          options={YEAR_OPTIONS}
          placeholder="Choose the year"
          error={errors.year}
        />
        <TextField
          label="Location"
          value={draft.location}
          onChange={(e) => setField('location')(e.target.value)}
          placeholder="e.g. Bratislava"
          autoComplete="address-level2"
          maxLength={100}
          error={errors.location}
          hint="City or region where buyers can see the car."
        />
      </div>
    </StepFrame>
  )
}

