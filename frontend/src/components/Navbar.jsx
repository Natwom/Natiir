import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Heart, Menu, X, LayoutDashboard, LogOut } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { dashboardPath } from '../utils/dashboardPath'
import { useSaved } from '../hooks/useSaved'

const links = [
  ['/buy', 'Buy'], ['/rent', 'Rent'], ['/map', 'Map'], ['/about', 'About'], ['/contact', 'Contact'],
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const { ids } = useSaved()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const dash = user ? dashboardPath(user) : '/'
  const close = () => setOpen(false)

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition hover:text-accent ${isActive ? 'text-accent' : 'text-white/90'}`

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-navy/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" onClick={close} className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-accent">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-base text-navy">N</span>
          NATIIR
        </Link>

        <nav className="hidden gap-7 md:flex">
          {links.map(([to, label]) => <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>)}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/saved" aria-label="Saved properties"
            className="relative flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10">
            <Heart size={20} />
            {ids.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-navy">
                {ids.length}
              </span>
            )}
          </Link>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                {dash !== '/' && <Link to={dash} className="btn-primary text-sm"><LayoutDashboard size={16} /> Dashboard</Link>}
                <button onClick={() => { logout(); navigate('/') }}
                  className="text-sm text-white/80 hover:text-white">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm hover:text-accent">Sign in</Link>
                <Link to="/register" className="btn-primary text-sm">Get Started</Link>
              </>
            )}
          </div>

          <button className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
            onClick={() => setOpen((o) => !o)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-navy md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col px-4 py-3">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} onClick={close}
                className={({ isActive }) => `rounded-lg px-3 py-3 text-base ${isActive ? 'bg-white/10 text-accent' : 'text-white/90'}`}>
                {label}
              </NavLink>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-white/10 pt-3">
              {user ? (
                <>
                  {dash !== '/' && <Link to={dash} onClick={close} className="btn-primary"><LayoutDashboard size={16} /> Dashboard</Link>}
                  <button onClick={() => { close(); logout(); navigate('/') }} className="btn-light"><LogOut size={16} /> Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={close} className="btn-light">Sign in</Link>
                  <Link to="/register" onClick={close} className="btn-primary">Get Started</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}