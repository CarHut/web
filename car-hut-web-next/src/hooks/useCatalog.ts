import { useMemo } from 'react'
import { catalogApi } from '../api/endpoints'
import {
  FALLBACK_FUEL_TYPES,
  FALLBACK_GEARBOX_TYPES,
  FALLBACK_POWERTRAIN_TYPES,
  powertrainLabel,
  type Option,
} from '../search/options'
import { useAsync } from './useAsync'

const toOptions = (values: string[], label: (v: string) => string = (v) => v): Option[] =>
  values.map((value) => ({ value, label: label(value) }))

/** Brands, models of the chosen brand, and the fuel / gearbox / powertrain lists as select options. */
export function useCatalog(brand: string) {
  const brands = useAsync(() => catalogApi.getBrands(), 'brands')
  const models = useAsync(() => catalogApi.getModelsByBrandName(brand), brand ? `models:${brand}` : null)
  const fuels = useAsync(() => catalogApi.getFuelTypes(), 'fuel-types')
  const gearboxes = useAsync(() => catalogApi.getGearboxTypes(), 'gearbox-types')
  const powertrains = useAsync(() => catalogApi.getPowertrainTypes(), 'powertrain-types')

  const brandOptions = useMemo(
    () =>
      brands.status === 'success'
        ? [...brands.data].sort((a, b) => a.brand.localeCompare(b.brand)).map((b) => ({ value: b.brand, label: b.brand }))
        : [],
    [brands.status, brands.data],
  )
  const modelOptions = useMemo(
    () =>
      models.status === 'success'
        ? [...models.data].sort((a, b) => a.model.localeCompare(b.model)).map((m) => ({ value: m.model, label: m.model }))
        : [],
    [models.status, models.data],
  )

  return {
    brandOptions,
    brandsStatus: brands.status,
    modelOptions,
    modelsStatus: models.status,
    fuelOptions: toOptions(fuels.status === 'success' ? fuels.data : FALLBACK_FUEL_TYPES),
    gearboxOptions: toOptions(gearboxes.status === 'success' ? gearboxes.data : FALLBACK_GEARBOX_TYPES),
    powertrainOptions: toOptions(
      powertrains.status === 'success' ? powertrains.data : FALLBACK_POWERTRAIN_TYPES,
      powertrainLabel,
    ),
  }
}
