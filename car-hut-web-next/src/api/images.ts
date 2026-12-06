import type { ImageBytes } from './types'

/** Converts image bytes from the API (byte array or base64 string) to a data URL, or null. */
export function imageBytesToDataUrl(bytes: ImageBytes | undefined): string | null {
  if (bytes === null || bytes === undefined) {
    return null
  }
  if (typeof bytes === 'string') {
    return bytes.length === 0 ? null : `data:image/png;base64,${bytes}`
  }
  if (bytes.length === 0) {
    return null
  }
  const u8 = Uint8Array.from(bytes, (b) => b & 0xff)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < u8.length; i += chunk) {
    binary += String.fromCharCode(...u8.subarray(i, i + chunk))
  }
  return `data:image/png;base64,${btoa(binary)}`
}
