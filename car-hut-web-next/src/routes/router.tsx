import { createBrowserRouter, Navigate } from 'react-router-dom'
import { RequireAuth } from '../auth/RequireAuth'
import { EngineStep } from '../components/addcar/EngineStep'
import { DetailsStep } from '../components/addcar/DetailsStep'
import { FeaturesStep } from '../components/addcar/FeaturesStep'
import { PhotosStep } from '../components/addcar/PhotosStep'
import { SummaryStep } from '../components/addcar/SummaryStep'
import { SuccessStep } from '../components/addcar/SuccessStep'
import { MainInfoStep } from '../components/addcar/MainInfoStep'
import { AccountSection } from '../components/profile/AccountSection'
import { ChatConversation } from '../components/profile/ChatConversation'
import { ChatsSection } from '../components/profile/ChatsSection'
import { MyListingsSection } from '../components/profile/MyListingsSection'
import { SavedCarsSection } from '../components/profile/SavedCarsSection'
import { SavedSearchesSection } from '../components/profile/SavedSearchesSection'
import { Layout } from '../layout/Layout'
import AddCarPage from '../pages/AddCarPage'
import CarOfferPage from '../pages/CarOfferPage'
import LoginPage from '../pages/LoginPage'
import MainPage from '../pages/MainPage'
import MoreFiltersPage from '../pages/MoreFiltersPage'
import NotFoundPage from '../pages/NotFoundPage'
import PasswordResetPage from '../pages/PasswordResetPage'
import RegisterEmailSentPage from '../pages/RegisterEmailSentPage'
import RegistrationVerifiedPage from '../pages/RegistrationVerifiedPage'
import RootRedirectPage from '../pages/RootRedirectPage'
import SearchListPage from '../pages/SearchListPage'
import UserProfilePage from '../pages/UserProfilePage'
import { paths } from './paths'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: paths.root, element: <RootRedirectPage /> },
      { path: paths.main, element: <MainPage /> },
      { path: paths.moreFilters, element: <MoreFiltersPage /> },
      { path: paths.searchList, element: <SearchListPage /> },
      { path: paths.carOffer, element: <CarOfferPage /> },
      { path: paths.login, element: <LoginPage /> },
      { path: paths.passwordReset, element: <PasswordResetPage /> },
      { path: paths.registerEmailSent, element: <RegisterEmailSentPage /> },
      { path: paths.registerVerified, element: <RegistrationVerifiedPage /> },
      // Charts (chart.js) load only when the compare page is opened.
      { path: paths.compare, lazy: () => import('../pages/ComparePage').then((m) => ({ Component: m.default })) },
      {
        element: <RequireAuth />,
        children: [
          {
            path: paths.addCar.root,
            element: <AddCarPage />,
            children: [
              { index: true, element: <Navigate to={paths.addCar.mainInfo} replace /> },
              { path: 'mainInfo', element: <MainInfoStep /> },
              { path: 'engineInfo', element: <EngineStep /> },
              { path: 'additionalInfo', element: <DetailsStep /> },
              { path: 'features', element: <FeaturesStep /> },
              { path: 'addPhotos', element: <PhotosStep /> },
              { path: 'summary', element: <SummaryStep /> },
              { path: 'success', element: <SuccessStep /> },
            ],
          },
          {
            path: paths.userProfile.root,
            element: <UserProfilePage />,
            children: [
              { index: true, element: <Navigate to={paths.userProfile.account} replace /> },
              { path: 'account', element: <AccountSection /> },
              { path: 'myListings', element: <MyListingsSection /> },
              { path: 'savedCars', element: <SavedCarsSection /> },
              { path: 'savedSearches', element: <SavedSearchesSection /> },
              { path: 'chats', element: <ChatsSection /> },
              { path: 'chats/with', element: <ChatConversation /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
