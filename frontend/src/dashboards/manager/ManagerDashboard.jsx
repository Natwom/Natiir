import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2, Wallet, CheckCircle2, TrendingUp, PlusCircle, Users, Search,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useLandlordLeases } from '../../hooks/useListerData'
import { kes } from '../../utils/listerStats'
import { sum } from '../../utils/dashStats'
import DashLayout from '../../components/dash/DashLayout'
import { Kpi, Section, EmptyBox, Pill } from '../../components/dash/ui'
import { ChartCard, Donut, StackedBars } from '../../components/lister/charts'
import LeaseModal from '../../components/dash/LeaseModal'

const payState = (l) => (l.outstanding_this_period <= 0 ? 'paid' : l.paid_this_period > 0 ? 'partial' : 'due')
const STATE = {
  paid: { label: 'Paid', tone: 'green', color: '#16a34a' },
  partial: { label: 'Partial', tone: 'yellow', color: '#F5B301' },
  due: { label: 'Due', tone: 'red', color: '#dc2626' },
}

export default function ManagerDashboard() {
  const { user } = useAuth()
  const leasesQ = useLandlordLeases(true)
  const [filter, setFilter] = useState('all')
  const [modal, setModal] = useState(false)

  const leases = leasesQ.data || []
  const active = leases.filter((l) => l.status === 'active')
  const period = leases[0]?.period

  const rentRoll = sum(active, (l) => l.rent_amount)
  const collected = sum(active, (l) => Math.min(l.paid_this_period, l.rent_amount))
  const outstanding = sum(active, (l) => l.outstanding_this_period)
  const rate = rentRoll > 0 ? Math.round((collected / rentRoll) * 100) : 0

  const tenantData = useMemo(() => Object.entries(STATE).map(([key, s]) => ({
    key, name: s.label, color: s.color, value: active.filter((l) => payState(l) === key).length,
  })), [active])

  const barRows = useMemo(() => active.map((l) => ({
    name: l.property_title || `Lease ${l.lease_id}`,
    paid: Math.min(l.paid_this_period, l.rent_amount),
    outstanding: l.outstanding_this_period,
  })), [active])

  const counts = { all: leases.length, due: leases.filter((l) => l.outstanding_this_period > 0).length, paid: leases.filter((l) => l.outstanding_this_period <= 0).length }
  const shown = leases.filter((l) => filter === 'all' || (filter === 'due' ? l.outstanding_this_period > 0 : l.outstanding_this_period <= 0))
  const firstName = (user?.full_name || '').split(' ')[0]

  return (
    <DashLayout
      variant="manager"
      title="Property manager dashboard"
      subtitle={firstName ? `Welcome back, ${firstName}. Rent collection across the leases you manage.` : 'Rent collection across the leases you manage.'}
      actions={<button className="btn-primary" onClick={() => setModal(true)}><PlusCircle size={18} /> New lease</button>}
    >
      {leasesQ.isError ? (
        <EmptyBox title="Could not load your leases" text="Check your connection and try again.">
          <button className="btn-primary" onClick={() => leasesQ.refetch()}>Try again</button>
        </EmptyBox>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi icon={Building2} label="Active leases" value={leasesQ.isLoading ? '—' : active.length} />
            <Kpi icon={TrendingUp} tone="blue" label="Monthly rent roll" value={leasesQ.isLoading ? '—' : kes(rentRoll)} />
            <Kpi icon={CheckCircle2} tone="green" label={`Collected${period ? ` (${period})` : ''}`}
              value={leasesQ.isLoading ? '—' : kes(collected)} hint={rentRoll > 0 ? `${rate}% of rent roll` : undefined} />
            <Kpi icon={Wallet} tone={outstanding > 0 ? 'red' : 'green'} label="Still due this month"
              value={leasesQ.isLoading ? '—' : kes(outstanding)} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <ChartCard className="lg:col-span-2" title="Rent by lease this month" subtitle="Collected and still due" loading={leasesQ.isLoading}>
              <StackedBars data={barRows} emptyText="No active leases yet. Create a lease to start tracking rent." />
            </ChartCard>
            <ChartCard title="Tenants by payment status" loading={leasesQ.isLoading}>
              <Donut data={tenantData} centerLabel="Tenants" emptyText="No tenants yet" />
            </ChartCard>
          </div>

          <Section id="tenants" className="mt-10" title="Tenants and leases"
            subtitle="Payment status for the current month">
            {leasesQ.isLoading ? (
              <div className="h-40 animate-pulse rounded-2xl bg-gray-200" />
            ) : leases.length === 0 ? (
              <EmptyBox icon={Users} title="No leases yet"
                text="Create a lease for a tenant on one of your properties. They will see it on their dashboard and can pay rent through M-Pesa.">
                <button className="btn-primary" onClick={() => setModal(true)}><PlusCircle size={16} /> Create your first lease</button>
                <Link to="/dashboard/landlord/add" className="btn-outline">Add a property</Link>
              </EmptyBox>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter tenants">
                  {[['all', 'All'], ['due', 'Rent due'], ['paid', 'Paid up']].map(([k, l]) => (
                    <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                        filter === k ? 'border-navy bg-navy text-accent' : 'border-gray-200 bg-white text-gray-600 hover:border-navy'}`}>
                      {l} <span className="opacity-60">{counts[k]}</span>
                    </button>
                  ))}
                </div>
                <div className="card overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-4 py-3">Property</th><th className="px-4 py-3">Tenant</th>
                        <th className="px-4 py-3">Rent</th><th className="px-4 py-3">Paid</th>
                        <th className="px-4 py-3">Due</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Lease</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {shown.map((l) => {
                        const st = STATE[payState(l)]
                        return (
                          <tr key={l.lease_id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium text-gray-900">
                              <Link to={`/property/${l.property_id}`} className="hover:underline">{l.property_title}</Link>
                            </td>
                            <td className="px-4 py-3">{l.tenant_name}</td>
                            <td className="px-4 py-3">{kes(l.rent_amount)}</td>
                            <td className="px-4 py-3 text-green-700">{kes(l.paid_this_period)}</td>
                            <td className={`px-4 py-3 ${l.outstanding_this_period > 0 ? 'font-semibold text-red-600' : 'text-gray-400'}`}>{kes(l.outstanding_this_period)}</td>
                            <td className="px-4 py-3"><Pill tone={st.tone}>{st.label}</Pill></td>
                            <td className="px-4 py-3"><Pill tone={l.status === 'active' ? 'green' : 'gray'}>{l.status}</Pill></td>
                          </tr>
                        )
                      })}
                      {shown.length === 0 && (
                        <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400"><Search size={20} className="mx-auto mb-1" />No leases in this view</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Section>

          <p className="mt-8 text-xs text-gray-400">
            You see leases where you are the landlord of record. Maintenance requests and tenant messaging are not part of NATIIR yet.
          </p>
        </>
      )}

      {modal && <LeaseModal onClose={() => setModal(false)} />}
    </DashLayout>
  )
}