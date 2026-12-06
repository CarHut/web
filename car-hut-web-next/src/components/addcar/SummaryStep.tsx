import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { buildOffer, formatNumber, needsDisplacement } from '../../addcar/draft'
import { useStep } from '../../addcar/useStep'
import { ApiError } from '../../api/client'
import { catalogApi, offersApi } from '../../api/endpoints'
import { paths } from '../../routes/paths'
import { powertrainLabel } from '../../search/options'
import { Notice } from '../ui/Notice'
import { StepFrame } from './StepFrame'

function Block({ title, edit, children }: { title: string; edit: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-5 first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <Link to={edit} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-accent hover:underline" aria-label={`Edit ${title.toLowerCase()}`}>
          Edit
        </Link>
      </div>
      <div className="mt-2">{children}</div>
    </section>
  )
}

function Rows({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 border-b border-border/50 pb-2 sm:block sm:border-0 sm:pb-0">
          <dt className="text-muted">{label}</dt>
          <dd className="text-right font-medium sm:text-left">{value || <span className="text-muted">—</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

const idFrom = (body: unknown): string | null => {
  if (typeof body === 'string' || typeof body === 'number') {
    return String(body).replace(/^"|"$/g, '').trim() || null
  }
  if (body && typeof body === 'object' && 'id' in body) {
    return String((body as { id: unknown }).id)
  }
  return null
}

const submitErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Your session has expired. Log in again; your draft is kept.'
    if (error.status === 413) return 'The photos are too large together. Remove some photos or use smaller ones.'
    if (error.status === 400) return `The offer was not accepted: ${error.message}`
    if (error.status === 0 || error.status >= 500) return 'The server could not save the offer. Try again in a moment.'
    return error.message
  }
  if (error instanceof TypeError) return 'Could not reach the server. Check your connection and try again.'
  return error instanceof Error ? error.message : 'Something went wrong.'
}

/** Step 6: everything at a glance, Edit links per section, and the submit. */
export function SummaryStep() {
  const { draft, photos, back } = useStep('summary')
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const brands = await catalogApi.getBrands()
      const brand = brands.find((b) => b.brand.toLowerCase() === draft.brand.toLowerCase())
      const models = brand ? await catalogApi.getModelsByBrandName(brand.brand) : []
      const model = models.find((m) => m.model.toLowerCase() === draft.model.toLowerCase())
      if (!brand || !model) {
        setError('The brand or model is no longer in the catalog. Choose it again in Main info.')
        setSubmitting(false)
        return
      }
      const result = await offersApi.create(
        buildOffer(draft, brand.id, model.id),
        photos.map((p) => p.file),
      )
      const offerId = idFrom(result)
      // The success page clears the draft: clearing it here, still on the summary, would let the step guard redirect to step 1.
      navigate(paths.addCar.success, { replace: true, state: { offerId, header: draft.header.trim() } })
    } catch (e) {
      setError(submitErrorMessage(e))
      setSubmitting(false)
    }
  }

  const hp = draft.power ? Math.round(Number(draft.power) * 1.35962) : null

  return (
    <StepFrame
      title="Summary"
      description="Check everything before you publish. You can still change any section."
      onNext={() => void submit()}
      onBack={back}
      nextLabel={submitting ? 'Publishing' : 'Publish offer'}
      busy={submitting}
      footerExtra={
        error && (
          <Notice tone="error" className="mt-4">
            {error}
          </Notice>
        )
      }
    >
      <Block title="Main info" edit={paths.addCar.mainInfo}>
        <p className="mb-3 text-lg font-semibold">{draft.header}</p>
        <Rows
          rows={[
            ['Brand and model', `${draft.brand} ${draft.model}`],
            ['Price', `${formatNumber(draft.price)} €`],
            ['Mileage', `${formatNumber(draft.mileage)} km`],
            ['First registration', draft.year],
            ['Location', draft.location],
          ]}
        />
      </Block>
      <Block title="Engine" edit={paths.addCar.engineInfo}>
        <Rows
          rows={[
            ['Fuel', draft.fuel],
            ['Gearbox', draft.gearbox],
            ['Drivetrain', powertrainLabel(draft.powertrain)],
            ['Power', `${draft.power} kW${hp ? ` (${hp} hp)` : ''}`],
            ['Displacement', needsDisplacement(draft.fuel) ? `${formatNumber(draft.displacement)} cm³` : null],
          ]}
        />
      </Block>
      <Block title="Details" edit={paths.addCar.additionalInfo}>
        <Rows
          rows={[
            ['Body type', draft.bodyType],
            ['Colour', <span className="capitalize">{draft.color}</span>],
            ['VIN', draft.vin],
          ]}
        />
        {draft.description.trim() && <p className="mt-3 whitespace-pre-line break-words text-sm text-muted">{draft.description.trim()}</p>}
      </Block>
      <Block title={`Features (${draft.features.length})`} edit={paths.addCar.features}>
        {draft.features.length === 0 ? (
          <p className="text-sm text-muted">No features selected.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {draft.features.map((f) => (
              <li key={f} className="rounded-full border border-border bg-bg/60 px-3 py-1 text-sm">
                {f}
              </li>
            ))}
          </ul>
        )}
      </Block>
      <Block title={`Photos (${photos.length})`} edit={paths.addCar.addPhotos}>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((p, i) => (
            <li key={p.id} className={`relative overflow-hidden rounded-lg border ${i === 0 ? 'border-accent' : 'border-border'}`}>
              <img src={p.url} alt={i === 0 ? 'Main photo' : `Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
              {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-on">Main</span>}
            </li>
          ))}
        </ul>
      </Block>
    </StepFrame>
  )
}
