const toNumber = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const n = Number(String(value).replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : null
}

const grouped = (n: number) => new Intl.NumberFormat('en-US').format(n).replace(/,/g, ' ')

export const formatPrice = (value: string | number | null | undefined): string => {
  const n = toNumber(value)
  return n === null ? 'Price on request' : `${grouped(n)} €`
}

export const formatMileage = (value: string | number | null | undefined): string | null => {
  const n = toNumber(value)
  return n === null ? null : `${grouped(n)} km`
}
