import { useId } from 'react'
import type { Option } from '../../search/options'

interface RangeSelectProps {
  label: string
  from: string
  to: string
  onChange: (from: string, to: string) => void
  options: Option[]
  fromPlaceholder?: string
  toPlaceholder?: string
}

const selectClass =
  'h-12 w-full appearance-none rounded-xl border border-border bg-bg px-3 text-text transition focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent'

/** "From – to" pair of selects under one group label. */
export function RangeSelect({ label, from, to, onChange, options, fromPlaceholder = 'From', toPlaceholder = 'To' }: RangeSelectProps) {
  const id = useId()
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-muted">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <label htmlFor={`${id}-from`} className="sr-only">
          {label} from
        </label>
        <select id={`${id}-from`} value={from} onChange={(e) => onChange(e.target.value, to)} className={selectClass}>
          <option value="">{fromPlaceholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <label htmlFor={`${id}-to`} className="sr-only">
          {label} to
        </label>
        <select id={`${id}-to`} value={to} onChange={(e) => onChange(from, e.target.value)} className={selectClass}>
          <option value="">{toPlaceholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  )
}
