/** Brand logo URLs from assets/images/clickandpick, looked up by brand name (case and accent-insensitive). */
const files = import.meta.glob<string>('./images/clickandpick/*.{png,jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const normalize = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

const logosByName = new Map<string, string>()
for (const [path, url] of Object.entries(files)) {
  const name = path.split('/').pop()?.replace(/\.[a-z]+$/i, '')
  if (name) {
    logosByName.set(normalize(name), url)
  }
}

export const brandLogo = (brand: string): string | undefined => logosByName.get(normalize(brand))
