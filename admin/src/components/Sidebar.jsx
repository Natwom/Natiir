import { NavLink, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  LayoutDashboard, Users, Building2, ShieldCheck, CreditCard, Ticket, ScrollText,
  BadgeDollarSign, Mail, LogOut, X,
} from 'lucide-react'
import { useAdminAuth } from '../contexts/AdminAuthContext'
import { api } from '../api/queries'

const groups = [
  { title: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    title: 'Moderation',
    items: [
      { to: '/listings', label: 'Listing Approvals', icon: Building2, badge: 'listings' },
      { to: '/verifications', label: 'Verifications', icon: ShieldCheck, badge: 'verifications' },
      { to: '/messages', label: 'Messages', icon: Mail, badge: 'messages' },
      { to: '/tickets', label: 'Support Tickets', icon: Ticket, badge: 'tickets' },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/users', label: 'Users', icon: Users },
      { to: '/payments', label: 'Payments', icon: CreditCard },
      { to: '/subscriptions', label: 'Subscriptions', icon: BadgeDollarSign },
    ],
  },
  { title: 'System', items: [{ to: '/audit', label: 'Audit Logs', icon: ScrollText }] },
]

const badgeTone = {
  listings: 'bg-accent text-navy',
  verifications: 'bg-accent text-navy',
  messages: 'bg-red-500 text-white',
  tickets: 'bg-accent text-navy',
}

export default function Sidebar({ open, onClose }) {
  const { admin, logout } = useAdminAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: api.stats,
    refetchInterval: 60000,
  })
  const { data: msgs } = useQuery({
    queryKey: ['admin-msg-summary'],
    queryFn: api.messageSummary,
    refetchInterval: 60000,
  })
  const { data: tix } = useQuery({
    queryKey: ['admin-tickets-summary'],
    queryFn: api.ticketSummary,
    refetchInterval: 60000,
    retry: false, // if the tickets API isn't registered yet, don't keep hammering it
  })

  const counts = {
    listings: stats?.pending_listings || 0,
    verifications: stats?.pending_verifications || 0,
    messages: msgs?.new || 0,
    tickets: tix?.active || 0,
  }

  const signOut = () => {
    logout()
    qc.clear() // never leave one admin's cached data in memory for the next login
    navigate('/login', { replace: true })
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-navy text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-lg font-extrabold text-navy">
              N
            </div>
            <div className="leading-tight">
              <p className="text-base font-bold tracking-wide">NATIIR</p>
              <p className="text-[11px] uppercase tracking-widest text-white/50">Admin Console</p>
            </div>
          </div>
          <button
            className="rounded p-1 text-white/60 hover:text-white lg:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-white/40">
                {g.title}
              </p>
              <div className="space-y-0.5">
                {g.items.map(({ to, label, icon: Icon, badge }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                        isActive
                          ? 'bg-accent font-semibold text-navy shadow-sm'
                          : 'text-white/80 hover:bg-navy-light hover:text-white'
                      }`
                    }
                  >
                    <Icon size={18} />
                    <span className="flex-1">{label}</span>
                    {badge && counts[badge] > 0 && (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeTone[badge]}`}>
                        {counts[badge] > 99 ? '99+' : counts[badge]}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <p className="truncate text-xs text-white/60">{admin?.email}</p>
          <button
            onClick={signOut}
            className="mt-2 flex items-center gap-2 text-sm text-white/70 transition hover:text-white"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
    </>
  )
}