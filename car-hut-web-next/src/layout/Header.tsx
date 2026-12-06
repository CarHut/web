import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/images/carhut_logo.png'
import { useAuth } from '../auth/useAuth'
import { paths } from '../routes/paths'

const navItems = [
  { to: paths.main, label: 'Search' },
  { to: paths.addCar.root, label: 'Sell a car' },
  { to: paths.compare, label: 'Compare prices' },
]

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'text-accent' : 'text-muted hover:bg-border/60 hover:text-text'
  }`

function Logo() {
  return (
    <Link to={paths.main} className="flex shrink-0 items-center gap-2" aria-label="CarHut home">
      <img src={logo} alt="" className="h-8 w-8" />
      <span className="text-xl font-bold tracking-tight">
        Car<span className="text-accent">Hut</span>
      </span>
    </Link>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" />
    </svg>
  )
}

function UserMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:border-accent"
      >
        <UserIcon />
        <span className="max-w-[10rem] truncate">{user?.username}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
          <Link
            role="menuitem"
            to={paths.userProfile.account}
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm hover:bg-border/60"
          >
            Profile
          </Link>
          <Link
            role="menuitem"
            to={paths.userProfile.chats}
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm hover:bg-border/60"
          >
            Messages
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false)
              logout()
              navigate(paths.main)
            }}
            className="block w-full px-4 py-2.5 text-left text-sm text-muted hover:bg-border/60 hover:text-text"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

export function Header() {
  const { isLoggedIn, user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [lastPath, setLastPath] = useState(location.pathname)

  // Close the mobile menu whenever the page changes.
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setMobileOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden md:block">
          {isLoggedIn ? (
            <UserMenu />
          ) : (
            <Link
              to={paths.login}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-on transition hover:brightness-110"
            >
              Log in
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          className="ml-auto rounded-lg p-2 text-muted hover:bg-border/60 hover:text-text md:hidden"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6" aria-hidden="true">
            {mobileOpen ? (
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-border bg-surface md:hidden">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
            <div className="my-2 border-t border-border" />
            {isLoggedIn ? (
              <>
                <p className="flex items-center gap-2 px-3 py-1 text-sm text-muted">
                  <UserIcon /> {user?.username}
                </p>
                <NavLink to={paths.userProfile.account} className={navLinkClass}>
                  Profile
                </NavLink>
                <NavLink to={paths.userProfile.chats} className={navLinkClass}>
                  Messages
                </NavLink>
                <button
                  type="button"
                  onClick={() => {
                    logout()
                    navigate(paths.main)
                  }}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-muted hover:bg-border/60 hover:text-text"
                >
                  Log out
                </button>
              </>
            ) : (
              <Link
                to={paths.login}
                className="mt-1 rounded-lg bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-on"
              >
                Log in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
