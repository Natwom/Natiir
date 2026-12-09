import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Home, Building2, LogOut, MessageSquare } from 'lucide-react'

export default function DashboardLayout({ navItems = [] }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-cream flex">
      <aside className="w-64 bg-navy text-white p-4 hidden md:block">
        <Link to="/" className="text-xl font-bold text-accent block mb-8">NATIIR</Link>
        <nav className="space-y-1">
          {navItems.map((item) => (
            <Link key={item.to} to={item.to}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-navy-light text-sm">
              {item.icon} {item.label}
            </Link>
          ))}
        </nav>
        <button onClick={() => { logout(); navigate('/') }}
          className="flex items-center gap-3 px-3 py-2 mt-8 text-sm opacity-70 hover:opacity-100">
          <LogOut size={18} /> Logout
        </button>
      </aside>
      <main className="flex-1 p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-navy">Welcome, {user?.full_name}</h1>
        </div>
        <Outlet />
      </main>
    </div>
  )
}