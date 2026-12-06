import { useId } from 'react'
import type { Option } from '../../search/options'

interface SelectFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  options: Option[]
  /** Text of the empty choice ("Any"). */
  placeholder?: string
  disabled?: boolean
  hint?: string
  /** Shown under the field in red; also marks the field invalid. */
  error?: string | null
}

/** Labelled native <select>, styled for the dark theme (44px+ touch target). */
export function SelectField({ label, value, onChange, options, placeholder = 'Any', disabled, hint, error }: SelectFieldProps) {
  const id = useId()
  // Keep a value from the URL visible even before (or without) the option list loading.
  const shown = value && !options.some((o) => o.value === value) ? [{ value, label: value }, ...options] : options
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`h-12 w-full appearance-none rounded-xl border bg-bg pl-3 pr-10 text-text transition focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50 ${error ? 'border-red-400/80 focus:border-red-400 focus:ring-red-400' : 'border-border focus:border-accent focus:ring-accent'}`}
        >
          <option value="">{placeholder}</option>
          {shown.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
        >
          <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
