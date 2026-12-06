import { activeFilters } from '../../search/activeFilters'
import { emptySearchQuery, type SearchQuery } from '../../search/searchQuery'

interface ActiveFilterChipsProps {
  query: SearchQuery
  onChange: (update: (prev: SearchQuery) => SearchQuery) => void
}

export function ActiveFilterChips({ query, onChange }: ActiveFilterChipsProps) {
  const chips = activeFilters(query)
  if (chips.length === 0) {
    return null
  }
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onChange(chip.remove)}
          className="group flex min-h-11 items-center gap-1.5 rounded-full border border-accent/60 bg-accent/10 py-1 pl-3 pr-2 text-sm text-text transition hover:border-accent"
        >
          {chip.label}
          <span aria-hidden="true" className="text-muted group-hover:text-accent">
            ✕
          </span>
          <span className="sr-only">Remove filter</span>
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange((prev) => ({ ...emptySearchQuery, sortBy: prev.sortBy, offersPerPage: prev.offersPerPage }))}
        className="min-h-11 px-2 text-sm font-medium text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        Clear all
      </button>
    </div>
  )
}
