import { useEffect, useMemo, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { catalogApi, imagesApi, offersApi, usersApi } from '../api/endpoints'
import type { Offer } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { PhotoGallery } from '../components/caroffer/PhotoGallery'
import { Description, Features, ImportantData, TechnicalData } from '../components/caroffer/OfferSections'
import { ContactButton, SellerCard } from '../components/caroffer/SellerCard'
import { compareList, MAX_COMPARE, useCompareList } from '../compare/compareList'
import { useAsync } from '../hooks/useAsync'
import { useSavedCars } from '../hooks/useSavedCars'
import { paths } from '../routes/paths'
import { emptySearchQuery, toSearchParams, withBrandModel } from '../search/searchQuery'
import { formatMileage, formatPrice } from '../utils/format'
import { clean, formatPower, parseMoreInfo } from '../utils/offerDetails'

interface OfferLocationState {
  /** Search results URL the user came from (set by the result cards). */
  from?: string
}

// The backend's offer ids: numbers for scraped offers, a hash for offers created in the app.
const VALID_ID = /^[A-Za-z0-9_-]{1,128}$/

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 20s-7-4.4-9-8.7C1.6 8.2 3.6 5 6.8 5c2 0 3.3 1.1 4.2 2.4C11.9 6.1 13.2 5 15.2 5c3.2 0 5.2 3.2 3.8 6.3-2 4.3-7 8.7-7 8.7Z" strokeLinejoin="round" />
    </svg>
  )
}

/** Brand and model names of the offer (for the breadcrumb). */
function useBrandModel(offer: Offer) {
  const { brandId, modelId } = offer
  return useAsync(async () => {
    const brand = (await catalogApi.getBrands()).find((b) => b.id === brandId)
    if (!brand) {
      return null
    }
    const models = await catalogApi.getModelsByBrandName(brand.brand).catch(() => [])
    return { brand: brand.brand, model: models.find((m) => m.id === modelId)?.model ?? null }
  }, `brand-model:${brandId}:${modelId}`)
}

function Breadcrumb({ offer, backTo }: { offer: Offer; backTo: string }) {
  const names = useBrandModel(offer)
  const data = names.status === 'success' ? names.data : null
  const searchUrl = (brand: string, model: string) =>
    `${paths.searchList}?${toSearchParams(withBrandModel(emptySearchQuery, brand, model)).toString()}`

  return (
    <nav aria-label="Breadcrumb" className="text-sm">
      <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-muted">
        <li>
          <Link to={backTo} className="inline-flex min-h-11 items-center gap-1 font-medium text-text hover:text-accent sm:min-h-0">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Search results
          </Link>
        </li>
        {data && (
          <li className="hidden sm:flex sm:items-center sm:gap-2">
            <span aria-hidden="true">/</span>
            <Link to={searchUrl(data.brand, '')} className="hover:text-accent">
              {data.brand}
            </Link>
          </li>
        )}
        {data?.model && (
          <li className="hidden sm:flex sm:items-center sm:gap-2">
            <span aria-hidden="true">/</span>
            <Link to={searchUrl(data.brand, data.model)} className="hover:text-accent">
              {data.model}
            </Link>
          </li>
        )}
        <li className="hidden min-w-0 flex-1 sm:flex sm:items-center sm:gap-2">
          <span aria-hidden="true">/</span>
          <span className="truncate text-text/80" aria-current="page">
            {offer.header}
          </span>
        </li>
      </ol>
    </nav>
  )
}

