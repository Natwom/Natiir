import { Link, Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'

const cols = [
  ['Explore', [['/buy', 'Buy property'], ['/rent', 'Rent property'], ['/map', 'Map search'], ['/saved', 'Saved properties']]],
  ['For owners and agents', [['/register', 'Create an account'], ['/dashboard/landlord/add', 'List a property'], ['/login', 'Sign in']]],
  ['Company', [['/about', 'About NATIIR'], ['/contact', 'Contact us'], ['/privacy', 'Privacy'], ['/terms', 'Terms']]],
]

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <Navbar />
      <main className="flex-1"><Outlet /></main>

      <footer className="mt-16 bg-navy text-sm text-white/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-4">
          <div>
            <p className="text-2xl font-extrabold text-accent">NATIIR</p>
            <p className="mt-3 max-w-xs">Connecting People. Properties. Possibilities. Find, list and manage property across Kenya.</p>
          </div>
          {cols.map(([title, items]) => (
            <div key={title}>
              <p className="font-semibold text-white">{title}</p>
              <ul className="mt-3 space-y-2">
                {items.map(([to, label]) => (
                  <li key={to}><Link to={to} className="hover:text-accent">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs">
          © {new Date().getFullYear()} NATIIR. All rights reserved.
        </div>
      </footer>
    </div>
  )
}