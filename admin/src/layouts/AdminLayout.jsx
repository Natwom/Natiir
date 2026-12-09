import { Suspense, useEffect, useState } from 'react'
import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { Loader2, Menu } from 'lucide-react'
import { useAdminAuth } from '../contexts/AdminAuthContext'
import Sidebar from '../components/Sidebar'
import Avatar from '../components/Avatar'

const titles = {
  '/': 'Dashboard', '/users': 'Users', '/listings': 'Listing Approvals',
  '/verifications': 'Verifications', '/payments': 'Payments', '/subscriptions': 'Subscriptions',
  '/messages': 'Messages', '/tickets': 'Support Tickets', '/audit': 'Audit Logs',
}

function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center text-gray-400">
      <Loader2 className="animate-spin" size={28} />
    </div>
  )
}

export default function AdminLayout() {
  const { admin, loading } = useAdminAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-navy" size={32} />
      </div>
    )
  }
  if (!admin) return <Navigate to="/login" replace state={{ from: location }} />

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <button
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-navy">{titles[location.pathname] || 'Admin'}</p>
            <p className="hidden text-xs text-gray-400 sm:block">{today}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight text-gray-800">{admin.full_name || 'Administrator'}</p>
              <p className="text-xs text-gray-400">{admin.email}</p>
            </div>
            <Avatar name={admin.full_name || admin.email} size={36} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}