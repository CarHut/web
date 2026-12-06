import type { ReactNode } from 'react'
import { useCatalog } from '../../hooks/useCatalog'
import {
  DISPLACEMENT_OPTIONS,
  DOOR_OPTIONS,
  MILEAGE_OPTIONS,
  POWER_OPTIONS,
  PRICE_OPTIONS,
  REGISTRATION_YEAR_OPTIONS,
  SEAT_OPTIONS,
} from '../../search/options'
import { withBrandModel, type SearchQuery } from '../../search/searchQuery'
import { BodyTypeChips } from '../mainpage/BodyTypeChips'
import { RangeSelect } from '../ui/RangeSelect'
import { SelectField } from '../ui/SelectField'

interface FilterFormProps {
  value: SearchQuery
  /** Receives an update function, so quick successive changes never overwrite each other. */
  onChange: (update: (prev: SearchQuery) => SearchQuery) => void
  /** "compact": one column (sidebar, drawer). "page": sections laid out in a grid. */
  variant: 'compact' | 'page'
}

function Section({ title, variant, children }: { title: string; variant: FilterFormProps['variant']; children: ReactNode }) {
  if (variant === 'compact') {
    return (
      <section className="space-y-4 border-b border-border pb-6 last:border-b-0">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-text">{title}</h3>
        {children}
      </section>
    )
  }
  return (
    <section className="rounded-[20px] border border-border bg-surface p-4 sm:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  )
}

/** All search filters (old BasicData + EngineAndPowertrain + ExtendedFilters), bound to a SearchQuery. */
export function FilterForm({ value, onChange, variant }: FilterFormProps) {
  const catalog = useCatalog(value.brand)
  const set = (patch: Partial<SearchQuery>) => onChange((prev) => ({ ...prev, ...patch, page: '' }))
  const extraModels = value.models.length > 1

  return (
    <div className={variant === 'compact' ? 'space-y-6' : 'space-y-6'}>
      <Section title="Basic data" variant={variant}>
        <SelectField
          label="Brand"
          value={value.brand}
          onChange={(brand) => onChange((prev) => withBrandModel(prev, brand, ''))}
          options={catalog.brandOptions}
          placeholder={catalog.brandsStatus === 'loading' ? 'Loading brands…' : 'Any brand'}
          hint={extraModels ? 'Changing the brand replaces the saved list of brands and models.' : undefined}
        />
        <SelectField
          label="Model"
          value={value.model}
          onChange={(model) => onChange((prev) => withBrandModel(prev, prev.brand, model))}
          options={catalog.modelOptions}
          disabled={!value.brand}
          placeholder={!value.brand ? 'Choose a brand first' : catalog.modelsStatus === 'loading' ? 'Loading models…' : 'Any model'}
        />
        <RangeSelect
          label="Price (€)"
          from={value.priceFrom}
          to={value.priceTo}
          onChange={(priceFrom, priceTo) => set({ priceFrom, priceTo })}
          options={PRICE_OPTIONS}
        />
        <RangeSelect
          label="Mileage (km)"
          from={value.mileageFrom}
          to={value.mileageTo}
          onChange={(mileageFrom, mileageTo) => set({ mileageFrom, mileageTo })}
          options={MILEAGE_OPTIONS}
        />
        <RangeSelect
          label="First registration"
          from={value.registrationFrom}
          to={value.registrationTo}
          onChange={(registrationFrom, registrationTo) => set({ registrationFrom, registrationTo })}
          options={REGISTRATION_YEAR_OPTIONS}
        />
        <SelectField
          label="Seats"
          value={value.seatingConfig}
          onChange={(seatingConfig) => set({ seatingConfig })}
          options={SEAT_OPTIONS}
          placeholder="Any"
          hint="Not used by the search yet."
        />
        <SelectField
          label="Doors"
          value={value.doors}
          onChange={(doors) => set({ doors })}
          options={DOOR_OPTIONS}
          placeholder="Any"
          hint="Not used by the search yet."
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-location" className="text-sm font-medium text-muted">
            Location
          </label>
          <input
            id="filter-location"
            disabled
            placeholder="Coming soon"
            className="h-12 w-full rounded-xl border border-border bg-bg px-3 text-text placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        <div className={variant === 'page' ? 'sm:col-span-2 lg:col-span-3' : ''}>
          <BodyTypeChips selected={value.carTypes} onChange={(carTypes) => set({ carTypes })} />
        </div>
      </Section>

      <Section title="Engine and powertrain" variant={variant}>
        <SelectField
          label="Fuel"
          value={value.fuelType}
          onChange={(fuelType) => set({ fuelType })}
          options={catalog.fuelOptions}
          placeholder="Any fuel"
        />
        <SelectField
          label="Gearbox"
          value={value.gearbox}
          onChange={(gearbox) => set({ gearbox })}
          options={catalog.gearboxOptions}
          placeholder="Any gearbox"
        />
        <SelectField
          label="Powertrain"
          value={value.powertrain}
          onChange={(powertrain) => set({ powertrain })}
          options={catalog.powertrainOptions}
          placeholder="Any powertrain"
        />
        <RangeSelect
          label="Power (kW)"
          from={value.powerFrom}
          to={value.powerTo}
          onChange={(powerFrom, powerTo) => set({ powerFrom, powerTo })}
          options={POWER_OPTIONS}
        />
        <RangeSelect
          label="Engine size (cm³)"
          from={value.displacementFrom}
          to={value.displacementTo}
          onChange={(displacementFrom, displacementTo) => set({ displacementFrom, displacementTo })}
          options={DISPLACEMENT_OPTIONS}
        />
      </Section>
    </div>
  )
}
