import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useConversations } from '../messaging/conversations'
import { paths } from '../routes/paths'

const sections = [
  { to: paths.userProfile.account, label: 'Account', icon: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /> },
  {
    to: paths.userProfile.savedCars,
    label: 'Saved cars',
    icon: <path d="M12 20s-7-4.4-9-8.7C1.6 8.2 3.6 5 6.8 5c2 0 3.3 1.1 4.2 2.4C11.9 6.1 13.2 5 15.2 5c3.2 0 5.2 3.2 3.8 6.3-2 4.3-7 8.7-7 8.7Z" />,
  },
  { to: paths.userProfile.myListings, label: 'My listings', icon: <path d="M4 16h16M6 16l2-5c.5-1.3 1.3-2 3-2h3c1.5 0 2.5.6 3.3 1.8L20 16M7 19a1.5 1.5 0 1 0 0-3M17 19a1.5 1.5 0 1 0 0-3" /> },
  { to: paths.userProfile.savedSearches, label: 'Saved searches', icon: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" /> },
  { to: paths.userProfile.chats, label: 'Chats', icon: <path d="M4 5h16v11H9l-5 4V5z" /> },
]

function Badge({ count }: { count: number }) {
  if (count === 0) {
    return null
  }
  return (
    <span className="ml-auto min-w-5 rounded-full bg-accent px-1.5 text-center text-xs font-bold leading-5 text-accent-on">
      {count}
      <span className="sr-only"> unread</span>
    </span>
  )
}

/** /userProfile/*: sidebar on wider screens, scrollable tabs on phones. */
export default function UserProfilePage() {
  const { user } = useAuth()
  const { unreadCount } = useConversations(user?.id ?? null)
  const location = useLocation()
  // "Chats" stays highlighted inside a conversation.
  const nav = useRef<HTMLElement>(null)

  // Phones: keep the active tab visible in the scrollable tab bar.
  useEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (active && nav.current && nav.current.scrollWidth > nav.current.clientWidth) {
      nav.current.scrollTo({ left: active.offsetLeft - 16, behavior: 'smooth' })
    }
  }, [location.pathname])

  const isActive = (to: string) => location.pathname === to || (to === paths.userProfile.chats && location.pathname.startsWith(to))

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
      <div className="md:grid md:grid-cols-[220px_minmax(0,1fr)] md:gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="md:sticky md:top-24 md:self-start">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-lg font-bold text-accent" aria-hidden="true">
              {(user?.username ?? '?').charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted">Logged in as</p>
              <p className="truncate font-semibold">{user?.username}</p>
            </div>
          </div>

          <nav ref={nav} aria-label="Profile sections" className="relative -mx-4 mt-5 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
            <ul className="flex min-w-max gap-1 border-b border-border md:min-w-0 md:flex-col md:border-b-0">
              {sections.map((section) => {
                const active = isActive(section.to)
                return (
                  <li key={section.to}>
                    <NavLink
                      to={section.to}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-11 items-center gap-3 whitespace-nowrap px-3 text-sm font-medium transition-colors md:rounded-lg ${
                        active
                          ? '-mb-px border-b-2 border-accent text-text md:mb-0 md:border-b-0 md:bg-surface'
                          : '-mb-px border-b-2 border-transparent text-muted hover:text-text md:mb-0 md:border-b-0 md:hover:bg-surface/60'
                      }`}
                    >
                      <svg viewBox="0 0 24 24" className={`hidden h-5 w-5 shrink-0 md:block ${active ? 'text-accent' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {section.icon}
                      </svg>
                      {section.label}
                      {section.to === paths.userProfile.chats && <Badge count={unreadCount} />}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        <div className="mt-6 min-w-0 md:mt-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
