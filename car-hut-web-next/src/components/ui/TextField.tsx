import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  /** Shown under the field in red; also marks the field invalid. */
  error?: string | null
  hint?: ReactNode
}

const inputClass =
  'w-full rounded-lg border bg-bg px-3 py-2.5 text-text placeholder:text-muted/70 transition focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-60'

/** Labelled input with an error message and, for passwords, a show / hide toggle. */
export function TextField({ label, error, hint, type = 'text', className = '', ...props }: TextFieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative mt-1">
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${inputClass} ${isPassword ? 'pr-16' : ''} ${error ? 'border-red-400/80 focus:border-red-400' : 'border-border focus:border-accent'}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex min-w-14 items-center justify-center rounded-r-lg px-3 text-xs font-semibold text-muted hover:text-text"
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {hint && (
        <div id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
