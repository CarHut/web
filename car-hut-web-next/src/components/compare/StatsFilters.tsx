import { useId } from 'react'
import { DATE_PRESETS, DEFAULT_FILTER, MAX_POINTS, MIN_POINTS, TODAY_ISO, type StatsFilter } from '../../compare/stats'
import { useCatalog } from '../../hooks/useCatalog'
import {
  DISPLACEMENT_OPTIONS,
  MILEAGE_OPTIONS,
  POWER_OPTIONS,
  PRICE_OPTIONS,
  REGISTRATION_YEAR_OPTIONS,
} from '../../search/options'
import { RangeSelect } from '../ui/RangeSelect'
import { SelectField } from '../ui/SelectField'

interface StatsFiltersProps {
  filter: StatsFilter
  onChange: (next: StatsFilter) => void
  problem: string | null
}

const POINT_OPTIONS = Array.from({ length: MAX_POINTS - MIN_POINTS + 1 }, (_, i) => {
  const n = String(MIN_POINTS + i)
  return { value: n, label: n }
})

const dateInput =
  'h-12 w-full rounded-xl border bg-bg px-3 text-text [color-scheme:dark] focus:outline-none focus:ring-1 focus:border-accent focus:ring-accent'

/** Filters of the price statistics: car, ranges and the period. */
export function StatsFilters({ filter, onChange, problem }: StatsFiltersProps) {
  const { brandOptions, modelOptions, modelsStatus, fuelOptions } = useCatalog(filter.brand)
  const id = useId()
  const set = (patch: Partial<StatsFilter>) => onChange({ ...filter, ...patch })
  const activePreset = filter.dateTo === TODAY_ISO ? DATE_PRESETS.find((p) => p.from === filter.dateFrom)?.label : undefined

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-muted">Period</legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Quick periods">
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              aria-pressed={activePreset === preset.label}
              onClick={() => set({ dateFrom: preset.from, dateTo: TODAY_ISO })}
              className={`min-h-10 rounded-full border px-3 text-sm transition ${
                activePreset === preset.label ? 'border-accent bg-accent/15 font-semibold text-text' : 'border-border text-muted hover:border-muted hover:text-text'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-1">
          <div>
            <label htmlFor={`${id}-from`} className="text-xs text-muted">
              From
            </label>
            <input
              id={`${id}-from`}
              type="date"
              value={filter.dateFrom}
              max={filter.dateTo || TODAY_ISO}
              onChange={(e) => set({ dateFrom: e.target.value })}
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? `${id}-problem` : undefined}
              className={`${dateInput} ${problem ? 'border-red-400/80' : 'border-border'}`}
            />
          </div>
          <div>
            <label htmlFor={`${id}-to`} className="text-xs text-muted">
              To
            </label>
            <input
              id={`${id}-to`}
              type="date"
              value={filter.dateTo}
              min={filter.dateFrom}
              max={TODAY_ISO}
              onChange={(e) => set({ dateTo: e.target.value })}
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? `${id}-problem` : undefined}
              className={`${dateInput} ${problem ? 'border-red-400/80' : 'border-border'}`}
            />
          </div>
        </div>
        {problem && (
          <p id={`${id}-problem`} className="mt-1 text-sm text-red-400">
            {problem}
          </p>
        )}
      </fieldset>

      <SelectField
        label="Points on the charts"
        value={filter.points}
        onChange={(points) => set({ points: points || DEFAULT_FILTER.points })}
        options={POINT_OPTIONS}
        placeholder="Choose"
        hint="The period is split into this many parts."
      />

      <SelectField label="Brand" value={filter.brand} onChange={(brand) => set({ brand, model: '' })} options={brandOptions} placeholder="Any brand" />
      <SelectField
        label="Model"
        value={filter.model}
        onChange={(model) => set({ model })}
        options={modelOptions}
        disabled={!filter.brand}
        placeholder={!filter.brand ? 'Choose a brand first' : modelsStatus === 'loading' ? 'Loading models…' : 'Any model'}
      />
      <SelectField
        label="Fuel"
        value={filter.fuel}
        onChange={(fuel) => set({ fuel })}
        options={fuelOptions.filter((o) => o.value !== 'Not stated')}
        placeholder="Any fuel"
      />
      <RangeSelect label="Price" from={filter.priceFrom} to={filter.priceTo} options={PRICE_OPTIONS} onChange={(priceFrom, priceTo) => set({ priceFrom, priceTo })} />
      <RangeSelect
        label="First registration"
        from={filter.yearFrom}
        to={filter.yearTo}
        options={REGISTRATION_YEAR_OPTIONS}
        onChange={(yearFrom, yearTo) => set({ yearFrom, yearTo })}
      />
      <RangeSelect
        label="Mileage"
        from={filter.mileageFrom}
        to={filter.mileageTo}
        options={MILEAGE_OPTIONS}
        onChange={(mileageFrom, mileageTo) => set({ mileageFrom, mileageTo })}
      />
      <RangeSelect label="Power" from={filter.powerFrom} to={filter.powerTo} options={POWER_OPTIONS} onChange={(powerFrom, powerTo) => set({ powerFrom, powerTo })} />
      <RangeSelect
        label="Engine displacement"
        from={filter.displacementFrom}
        to={filter.displacementTo}
        options={DISPLACEMENT_OPTIONS}
        onChange={(displacementFrom, displacementTo) => set({ displacementFrom, displacementTo })}
      />
      <button
        type="button"
        onClick={() => onChange(DEFAULT_FILTER)}
        className="min-h-11 self-start text-sm font-semibold text-accent hover:underline"
      >
        Reset filters
      </button>
    </div>
  )
}
