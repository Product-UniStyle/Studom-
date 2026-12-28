import { Link, useLocation } from 'react-router-dom'
import { Headphones } from 'lucide-react'
import Header from './Header'
import { cn } from '../../lib/utils'
import type { LucideIcon } from 'lucide-react'

export interface DashboardNavItem {
  label: string
  to: string
  icon: LucideIcon
}

interface DashboardLayoutProps {
  navItems: DashboardNavItem[]
  userName: string
  userRole: string
  contentClassName?: string
  children: React.ReactNode
}

/** Keeps the current page's link visible in the sideways menu. */
function scrollIntoRow(link: HTMLAnchorElement | null) {
  const row = link?.parentElement
  if (link && row) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2
}

export default function DashboardLayout({
  navItems,
  userName,
  userRole,
  contentClassName,
  children,
}: DashboardLayoutProps) {
  const location = useLocation()

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-5 sm:px-8 xl:px-[6.5rem] py-6 lg:flex-row lg:gap-8 lg:py-8">
        {/* On small screens the side menu becomes a row that scrolls sideways. */}
        <nav className="relative -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:hidden [&::-webkit-scrollbar]:hidden">
          {navItems.map((item) => {
            const active = location.pathname === item.to
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                ref={active ? scrollIntoRow : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600',
                  active && 'border-brand-blue bg-blue-50 text-brand-blue'
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <aside className="hidden w-64 shrink-0 flex-col lg:flex">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
              <span className="text-lg font-semibold">
                {userName.charAt(0)}
              </span>
            </div>
            <div>
              <div className="font-semibold text-black">{userName}</div>
              <div className="text-sm text-gray-500">{userRole}</div>
            </div>
          </div>

          <nav className="flex flex-1 flex-col gap-1">
            {navItems.map((item) => {
              const active = location.pathname === item.to
              const Icon = item.icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50',
                    active && 'bg-blue-50 text-brand-blue'
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="mt-8 rounded-xl border border-gray-200 p-4">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
              <Headphones className="h-4 w-4" />
            </div>
            <div className="text-sm font-semibold text-black">Need Help?</div>
            <div className="mt-1 text-xs text-gray-500">
              Our support team is here to help you with anything.
            </div>
            <div className="mt-2 text-xs font-medium text-brand-blue">
              Contact Support &gt;
            </div>
          </div>
        </aside>

        <main className={cn('min-w-0 flex-1', contentClassName)}>{children}</main>
      </div>
    </div>
  )
}
