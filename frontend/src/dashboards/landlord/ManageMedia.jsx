import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Users, TrendingUp, CheckCircle2, Wallet, PlusCircle, Search, Receipt } from 'lucide-react'
import { useLandlordLeases } from '../../hooks/useListerData'
import { kes } from '../../utils/listerStats'
import { sum } from '../../utils/dashStats'
import { leaseHealth } from '../../utils/leases'
import ListerLayout from '../../components/lister/ListerLayout'
import { Kpi, EmptyBox, Pill } from '../../components/dash/ui'
import LeaseModal from '../../components/dash/LeaseModal'
import RecordPaymentModal from '../../components/dash/RecordPaymentModal'

const TABS = [
  ['all', 'All'], ['overdue', 'Overdue'], ['due', 'Due this month'], ['paid', 'Paid up'], ['ended', 'Ended'],
]
const group = (l) => {
  const k = leaseHealth(l).key
  return k === 'partial' ? 'due' : k
}

export default function Leases() {
  const navigate = useNavigate()
  const leasesQ = useLandlordLeases(true)
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [newLease, setNewLease] = useState(false)
  const [payId, setPayId] = useState(null)

  const leases = useMemo(() => leasesQ.data || [], [leasesQ.data])
  const active = leases.filter((l) => l.status === 'active')
  const rentRoll = sum(active, (l) => l.rent_amount)
  const collected = sum(active, (l) => l.paid_this_period)
  const owed = sum(active, (l) => Math.max(l.balance, 0))
  const period = leases[0]?.period

  const counts = useMemo(() => {
    const c = { all: leases.length, overdue: 0, due: 0, paid: 0, ended: 0 }
    leases.forEach((l) => { c[group(l)] += 1 })
    return c
  }, [leases])

  const shown = leases.filter((l) => {
    if (tab !== 'all' && group(l) !== tab) return false
    const term = q.trim().toLowerCase()
    if (!term) return true
    return [l.tenant_name, l.tenant_phone, l.property_title].filter(Boolean).some((s) => s.toLowerCase().includes(term))
  })

  const payLease = leases.find((l) => l.lease_id === payId)

  return (
    <ListerLayout
      title="Leases and rent"
      subtitle="Your tenants, what they have paid and what is still owed"
      actions={<button className="btn-primary" onClick={() => setNewLease(true)}><PlusCircle size={18} /> New lease</button>}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={Users} label="Active tenants" value={leasesQ.isLoading ? '—' : active.length} />
        <Kpi icon={TrendingUp} tone="blue" label="Monthly rent roll" value={leasesQ.isLoading ? '—' : kes(rentRoll)} />
        <Kpi icon={CheckCircle2} tone="green" label={`Collected${period ? ` (${period})` : ' this month'}`} value={leasesQ.isLoading ? '—' : kes(collected)} />
        <Kpi icon={Wallet} tone={owed > 0 ? 'red' : 'green'} label="Total owed, all months" value={leasesQ.isLoading ? '—' : kes(owed)} />
      </div>

      {leasesQ.isError ? (
        <div className="mt-6"><EmptyBox title="Could not load your leases" text="Check your connection and try again.">
          <button className="btn-primary" onClick={() => leasesQ.refetch()}>Try again</button>
        </EmptyBox></div>
      ) : leasesQ.isLoading ? (
        <div className="mt-6 h-48 animate-pulse rounded-2xl bg-gray-200" />
      ) : leases.length === 0 ? (
        <div className="mt-6">
          <EmptyBox icon={Users} title="No tenants recorded yet"
            text="Create a lease when someone rents one of your properties. The tenant does not need a NATIIR account. You can then record every rent payment and print receipts.">
            <button className="btn-primary" onClick={() => setNewLease(true)}><PlusCircle size={16} /> Create your first lease</button>
            <Link to="/dashboard/landlord/add" className="btn-outline">Add a property</Link>
          </EmptyBox>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter leases">
              {TABS.map(([k, l]) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    tab === k ? 'border-navy bg-navy text-accent' : 'border-gray-200 bg-white text-gray-600 hover:border-navy'}`}>
                  {l} <span className="opacity-60">{counts[k]}</span>
                </button>
              ))}
            </div>
            <label className="relative ml-auto">
              <span className="sr-only">Search tenants</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input w-60 py-2 pl-9 text-sm" placeholder="Search tenant or property" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>

          <div className="card mt-4 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Tenant</th><th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Rent</th><th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Status</th><th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {shown.map((l) => {
                  const h = leaseHealth(l)
                  return (
                    <tr key={l.lease_id} className="cursor-pointer hover:bg-gray-50" onClick={() => navigate(`/dashboard/landlord/leases/${l.lease_id}`)}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-900">{l.tenant_name}</p>
                        <p className="text-xs text-gray-500">{l.tenant_phone || 'No phone'}{!l.has_account && ' · no NATIIR account'}</p>
                      </td>
                      <td className="px-4 py-3">{l.property_title}</td>
                      <td className="px-4 py-3">{kes(l.rent_amount)}</td>
                      <td className={`px-4 py-3 font-semibold ${l.balance > 0 ? 'text-red-600' : l.balance < 0 ? 'text-green-700' : 'text-gray-400'}`}>
                        {l.balance > 0 ? kes(l.balance) : l.balance < 0 ? `${kes(-l.balance)} ahead` : '—'}
                      </td>
                      <td className="px-4 py-3"><Pill tone={h.tone}>{h.label}</Pill></td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-2">
                          {l.status === 'active' && (
                            <button className="rounded-lg border border-navy px-3 py-1.5 text-xs font-semibold text-navy hover:bg-navy hover:text-white"
                              onClick={() => setPayId(l.lease_id)}>
                              <Receipt size={13} className="mr-1 inline" /> Record payment
                            </button>
                          )}
                          <Link to={`/dashboard/landlord/leases/${l.lease_id}`} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-navy">Open</Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {shown.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No leases match</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-gray-400">
            Balance counts every month since the lease started, at the full monthly rent, minus everything paid. Positive means the tenant owes rent.
          </p>
        </>
      )}

      {newLease && <LeaseModal onClose={() => setNewLease(false)} onCreated={(id) => navigate(`/dashboard/landlord/leases/${id}`)} />}
      {payLease && <RecordPaymentModal lease={payLease} onClose={() => setPayId(null)} />}
    </ListerLayout>
  )
}