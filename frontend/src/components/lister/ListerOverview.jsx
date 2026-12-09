import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2, CheckCircle2, Clock, MessageSquare, CalendarCheck, Wallet, Camera, PlusCircle,
  AlertTriangle, XCircle, PartyPopper,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import {
  useListings, useReceivedEnquiries, useReceivedViewings, useLandlordLeases,
} from '../../hooks/useListerData'
import {
  enquirySeries, enquiriesByProperty, listingsByStatus, listingsByCategory,
  viewingsByStatus, upcomingViewings, kes,
} from '../../utils/listerStats'
import ListerLayout from './ListerLayout'
import { ChartCard, Donut, TrendArea, HBars, StackedBars, Empty } from './charts'
import ListingsPanel from '../ListingsPanel'
import InboxPanel from '../InboxPanel'

const tones = {
  navy: 'bg-navy text-accent',
  green: 'bg-green-100 text-green-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  blue: 'bg-blue-100 text-blue-700',
  red: 'bg-red-100 text-red-700',
}

function Kpi({ icon: Icon, label, value, tone = 'navy', to, hint }) {
  const body = (
    <div className="card flex items-center gap-4 p-5 transition hover:shadow-md">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={22} /></span>
      <div className="min-w-0">
        <p className="truncate text-2xl font-extrabold text-navy">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
        {hint && <p className="text-[11px] text-gray-400">{hint}</p>}
      </div>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export default function ListerOverview({ title }) {
  const { user, hasRole } = useAuth()
  const showRent = Boolean(hasRole('landlord', 'owner'))

  const listingsQ = useListings()
  const enquiriesQ = useReceivedEnquiries()
  const viewingsQ = useReceivedViewings()
  const leasesQ = useLandlordLeases(showRent)

  const listings = listingsQ.data || []
  const enquiries = enquiriesQ.data || []
  const viewings = viewingsQ.data || []
  const leases = leasesQ.data || []

  const series = useMemo(() => enquirySeries(enquiries), [enquiries])
  const enquiries30 = series.reduce((s, d) => s + d.count, 0)
  const statusData = useMemo(() => listingsByStatus(listings), [listings])
  const categoryData = useMemo(() => listingsByCategory(listings), [listings])
  const byProperty = useMemo(() => enquiriesByProperty(enquiries), [enquiries])
  const viewingData = useMemo(() => viewingsByStatus(viewings), [viewings])
  const upcoming = useMemo(() => upcomingViewings(viewings), [viewings])

  const count = (s) => listings.filter((p) => p.status === s).length
  const published = count('published')
  const pending = count('pending_approval')
  const rejected = count('rejected')
  const noPhotos = listings.filter((p) => !(p.images && p.images.length))
  const pendingViewings = viewings.filter((v) => v.status === 'requested').length

  const rentRows = leases.map((l) => ({
    name: l.property_title || `Lease ${l.lease_id}`, paid: l.paid_this_period, outstanding: l.outstanding_this_period,
  }))
  const collected = leases.reduce((s, l) => s + l.paid_this_period, 0)
  const outstanding = leases.reduce((s, l) => s + l.outstanding_this_period, 0)
  const tenantsOwing = leases.filter((l) => l.status === 'active' && l.outstanding_this_period > 0).length
  const period = leases[0]?.period

  const loading = listingsQ.isLoading
  const dash = '—'
  const show = (v) => (loading ? dash : v)

  const attention = []
  if (pendingViewings > 0) attention.push({
    icon: CalendarCheck, tone: 'yellow', href: '#inbox', cta: 'Reply',
    text: `${plural(pendingViewings, 'viewing request')} waiting for your reply`,
  })
  if (noPhotos.length > 0) attention.push({
    icon: Camera, tone: 'blue', cta: 'Add photos',
    to: noPhotos.length === 1 ? `/dashboard/landlord/properties/${noPhotos[0].id}/media` : '/dashboard/landlord/properties',
    text: `${plural(noPhotos.length, 'listing')} without photos. Listings with photos get more enquiries.`,
  })
  if (rejected > 0) attention.push({
    icon: XCircle, tone: 'red', cta: 'Review', to: '/dashboard/landlord/properties?status=rejected',
    text: `${plural(rejected, 'listing')} not approved`,
  })
  if (showRent && tenantsOwing > 0) attention.push({
    icon: Wallet, tone: 'yellow', href: '#rent', cta: 'See rent',
    text: `${plural(tenantsOwing, 'tenant')} with rent still due this month`,
  })

  const firstName = (user?.full_name || '').split(' ')[0]

  return (
    <ListerLayout
      title={title}
      subtitle={firstName ? `Welcome back, ${firstName}. Here is how your listings are doing.` : 'Here is how your listings are doing.'}
      actions={<Link to="/dashboard/landlord/add" className="btn-primary"><PlusCircle size={18} /> Add property</Link>}
    >
      {/* ---------- KPIs ---------- */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Kpi icon={Building2} label="Total listings" value={show(listings.length)} to="/dashboard/landlord/properties" />
        <Kpi icon={CheckCircle2} tone="green" label="Published" value={show(published)} to="/dashboard/landlord/properties?status=published" />
        <Kpi icon={Clock} tone="yellow" label="Pending approval" value={show(pending)} to="/dashboard/landlord/properties?status=pending_approval" />
        <Kpi icon={MessageSquare} tone="blue" label="Enquiries, last 30 days" value={enquiriesQ.isLoading ? dash : enquiries30} />
        <Kpi icon={CalendarCheck} tone="yellow" label="Viewing requests to answer" value={viewingsQ.isLoading ? dash : pendingViewings} />
        {showRent ? (
          <Kpi icon={Wallet} tone={outstanding > 0 ? 'red' : 'green'} label="Rent still due this month"
            value={leasesQ.isLoading ? dash : kes(outstanding)} hint={leases.length ? `${kes(collected)} collected` : undefined} />
        ) : (
          <Kpi icon={Camera} tone="blue" label="Listings without photos" value={show(noPhotos.length)} />
        )}
      </div>

      {/* ---------- Needs attention ---------- */}
      {!loading && (
        <section className="card mt-6 p-5">
          <h2 className="flex items-center gap-2 font-bold text-navy">
            <AlertTriangle size={18} className="text-accent-dark" /> Needs your attention
          </h2>
          {attention.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-gray-500">
              <PartyPopper size={16} className="text-green-600" /> You are all caught up.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100">
              {attention.map((a) => {
                const Cta = a.to ? Link : 'a'
                const props = a.to ? { to: a.to } : { href: a.href }
                return (
                  <li key={a.text} className="flex items-center gap-3 py-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tones[a.tone]}`}><a.icon size={17} /></span>
                    <p className="min-w-0 flex-1 text-sm text-gray-700">{a.text}</p>
                    <Cta {...props} className="shrink-0 text-sm font-semibold text-navy hover:text-accent-dark">{a.cta} →</Cta>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      {/* ---------- Charts ---------- */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Enquiries, last 30 days"
          subtitle="Based on your most recent 100 enquiries" loading={enquiriesQ.isLoading}>
          <TrendArea data={series} emptyText="No enquiries in the last 30 days" />
        </ChartCard>
        <ChartCard title="Listings by status" loading={listingsQ.isLoading}>
          <Donut data={statusData} centerLabel="Listings" emptyText="Add a property to see this chart" />
        </ChartCard>

        <ChartCard title="Viewing requests" subtitle="From your most recent 100" loading={viewingsQ.isLoading}>
          <Donut data={viewingData} centerLabel="Viewings" emptyText="No viewing requests yet" />
        </ChartCard>
        <ChartCard title="Most enquired properties" loading={enquiriesQ.isLoading}>
          <HBars data={byProperty} color="#0B1F3A" unit="Enquiries" emptyText="No enquiries yet" />
        </ChartCard>
        <ChartCard title="Listings by category" loading={listingsQ.isLoading}>
          <HBars data={categoryData} color="#F5B301" unit="Listings" emptyText="Add a property to see this chart" />
        </ChartCard>

        {showRent && !leasesQ.isError && (
          <ChartCard className="lg:col-span-2" title={`Rent this month${period ? ` (${period})` : ''}`}
            subtitle={leases.length ? `${kes(collected)} collected, ${kes(outstanding)} still due` : undefined}
            loading={leasesQ.isLoading}>
            <div id="rent" className="scroll-mt-24" />
            <StackedBars data={rentRows} emptyText="No leases yet. Rent tracking starts once a lease is created for your tenant." />
          </ChartCard>
        )}

        <ChartCard className={showRent && !leasesQ.isError ? '' : 'lg:col-span-3'} title="Upcoming viewings"
          subtitle="Requested and confirmed, shown in your local time" loading={viewingsQ.isLoading}>
          {upcoming.length === 0 ? <Empty text="No upcoming viewings" /> : (
            <ul className="divide-y divide-gray-100">
              {upcoming.map((v) => (
                <li key={v.id} className="flex items-start gap-3 py-3 text-sm">
                  <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${v.status === 'confirmed' ? 'bg-blue-500' : 'bg-accent'}`} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">{v.property_title}</p>
                    <p className="text-gray-500">
                      {v.when.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      {' · '}{v.requester_name}{' · '}<span className="capitalize">{v.status}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>

      {/* ---------- Inbox and listings ---------- */}
      <section id="inbox" className="mt-10 scroll-mt-24">
        <h2 className="text-xl font-bold text-navy">Inbox</h2>
        <p className="text-sm text-gray-500">Enquiries and viewing requests from people interested in your listings.</p>
        <InboxPanel />
      </section>

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold text-navy">Latest listings</h2>
          <Link to="/dashboard/landlord/properties" className="text-sm font-semibold text-navy hover:text-accent-dark">View all →</Link>
        </div>
        <ListingsPanel limit={5} />
      </section>
    </ListerLayout>
  )
}