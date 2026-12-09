import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function DashboardShell({ title, subtitle, children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const roles = (user?.roles || []).map((r) => (typeof r === 'string' ? r : r?.name))

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link to="/" className="text-lg font-bold text-navy">NATIIR</Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/properties" className="text-gray-600 hover:text-navy">Browse</Link>
            <Link to="/map" className="text-gray-600 hover:text-navy">Map</Link>
            <span className="hidden text-gray-400 sm:inline">{user?.email}</span>
            <button
              onClick={() => { logout(); navigate('/login') }}
              className="rounded-lg border border-gray-300 px-3 py-1.5 hover:border-navy"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {subtitle || `Welcome back, ${user?.full_name || ''}`}
          {roles.length > 0 && <span className="ml-2 text-gray-400">({roles.join(', ')})</span>}
        </p>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  )
}
