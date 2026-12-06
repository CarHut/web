import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAddCar } from '../../addcar/context'
import { clearStoredDraft } from '../../addcar/draft'
import { photoStore } from '../../addcar/photoStore'
import { paths } from '../../routes/paths'
import { primaryLinkButton, secondaryButton } from '../profile/styles'
import { MessageCard } from '../ui/MessageCard'

/** After a successful submit; the draft is already cleared. */
export function SuccessStep() {
  const state = (useLocation().state ?? null) as { offerId?: string | null; header?: string; cleared?: boolean } | null
  const offerId = state?.offerId ?? null
  const { dispatch } = useAddCar()
  const navigate = useNavigate()

  // Arriving here after a successful submit: the draft and its photos are done with.
  useEffect(() => {
    if (state && !state.cleared) {
      dispatch({ type: 'reset' })
      photoStore.clear()
      clearStoredDraft()
      // Mark it, so coming back here through the history does not wipe a newer draft.
      void navigate(paths.addCar.success, { replace: true, state: { ...state, cleared: true } })
    }
  }, [state, dispatch, navigate])

  useEffect(() => {
    document.title = 'Offer published · CarHut'
  }, [])

  return (
      <MessageCard
        icon="check"
        title={state ? 'Your offer is live' : 'Add a car'}
        actions={
          <>
            {offerId && (
              <Link to={`${paths.carOffer}?carId=${encodeURIComponent(offerId)}`} className={primaryLinkButton}>
                View your offer
              </Link>
            )}
            <Link to={paths.userProfile.myListings} className={offerId ? secondaryButton : primaryLinkButton}>
              Go to My listings
            </Link>
            <Link to={paths.addCar.mainInfo} className={secondaryButton}>
              Add another car
            </Link>
          </>
        }
      >
        {state ? (
          <>{state.header ? <>“{state.header}” is published.</> : 'Your offer is published.'} Buyers can find it in the search now.</>
        ) : (
          'There is no new offer to show here. Your published offers are in My listings.'
        )}
      </MessageCard>
  )
}
