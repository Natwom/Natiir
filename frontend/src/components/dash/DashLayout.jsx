import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Home, Map as MapIcon, Heart, LifeBuoy, KeyRound, Store, TrendingUp,
  ArrowLeftRight, LogOut, Menu, X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useSaved } from '../../hooks/useSaved'
import { dashboardLinks } from '../../utils/dashboardPath'

const SUPPORT = { to: '/contact', label: 'Help and support', icon: LifeBuoy }

const NAV = {
  buyer: [
    { to: '/dashboard/buyer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/buy', label: 'Properties for sale', icon: Home },
    { to: '/map', label: 'Map search', icon: MapIcon },
    { to: '/saved', label: 'Saved properties', icon: Heart, badge: 'saved' },
    SUPPORT,
  ],
  tenant: [
    { to: '/dashboard/tenant', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/rent', label: 'Find a rental', icon: KeyRound },
    { to: '/map', label: 'Map search', icon: MapIcon },
    { to: '/saved', label: 'Saved properties', icon: Heart, badge: 'saved' },
    SUPPORT,
  ],
  manager: [
    { to: '/dashboard/manager', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/rent', label: 'Rental listings', icon: KeyRound },
    { to: '/properties', label: 'Marketplace', icon: Store },
    { to: '/map', label: 'Map search', icon: MapIcon },
    SUPPORT,
  ],
  investor: [
    { to: '/dashboard/investor', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/buy', label: 'Opportunities', icon: TrendingUp },
    { to: '/map', label: 'Map search', icon: MapIcon },
    { to: '/saved', label: 'Saved properties', icon: Heart, badge: 'saved' },
    SUPPORT,
  ],
}

function SidebarBody({ variant, onNavigate }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { ids } = useSaved()
  const items = NAV[variant] || NAV.buyer
  const others = dashboardLinks(user).filter((d) => d.path !== pathname)
  const initials = (user?.full_name || user?.email || '?')
    .split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-2 px-5 py-5 text-xl font-extrabold text-accent">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-base text-navy">N</span>
        NATIIR
      </Link>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {items.map(({ to, label, icon: Icon, end, badge }) => {
          const count = badge === 'saved' ? ids.length : 0
          return (
            <NavLink key={to} to={to} end={end} onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-white/10 text-white ring-1 ring-white/10' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              {count > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-navy">{count}</span>
              )}
            </NavLink>
          )
        })}

        {others.length > 0 && (
          <div className="pt-5">
            <p className="flex items-center gap-2 px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">
              <ArrowLeftRight size={12} /> Switch dashboard
            </p>
            {others.map((d) => (
              <Link key={d.path} to={d.path} onClick={onNavigate}
                className="block rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white">
                {d.label}
              </Link>
            ))}
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-navy">{initials}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
            <p className="truncate text-xs text-white/50">{user?.email}</p>
          </div>
        </div>
        <button onClick={() => { logout(); navigate('/login') }}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-sm text-white/80 hover:bg-white/10">
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </div>
  )
}

export default function DashLayout({ variant, title, subtitle, actions, children }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => { document.title = `${title} | NATIIR` }, [title])

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      <aside className="hidden h-screen w-64 shrink-0 bg-navy lg:sticky lg:top-0 lg:block">
        <SidebarBody variant={variant} />
      </aside>

      <div className="flex items-center justify-between bg-navy px-4 py-3 text-white lg:hidden">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-accent">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-sm text-navy">N</span>
          NATIIR
        </Link>
        <button onClick={() => setOpen(true)} aria-label="Open menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10">
          <Menu size={22} />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-navy shadow-xl">
            <button onClick={() => setOpen(false)} aria-label="Close menu"
              className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-white hover:bg-white/10">
              <X size={20} />
            </button>
            <SidebarBody variant={variant} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl p-4 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-navy md:text-3xl">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  )
}