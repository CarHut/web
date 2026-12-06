import { useState, type ReactNode } from 'react'
import type { Offer } from '../../api/types'
import { formatMileage } from '../../utils/format'
import {
  clean,
  formatDate,
  formatDisplacement,
  formatDrivetrain,
  formatPower,
  safeExternalUrl,
} from '../../utils/offerDetails'

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

// ---------------------------------------------------------------- important data

const ICONS: Record<string, ReactNode> = {
  year: <path d="M5 6h14v13H5zM5 10h14M9 4v4M15 4v4" />,
  mileage: <path d="M4 16a8 8 0 1 1 16 0M12 16l4-5M4 16h2M18 16h2" />,
  power: <path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z" />,
  fuel: <path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M4 20h11M5 10h9M14 8l3 2v7a1.5 1.5 0 0 0 3 0V9l-3-3" />,
  gearbox: <path d="M6 5v14M12 5v14M18 5v7H6M6 5h0M12 5h0M18 5h0" />,
  drivetrain: <path d="M7 4v6M17 4v6M7 14v6M17 14v6M7 7h10M7 17h10M12 7v10" />,
}

/** Big tiles with the facts buyers look at first (port of ImportantData). */
export function ImportantData({ offer }: { offer: Offer }) {
  const tiles = [
    { key: 'year', label: 'First registration', value: clean(offer.year) },
    { key: 'mileage', label: 'Mileage', value: formatMileage(offer.mileage) },
    { key: 'power', label: 'Power', value: formatPower(offer.power) },
    { key: 'fuel', label: 'Fuel', value: clean(offer.fuel) },
    { key: 'gearbox', label: 'Gearbox', value: clean(offer.gearbox) },
    { key: 'drivetrain', label: 'Drivetrain', value: formatDrivetrain(offer.drivetrain) },
  ]
  return (
    <Section id="important-data" title="Important data">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.key} className="flex items-start gap-2.5 rounded-lg bg-bg/60 p-3">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-accent sm:h-6 sm:w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[tile.key]}
            </svg>
            <div className="min-w-0">
              <dt className="text-xs text-muted">{tile.label}</dt>
              <dd className="break-words text-sm font-semibold leading-snug sm:text-base">
                {tile.value ?? '—'}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </Section>
  )
}

// ---------------------------------------------------------------- technical data

interface Row {
  label: string
  value: ReactNode | null
}

function DefinitionGroup({ title, rows }: { title: string; rows: Row[] }) {
  const shown = rows.filter((row) => row.value !== null && row.value !== '')
  if (shown.length === 0) {
    return null
  }
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <dl className="mt-2 divide-y divide-border">
        {shown.map((row) => (
          <div key={row.label} className="flex justify-between gap-4 py-2 text-sm">
            <dt className="text-muted">{row.label}</dt>
            <dd className="min-w-0 break-words text-right font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Grouped specifications (port of TechnicalData; fields the backend does not have are left out). */
export function TechnicalData({ offer }: { offer: Offer }) {
  const source = safeExternalUrl(offer.link)
  let sourceHost: string | null = null
  if (source) {
    sourceHost = new URL(source).hostname.replace(/^www\./, '')
  }
  return (
    <Section id="technical-data" title="Technical data">
      <div className="grid gap-6 md:grid-cols-2">
        <DefinitionGroup
          title="Engine & drivetrain"
          rows={[
            { label: 'Fuel', value: clean(offer.fuel) },
            { label: 'Power', value: formatPower(offer.power) },
            { label: 'Displacement', value: formatDisplacement(offer.displacement) },
            { label: 'Gearbox', value: clean(offer.gearbox) },
            { label: 'Drivetrain', value: formatDrivetrain(offer.drivetrain) },
          ]}
        />
        <DefinitionGroup
          title="Vehicle"
          rows={[
            { label: 'Body type', value: clean(offer.bodyType) },
            { label: 'Colour', value: clean(offer.color) },
            { label: 'First registration', value: clean(offer.year) },
            { label: 'Mileage', value: formatMileage(offer.mileage) },
            { label: 'VIN', value: clean(offer.vin) && <span className="font-mono text-xs">{offer.vin}</span> },
          ]}
        />
        <DefinitionGroup
          title="Listing"
          rows={[
            { label: 'Offer ID', value: offer.id },
            { label: 'Added', value: formatDate(offer.date ?? offer.dateAdded) },
            {
              label: 'Source',
              value: source && (
                <a href={source} target="_blank" rel="noopener noreferrer nofollow" className="text-accent hover:underline">
                  {sourceHost}
                </a>
              ),
            },
          ]}
        />
      </div>
    </Section>
  )
}

// ---------------------------------------------------------------- features

const COLLAPSED_FEATURES = 18

/** Equipment chips (port of Features). */
export function Features({ features }: { features: string[] }) {
  const [expanded, setExpanded] = useState(false)
  if (features.length === 0) {
    return null
  }
  const shown = expanded ? features : features.slice(0, COLLAPSED_FEATURES)
  return (
    <Section id="features" title={`Features (${features.length})`}>
      <ul className="flex flex-wrap gap-2">
        {shown.map((feature) => (
          <li key={feature} className="rounded-full border border-border bg-bg/60 px-3 py-1 text-sm">
            {feature}
          </li>
        ))}
      </ul>
      {features.length > COLLAPSED_FEATURES && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="mt-4 min-h-11 text-sm font-semibold text-accent hover:underline"
        >
          {expanded ? 'Show fewer' : `Show all ${features.length} features`}
        </button>
      )}
    </Section>
  )
}

// ---------------------------------------------------------------- description

const COLLAPSED_DESCRIPTION = 600

/** Seller's free text (port of MoreInfo), shown as plain text. */
export function Description({ text }: { text: string | null }) {
  const [expanded, setExpanded] = useState(false)
  if (!text) {
    return null
  }
  const long = text.length > COLLAPSED_DESCRIPTION
  return (
    <Section id="description" title="Description">
      <p className="whitespace-pre-line break-words text-sm leading-relaxed text-text/90">
        {long && !expanded ? `${text.slice(0, COLLAPSED_DESCRIPTION).trimEnd()}…` : text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="mt-3 min-h-11 text-sm font-semibold text-accent hover:underline"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </Section>
  )
}
