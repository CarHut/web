import { BODY_TYPE_CHIPS, type BodyTypeChip } from '../../search/options'

interface BodyTypeChipsProps {
  /** Selected backend body type values. */
  selected: string[]
  onChange: (selected: string[]) => void
}

const isSelected = (chip: BodyTypeChip, selected: string[]) => chip.values.every((v) => selected.includes(v))

/** Toggleable pill chips for body types. */
export function BodyTypeChips({ selected, onChange }: BodyTypeChipsProps) {
  const toggle = (chip: BodyTypeChip) => {
    if (isSelected(chip, selected)) {
      onChange(selected.filter((v) => !chip.values.includes(v)))
    } else {
      onChange([...selected, ...chip.values.filter((v) => !selected.includes(v))])
    }
  }

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-muted">Body type</legend>
      <div className="flex flex-wrap gap-2">
        {BODY_TYPE_CHIPS.map((chip) => {
          const active = isSelected(chip, selected)
          return (
            <button
              key={chip.label}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(chip)}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium transition ${
                active
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border text-muted hover:border-muted hover:text-text'
              }`}
            >
              {chip.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
