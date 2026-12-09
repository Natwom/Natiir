import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Building2, PlusCircle, Receipt, Store, Map as MapIcon, LogOut, Menu, X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { dashboardPath } from '../../utils/dashboardPath'
import { leaseHealth } from '../../utils/leases'
import { useListings, useLandlordLeases } from '../../hooks/useListerData'

function SidebarBody({ onNavigate }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { data } = useListings()
  const leasesQ = useLandlordLeases(true)
  const pending = (data || []).filter((p) => p.status === 'pending_approval').length
  const overdue = (leasesQ.data || []).filter((l) => leaseHealth(l).key === 'overdue').length
  const home = dashboardPath(user)

  const items = [
    { to: home === '/' ? '/dashboard/landlord' : home, label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/landlord/properties', label: 'My properties', icon: Building2, badge: pending },
    { to: '/dashboard/landlord/leases', label: 'Leases and rent', icon: Receipt, badge: overdue, badgeTone: 'red' },
    { to: '/dashboard/landlord/add', label: 'Add property', icon: PlusCircle, end: true },
    { to: '/properties', label: 'Marketplace', icon: Store, end: true },
    { to: '/map', label: 'Map search', icon: MapIcon, end: true },
  ]
  const initials = (user?.full_name || user?.email || '?')
    .split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-2 px-5 py-5 text-xl font-extrabold text-accent">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-base text-navy">N</span>
        NATIIR
      </Link>

      <nav className="flex-1 space-y-1 px-3">
        {items.map(({ to, label, icon: Icon, end, badge, badgeTone }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-white/10 text-white ring-1 ring-white/10' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {badge > 0 && (
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeTone === 'red' ? 'bg-red-500 text-white' : 'bg-accent text-navy'}`}>{badge}</span>
            )}
          </NavLink>
        ))}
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

export default function ListerLayout({ title, subtitle, actions, children }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => { document.title = `${title} | NATIIR` }, [title])

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      <aside className="hidden h-screen w-64 shrink-0 bg-navy lg:sticky lg:top-0 lg:block">
        <SidebarBody />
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
            <SidebarBody onNavigate={() => setOpen(false)} />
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