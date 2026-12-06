/*
 * Helpers that turn the raw offer fields into what the car offer page shows.
 * Most offers are scraped: some values are "null"/"Not stated", the location is a
 * "JSHandle:<maps url>" string and moreInfo is HTML (feature lists followed by free text).
 */

/** The value, or null when it is empty or a placeholder. */
export const clean = (value: string | null | undefined): string | null => {
  if (value === null || value === undefined) {
    return null
  }
  const trimmed = value.trim()
  return trimmed === '' || trimmed === 'null' || trimmed === 'Not stated' || trimmed === 'NotStated' ? null : trimmed
}

const toInt = (value: string | null | undefined): number | null => {
  const v = clean(value)
  if (v === null) {
    return null
  }
  const n = Number(v.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) && n > 0 ? n : null
}

const grouped = (n: number) => new Intl.NumberFormat('en-US').format(n).replace(/,/g, ' ')

/** "140 kW (190 hp)" (metric horsepower, as European listings use). */
export const formatPower = (value: string | null | undefined): string | null => {
  const kw = toInt(value)
  return kw === null ? null : `${grouped(kw)} kW (${grouped(Math.round(kw * 1.35962))} hp)`
}

/** "1 968 cm³". */
export const formatDisplacement = (value: string | null | undefined): string | null => {
  const cc = toInt(value)
  return cc === null ? null : `${grouped(cc)} cm³`
}

/** Local date ("5 Dec 2026"), or null for missing / invalid dates. */
export const formatDate = (value: string | null | undefined): string | null => {
  const v = clean(value)
  if (v === null) {
    return null
  }
  const date = new Date(v)
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const POWERTRAIN_LABELS: Record<string, string> = {
  AllWheel: 'All-wheel drive',
  FrontWheel: 'Front-wheel drive',
  RearWheel: 'Rear-wheel drive',
  '4x4': '4x4 (all-wheel drive)',
}

export const formatDrivetrain = (value: string | null | undefined): string | null => {
  const v = clean(value)
  return v === null ? null : (POWERTRAIN_LABELS[v] ?? v)
}

export interface OfferLocation {
  /** Readable place name, when the offer has one. */
  label: string | null
  /** Google Maps link, when the offer has coordinates or a place name. */
  mapUrl: string | null
}

/** Scraped offers keep the location as "JSHandle:https://maps.google.com/?q=lat,lng". */
export const parseLocation = (value: string | null | undefined): OfferLocation => {
  const v = clean(value)
  if (v === null) {
    return { label: null, mapUrl: null }
  }
  const url = v.startsWith('JSHandle:') ? v.slice('JSHandle:'.length) : v
  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url)
      const allowed = parsed.hostname === 'maps.google.com' || parsed.hostname.endsWith('.google.com')
      return { label: null, mapUrl: allowed ? parsed.toString() : null }
    } catch {
      return { label: null, mapUrl: null }
    }
  }
  return { label: v, mapUrl: `https://maps.google.com/?q=${encodeURIComponent(v)}` }
}

/** Only http(s) links are shown (the scraped source listing). */
export const safeExternalUrl = (value: string | null | undefined): string | null => {
  const v = clean(value)
  if (v === null) {
    return null
  }
  try {
    const url = new URL(v)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

export interface MoreInfo {
  /** Equipment from the <li> items, without duplicates. */
  features: string[]
  /** Free text outside the lists (the seller's description). */
  description: string | null
}

/**
 * Splits moreInfo into equipment and description. The HTML is parsed into an inert document
 * and only its text is used, so nothing from it is rendered as HTML.
 */
export const parseMoreInfo = (value: string | null | undefined): MoreInfo => {
  const v = clean(value)
  if (v === null) {
    return { features: [], description: null }
  }
  if (!v.includes('<')) {
    return { features: [], description: v }
  }
  const doc = new DOMParser().parseFromString(v, 'text/html')
  const features: string[] = []
  const seen = new Set<string>()
  doc.body.querySelectorAll('li').forEach((li) => {
    const text = (li.textContent ?? '').replace(/\s+/g, ' ').trim()
    const key = text.toLowerCase()
    if (text && !seen.has(key)) {
      seen.add(key)
      features.push(text)
    }
  })
  doc.body.querySelectorAll('ul, ol').forEach((list) => list.remove())
  const description = (doc.body.textContent ?? '').replace(/[ \t]+/g, ' ').trim()
  return { features, description: description || null }
}
