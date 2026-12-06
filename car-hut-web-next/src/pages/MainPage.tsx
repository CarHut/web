import { BrandGrid } from '../components/mainpage/BrandGrid'
import { CarNews } from '../components/mainpage/CarNews'
import { LatestOffers } from '../components/mainpage/LatestOffers'
import { SearchCard } from '../components/mainpage/SearchCard'

export default function MainPage() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-16 sm:px-8">
      <section className="pb-8 pt-10 text-center sm:pt-14">
        <h1 className="text-3xl font-bold tracking-tight sm:text-[44px] sm:leading-tight">
          Find the car that fits your life
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted sm:text-lg">
          Search offers by brand, price and mileage, then compare prices side by side.
        </p>
      </section>

      <SearchCard />

      <div className="mt-14 space-y-14">
        <BrandGrid />
        <LatestOffers />
        <CarNews />
      </div>
    </div>
  )
}
