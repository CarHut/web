import { Link } from 'react-router-dom'
import { brandLogo } from '../../assets/brandLogos'
import { paths } from '../../routes/paths'
import { toSearchParams } from '../../search/searchQuery'

const FEATURED_BRANDS = ['Audi', 'BMW', 'Mercedes-Benz', 'Škoda', 'Volkswagen', 'Toyota', 'Volvo', 'Tesla']

export function BrandGrid() {
  return (
    <section aria-labelledby="browse-brands">
      <h2 id="browse-brands" className="text-xl font-semibold">
        Browse by brand
      </h2>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {FEATURED_BRANDS.map((brand) => {
          const logo = brandLogo(brand)
          return (
            <li key={brand}>
              <Link
                to={`${paths.searchList}?${toSearchParams({ brand, models: [{ brand, model: null }] }).toString()}`}
                className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface p-4 text-center transition hover:-translate-y-0.5 hover:border-accent"
              >
                {logo ? (
                  <span className="flex h-16 w-full items-center justify-center overflow-hidden rounded-lg bg-white/95">
                    <img src={logo} alt="" className="h-full w-full scale-125 object-contain" loading="lazy" />
                  </span>
                ) : (
                  <span className="flex h-16 items-center text-2xl font-bold text-accent" aria-hidden="true">
                    {brand.charAt(0)}
                  </span>
                )}
                <span className="text-sm font-medium">{brand}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
