import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Wallet, CheckCircle2, KeyRound, CalendarCheck, Receipt, Smartphone, Home as HomeIcon,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import {
  useTenantLeases, usePayments, useMyViewings, useMyEnquiries,
} from '../../hooks/useDashData'
import { kes, parseUtc } from '../../utils/listerStats'
import { paymentsByMonth, sum } from '../../utils/dashStats'
import DashLayout from '../../components/dash/DashLayout'
import { Kpi, Section, EmptyBox, Pill } from '../../components/dash/ui'
import { ChartCard } from '../../components/lister/charts'
import Columns from '../../components/dash/Columns'
import PayRentModal from '../../components/dash/PayRentModal'

const payTone = { success: 'green', failed: 'red', initiated: 'yellow' }
const fmtDate = (s) => parseUtc(s)?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) || '—'

export default function TenantDashboard() {
  const { user } = useAuth()
  const leasesQ = useTenantLeases()
  const paymentsQ = usePayments()
  const viewingsQ = useMyViewings()
  const enquiriesQ = useMyEnquiries()
  const [payId, setPayId] = useState(null)

  const leases = leasesQ.data || []
  const payments = paymentsQ.data || []
  const viewings = viewingsQ.data || []
  const enquiries = enquiriesQ.data || []

  const active = leases.filter((l) => l.status === 'active')
  const dueNow = sum(active, (l) => l.outstanding_this_period)
  const paidNow = sum(active, (l) => Math.min(l.paid_this_period, l.rent_amount))
  const period = leases[0]?.period

  const monthly = useMemo(() => paymentsByMonth(payments), [payments])
  const upcoming = useMemo(() => viewings
    .filter((v) => v.status === 'requested' || v.status === 'confirmed')
    .map((v) => ({ ...v, when: parseUtc(v.scheduled_at) }))
    .filter((v) => v.when && v.when.getTime() >= Date.now())
    .sort((a, b) => a.when - b.when)
    .slice(0, 4), [viewings])

  const payLease = leases.find((l) => l.lease_id === payId)
  const firstName = (user?.full_name || '').split(' ')[0]

  return (
    <DashLayout
      variant="tenant"
      title="Tenant dashboard"
      subtitle={firstName ? `Welcome back, ${firstName}. Your lease, rent and viewings in one place.` : 'Your lease, rent and viewings in one place.'}
      actions={<Link to="/rent" className="btn-primary"><KeyRound size={18} /> Find a rental</Link>}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={Wallet} tone={dueNow > 0 ? 'red' : 'green'} label={`Rent due${period ? ` for ${period}` : ' this month'}`}
          value={leasesQ.isLoading ? '—' : kes(dueNow)} />
        <Kpi icon={CheckCircle2} tone="green" label="Paid this month" value={leasesQ.isLoading ? '—' : kes(paidNow)} />
        <Kpi icon={HomeIcon} label="Active leases" value={leasesQ.isLoading ? '—' : active.length} />
        <Kpi icon={CalendarCheck} tone="yellow" label="Upcoming viewings" value={viewingsQ.isLoading ? '—' : upcoming.length} />
      </div>

      {/* ---------- Leases ---------- */}
      <Section id="lease" className="mt-8" title="My lease and rent" subtitle="Pay with M-Pesa straight from your phone">
        {leasesQ.isLoading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-gray-200" />
        ) : leases.length === 0 ? (
          <EmptyBox icon={HomeIcon} title="No lease yet"
            text={`Your landlord or manager creates your lease using the email address of your NATIIR account (${user?.email}). It appears here as soon as they do.`}>
            <Link to="/rent" className="btn-primary">Find a rental</Link>
            <Link to="/contact" className="btn-outline">Need help?</Link>
          </EmptyBox>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {leases.map((l) => {
              const pct = l.rent_amount > 0 ? Math.min(100, (l.paid_this_period / l.rent_amount) * 100) : 0
              const settled = l.outstanding_this_period <= 0
              return (
                <article key={l.lease_id} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/property/${l.property_id}`} className="line-clamp-1 font-bold text-navy hover:underline">{l.property_title}</Link>
                      <p className="mt-0.5 text-sm text-gray-500">Rent {kes(l.rent_amount)} per month · since {fmtDate(l.start_date)}</p>
                    </div>
                    <Pill tone={l.status === 'active' ? 'green' : 'gray'}>{l.status}</Pill>
                  </div>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{l.period}</span>
                      <span>{kes(l.paid_this_period)} of {kes(l.rent_amount)}</span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-gray-100">
                      <div className={`h-full rounded-full transition-all ${settled ? 'bg-green-500' : 'bg-accent'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  {settled ? (
                    <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-green-700"><CheckCircle2 size={16} /> Paid in full for {l.period}</p>
                  ) : (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm">Still due <span className="font-bold text-red-600">{kes(l.outstanding_this_period)}</span></p>
                      {l.status === 'active' && (
                        <button className="btn-primary text-sm" onClick={() => setPayId(l.lease_id)}>
                          <Smartphone size={16} /> Pay rent
                        </button>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </Section>

      {/* ---------- Payments ---------- */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <ChartCard className="lg:col-span-1" title="Rent you paid" subtitle="Confirmed M-Pesa payments, last 6 months" loading={paymentsQ.isLoading}>
          <Columns data={monthly} money color="#16a34a" unit="Paid" emptyText="No rent payments yet" />
        </ChartCard>

        <section className="card p-5 lg:col-span-2" id="payments">
          <h2 className="flex items-center gap-2 font-bold text-navy"><Receipt size={18} /> Payment history</h2>
          {paymentsQ.isLoading ? (
            <div className="mt-4 h-40 animate-pulse rounded-lg bg-gray-100" />
          ) : payments.length === 0 ? (
            <p className="mt-4 rounded-lg bg-gray-50 p-8 text-center text-sm text-gray-400">Your payments and receipts will appear here.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-gray-500">
                  <tr><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">For</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Receipt</th><th className="py-2">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {payments.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 text-gray-500">{fmtDate(p.created_at)}</td>
                      <td className="py-2.5 pr-4 capitalize">{p.purpose}</td>
                      <td className="py-2.5 pr-4 font-medium">{kes(p.amount)}</td>
                      <td className="py-2.5 pr-4 text-gray-500">{p.receipt || '—'}</td>
                      <td className="py-2.5"><Pill tone={payTone[p.status] || 'gray'}>{p.status}</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* ---------- Viewings and enquiries ---------- */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Section id="viewings" title="Upcoming viewings">
          {upcoming.length === 0 ? (
            <EmptyBox icon={CalendarCheck} title="No upcoming viewings" text="Looking for somewhere new? Request a viewing from any listing." />
          ) : (
            <ul className="card divide-y divide-gray-100">
              {upcoming.map((v) => (
                <li key={v.id} className="flex items-center gap-3 p-4 text-sm">
                  <div className="min-w-0 flex-1">
                    <Link to={`/property/${v.property_id}`} className="font-semibold text-navy hover:underline">{v.property_title}</Link>
                    <p className="text-gray-500">{v.when.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  <Pill tone={v.status === 'confirmed' ? 'blue' : 'yellow'}>{v.status}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="enquiries" title="Recent enquiries">
          {enquiries.length === 0 ? (
            <EmptyBox title="No enquiries yet" text="Messages you send about rentals appear here." />
          ) : (
            <ul className="card divide-y divide-gray-100">
              {enquiries.slice(0, 4).map((e) => (
                <li key={e.id} className="p-4 text-sm">
                  <Link to={`/property/${e.property_id}`} className="font-semibold text-navy hover:underline">{e.property_title}</Link>
                  <p className="mt-1 line-clamp-2 text-gray-600">{e.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {payLease && <PayRentModal lease={payLease} onClose={() => setPayId(null)} />}
    </DashLayout>
  )
}