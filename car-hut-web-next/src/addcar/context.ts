import { createContext, useContext, type Dispatch } from 'react'
import type { Draft, DraftAction } from './draft'

export interface AddCarContextValue {
  draft: Draft
  dispatch: Dispatch<DraftAction>
}

export const AddCarContext = createContext<AddCarContextValue | null>(null)

/** The wizard draft; only inside AddCarPage. */
export function useAddCar(): AddCarContextValue {
  const value = useContext(AddCarContext)
  if (!value) {
    throw new Error('useAddCar must be used inside AddCarPage')
  }
  return value
}
