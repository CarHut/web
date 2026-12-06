import { digitsOnly, formatNumber, needsDisplacement } from '../../addcar/draft'
import { useStep } from '../../addcar/useStep'
import { useCatalog } from '../../hooks/useCatalog'
import { SelectField } from '../ui/SelectField'
import { TextField } from '../ui/TextField'
import type { Option } from '../../search/options'
import { StepFrame } from './StepFrame'

/** The catalog lists include "Not stated" for scraped offers; a seller has to choose. */
const stated = (options: Option[]) => options.filter((o) => !/^not ?stated$/i.test(o.value))

/** Step 2: fuel, gearbox, drivetrain, power and displacement. */
export function EngineStep() {
  const { draft, errors, next, back, setField } = useStep('engineInfo')
  const { fuelOptions, gearboxOptions, powertrainOptions } = useCatalog('')
  const hp = draft.power ? Math.round(Number(draft.power) * 1.35962) : null
  const withDisplacement = needsDisplacement(draft.fuel)

  return (
    <StepFrame title="Engine" description="Fuel, gearbox and performance." onNext={next} onBack={back}>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Fuel" value={draft.fuel} onChange={setField('fuel')} options={stated(fuelOptions)} placeholder="Choose the fuel" error={errors.fuel} />
        <SelectField
          label="Gearbox"
          value={draft.gearbox}
          onChange={setField('gearbox')}
          options={stated(gearboxOptions)}
          placeholder="Choose the gearbox"
          error={errors.gearbox}
        />
        <SelectField
          label="Drivetrain"
          value={draft.powertrain}
          onChange={setField('powertrain')}
          options={stated(powertrainOptions)}
          placeholder="Choose the drivetrain"
          error={errors.powertrain}
        />
        <TextField
          label="Power (kW)"
          inputMode="numeric"
          autoComplete="off"
          value={draft.power}
          onChange={(e) => setField('power')(digitsOnly(e.target.value).slice(0, 4))}
          placeholder="e.g. 110"
          error={errors.power}
          hint={hp !== null && hp > 0 ? `≈ ${hp} hp` : 'Find it in the registration certificate (field P.2).'}
        />
        {withDisplacement ? (
          <TextField
            label="Engine displacement (cm³)"
            inputMode="numeric"
            autoComplete="off"
            value={formatNumber(draft.displacement)}
            onChange={(e) => setField('displacement')(digitsOnly(e.target.value).slice(0, 5))}
            placeholder="e.g. 1 995"
            error={errors.displacement}
          />
        ) : (
          <p className="self-end rounded-lg border border-border bg-bg/60 px-3 py-3 text-sm text-muted">
            Electric cars have no engine displacement.
          </p>
        )}
      </div>
    </StepFrame>
  )
}