/** Title, price, key facts and the save / compare buttons. */
function Summary({ offer }: { offer: Offer }) {
  const savedCars = useSavedCars()
  const compared = useCompareList()
  const inCompare = compared.includes(offer.id)
  const compareFull = !inCompare && compared.length >= MAX_COMPARE
  const saved = savedCars.isSaved(offer.id)

  const facts = [
    clean(offer.year),
    formatMileage(offer.mileage),
    clean(offer.fuel),
    clean(offer.gearbox),
    formatPower(offer.power),
  ].filter((fact): fact is string => Boolean(fact))

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold leading-tight sm:text-3xl lg:text-2xl">{offer.header}</h1>
        {facts.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2 text-sm" aria-label="Key facts">
            {facts.map((fact) => (
              <li key={fact} className="rounded-md bg-border/60 px-2 py-1 text-text/90">
                {fact}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="text-3xl font-extrabold text-accent">{formatPrice(offer.price)}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => compareList.toggle(offer.id)}
          disabled={compareFull}
          aria-pressed={inCompare}
          title={compareFull ? `You can compare up to ${MAX_COMPARE} offers` : undefined}
          className={`min-h-11 flex-1 rounded-lg border px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
            inCompare ? 'border-accent text-accent' : 'border-border text-text hover:border-muted'
          }`}
        >
          {inCompare ? 'In compare' : 'Add to compare'}
        </button>
        {savedCars.enabled ? (
          <button
            type="button"
            onClick={() => savedCars.toggle(offer.id)}
            disabled={savedCars.isPending(offer.id)}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved cars' : 'Save car'}
            className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg border transition disabled:opacity-60 ${
              saved ? 'border-accent text-accent' : 'border-border text-muted hover:border-muted hover:text-text'
            }`}
          >
            <HeartIcon filled={saved} />
          </button>
        ) : (
          <Link
            to={paths.login}
            state={{ from: `${paths.carOffer}?carId=${encodeURIComponent(offer.id)}` }}
            aria-label="Log in to save this car"
            title="Log in to save this car"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-muted transition hover:border-muted hover:text-text"
          >
            <HeartIcon filled={false} />
          </Link>
        )}
      </div>
    </div>
  )
}

function StatusMessage({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>
    </section>
  )
}

function LoadingSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-8" aria-busy="true" aria-label="Loading offer">
      <div className="h-4 w-40 animate-pulse rounded bg-border/60" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-border/60" />
          <div className="h-40 animate-pulse rounded-xl bg-border/60" />
        </div>
        <div className="space-y-4">
          <div className="h-8 w-3/4 animate-pulse rounded bg-border/60" />
          <div className="h-10 w-1/2 animate-pulse rounded bg-border/60" />
          <div className="h-56 animate-pulse rounded-xl bg-border/60" />
        </div>
      </div>
    </div>
  )
}

function MobileContactBar({ offer, isOwnOffer }: { offer: Offer; isOwnOffer: boolean }) {
  const seller = useAsync(() => usersApi.getPublic(offer.sellerId), offer.sellerId ? `seller:${offer.sellerId}` : null)
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-border bg-bg/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted">{offer.header}</p>
          <p className="text-xl font-extrabold text-accent">{formatPrice(offer.price)}</p>
        </div>
        <ContactButton
          sellerUsername={seller.status === 'success' ? (seller.data?.username ?? null) : null}
          sellerId={offer.sellerId}
          isOwnOffer={isOwnOffer}
          className="shrink-0 text-sm"
        />
      </div>
    </div>
  )
}

function OfferView({ offer, backTo }: { offer: Offer; backTo: string }) {
  const { user } = useAuth()
  const images = useAsync(
    async () =>
      (await imagesApi.getIds(offer.id).catch(() => [])).map((id) => ({
        src: imagesApi.fileUrl(id, 'full'),
        thumb: imagesApi.fileUrl(id, 'thumb'),
      })),
    `images:${offer.id}`,
  )
  const moreInfo = useMemo(() => parseMoreInfo(offer.moreInfo), [offer.moreInfo])
  const isOwnOffer = user !== null && user.id === offer.sellerId

  useEffect(() => {
    const previous = document.title
    document.title = `${offer.header} – CarHut`
    return () => {
      document.title = previous
    }
  }, [offer.header])

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pt-4 sm:px-8 sm:pt-6 lg:pb-16">
      <Breadcrumb offer={offer} backTo={backTo} />

      <div className="mt-2 grid gap-6 sm:mt-4 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          <PhotoGallery
            images={images.status === 'success' ? images.data : []}
            loading={images.status === 'loading'}
            title={offer.header}
          />
          <div className="lg:hidden">
            <Summary offer={offer} />
          </div>
          <ImportantData offer={offer} />
          <TechnicalData offer={offer} />
          <Features features={moreInfo.features} />
          <Description text={moreInfo.description} />
          <div className="lg:hidden">
            <SellerCard offer={offer} />
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-6">
            <div className="rounded-xl border border-border bg-surface p-5">
              <Summary offer={offer} />
            </div>
            <SellerCard offer={offer} />
          </div>
        </aside>
      </div>

      {/* Phones and tablets: price and contact stay at hand while scrolling. */}
      <MobileContactBar offer={offer} isOwnOffer={isOwnOffer} />
    </div>
  )
}

export default function CarOfferPage() {
  const [params] = useSearchParams()
  const location = useLocation()
  const carId = params.get('carId')?.trim() ?? ''
  const validId = VALID_ID.test(carId)
  const offer = useAsync(() => offersApi.getById(carId), validId ? `offer:${carId}` : null)
  const backTo = (location.state as OfferLocationState | null)?.from ?? paths.searchList

  const backLink = (
    <Link to={backTo} className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-on transition hover:brightness-110">
      Back to search results
    </Link>
  )

  if (!validId) {
    return <StatusMessage title="Offer not found" text="This link does not point to a car offer." action={backLink} />
  }
  if (offer.status === 'loading') {
    return <LoadingSkeleton />
  }
  if (offer.status === 'error') {
    const notFound = offer.error instanceof ApiError && (offer.error.status === 404 || offer.error.status === 400)
    return notFound ? (
      <StatusMessage title="Offer not found" text="This offer does not exist or was removed by the seller." action={backLink} />
    ) : (
      <StatusMessage
        title="Cannot load the offer"
        text="Something went wrong while loading this offer. Please try again."
        action={
          <>
            <button
              type="button"
              onClick={offer.reload}
              className="rounded-lg bg-accent px-5 py-2.5 font-semibold text-accent-on transition hover:brightness-110"
            >
              Try again
            </button>
            <Link to={backTo} className="rounded-lg border border-border px-5 py-2.5 font-semibold transition hover:border-muted">
              Back to search results
            </Link>
          </>
        }
      />
    )
  }
  return <OfferView offer={offer.data} backTo={backTo} />
}
