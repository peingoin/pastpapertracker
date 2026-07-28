import {
  CalendarDays,
  Grid3x3,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Moon,
  Settings as SettingsIcon,
  Sun,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { useTheme } from '@/hooks/useTheme'
import { repo } from '@/repo'
import { IconButton } from '@/components/ui/Button'

// Five items is the ceiling for a bottom bar; Settings drops off it on mobile
// and stays reachable from the sidebar and the overview.
const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true, primary: true },
  { to: '/coverage', label: 'Coverage', icon: Grid3x3, end: false, primary: true },
  { to: '/plan', label: 'Plan', icon: CalendarDays, end: false, primary: true },
  { to: '/queue', label: 'Queue', icon: ListChecks, end: false, primary: true },
  { to: '/settings', label: 'Settings', icon: SettingsIcon, end: false, primary: true },
]

export function AppShell() {
  const { theme, toggle } = useTheme()
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)

  // Move focus to the content region on route change so screen reader users
  // are not left at the end of the nav.
  useEffect(() => {
    mainRef.current?.focus()
  }, [location.pathname])

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-on-primary"
      >
        Skip to content
      </a>

      {/* Desktop: persistent sidebar. Adaptive navigation, one placement per size. */}
      <header
        className={cn(
          'sticky top-0 flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2.5',
          'lg:top-0 lg:h-dvh lg:w-56 lg:flex-col lg:items-stretch lg:justify-start lg:border-r lg:border-b-0 lg:px-3 lg:py-4',
        )}
        style={{ zIndex: 'var(--z-sticky)' }}
      >
        <div className="flex items-center gap-2 lg:px-2 lg:pb-4">
          <Mark />
          <span className="text-sm font-semibold tracking-tight text-ink">Past Papers</span>
        </div>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex flex-col gap-0.5">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors duration-[--dur]',
                      isActive
                        ? 'bg-primary-quiet font-medium text-primary'
                        : 'text-muted hover:bg-surface-2 hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon aria-hidden className="size-4 shrink-0" />
                      {item.label}
                      {isActive && <span className="sr-only">(current page)</span>}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-0.5">
          <IconButton
            label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            size="sm"
            onClick={toggle}
            className="lg:hidden"
          >
            {theme === 'dark' ? (
              <Sun aria-hidden className="size-4" />
            ) : (
              <Moon aria-hidden className="size-4" />
            )}
          </IconButton>

          <button
            type="button"
            onClick={toggle}
            className="hidden cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:flex"
          >
            {theme === 'dark' ? (
              <Sun aria-hidden className="size-4 shrink-0" />
            ) : (
              <Moon aria-hidden className="size-4 shrink-0" />
            )}
            {theme === 'dark' ? 'Light theme' : 'Dark theme'}
          </button>

          <button
            type="button"
            onClick={() => repo.signOut()}
            className="hidden cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink lg:flex"
          >
            <LogOut aria-hidden className="size-4 shrink-0" />
            Sign out
          </button>
        </div>
      </header>

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="min-w-0 flex-1 pb-20 focus:outline-none lg:pb-0"
      >
        <Outlet />
      </main>

      {/* Mobile: bottom nav, 4 items, icon + label, safe-area aware. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{ zIndex: 'var(--z-sticky)' }}
      >
        <ul className="flex">
          {NAV.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-14 flex-col items-center justify-center gap-1 text-2xs transition-colors',
                    isActive ? 'font-medium text-primary' : 'text-muted',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon aria-hidden className="size-5" />
                    {item.label}
                    {isActive && <span className="sr-only">(current page)</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

/** Six ticks, one per subject — the coverage idea at its smallest size. */
function Mark() {
  return (
    <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden>
      <rect x="1" y="3" width="4" height="14" rx="1" className="fill-primary" />
      <rect x="6.5" y="3" width="4" height="14" rx="1" className="fill-primary opacity-70" />
      <rect x="12" y="3" width="4" height="14" rx="1" className="fill-cell-empty" />
    </svg>
  )
}
