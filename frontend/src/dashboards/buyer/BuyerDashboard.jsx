import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  Heart, MessageSquare, CalendarCheck, Search, Check, Circle, Home as HomeIcon, Map as MapIcon,
  ArrowRight, XCircle,
} from 'lucide-react'
import client from '../../api/client'
import { useAuth } from '../../contexts/AuthContext'
import { useSaved } from '../../hooks/useSaved'
import { useMyEnquiries, useMyViewings, useSavedProperties } from '../../hooks/useDashData'
import { enquirySeries, viewingsByStatus, parseUtc } from '../../utils/listerStats'
import { errorText } from '../../utils/errors'
import DashLayout from '../../components/dash/DashLayout'
import { Kpi, Section, EmptyBox, Pill } from '../../components/dash/ui'
import { ChartCard, Donut, TrendArea } from '../../components/lister/charts'
import PropertyCard from '../../components/PropertyCard'

const fmtWhen = (d) => d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function BuyerDashboard() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const { ids } = useSaved()
  const enqQ = useMyEnquiries()
  const vwQ = useMyViewings()
  const recentIds = useMemo(() => [...ids].reverse().slice(0, 4), [ids])
  const saved = useSavedProperties(recentIds).filter((s) => s.data)

  const picks = useQuery({
    queryKey: ['buyer-picks'],
    queryFn: () => client.get('/properties', {
      params: { listing_type: 'sale', page_size: 4, sort: 'newest' },
    }).then((r) => r.data),
  })

  const enquiries = enqQ.data || []
  const viewings = vwQ.data || []

  const upcoming = useMemo(() => viewings
    .filter((v) => v.status === 'requested' || v.status === 'confirmed')
    .map((v) => ({ ...v, when: parseUtc(v.scheduled_at) }))
    .filter((v) => v.when && v.when.getTime() >= Date.now())
    .sort((a, b) => a.when - b.when), [viewings])

  const series = useMemo(() => enquirySeries(enquiries), [enquiries])
  const viewingData = useMemo(() => viewingsByStatus(viewings), [viewings])

  const cancel = useMutation({
    mutationFn: (id) => client.post(`/viewings/${id}/status`, { status: 'cancelled' }),
    onSuccess: () => { toast.success('Viewing cancelled'); qc.invalidateQueries({ queryKey: ['my-viewings'] }) },
    onError: (e) => toast.error(errorText(e)),
  })

  const steps = [
    ['Search and save properties you like', ids.length > 0, '/properties', 'Browse'],
    ['Send an enquiry to an owner or agent', enquiries.length > 0, '/properties', 'Find a listing'],
    ['Book a viewing', viewings.length > 0, '/properties', 'Find a listing'],
  ]
  const doneSteps = steps.filter(([, ok]) => ok).length
  const firstName = (user?.full_name || '').split(' ')[0]

  return (
    <DashLayout
      variant="buyer"
      title="Buyer dashboard"
      subtitle={firstName ? `Welcome back, ${firstName}. Your search, enquiries and viewings in one place.` : 'Your search, enquiries and viewings in one place.'}
      actions={<Link to="/buy" className="btn-primary"><Search size={18} /> Find a property</Link>}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={Heart} tone="red" label="Saved properties" value={ids.length} to="/saved" />
        <Kpi icon={MessageSquare} tone="blue" label="Enquiries sent" value={enqQ.isLoading ? '—' : enquiries.length} />
        <Kpi icon={CalendarCheck} tone="yellow" label="Upcoming viewings" value={vwQ.isLoading ? '—' : upcoming.length} />
        <Kpi icon={HomeIcon} label="Viewings booked in total" value={vwQ.isLoading ? '—' : viewings.length} />
      </div>

      {/* ---------- Getting started ---------- */}
      {doneSteps < steps.length && (
        <section className="card mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-navy">Your buying journey</h2>
            <span className="text-xs text-gray-500">{doneSteps} of {steps.length} done</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(doneSteps / steps.length) * 100}%` }} />
          </div>
          <ul className="mt-4 divide-y divide-gray-100">
            {steps.map(([label, ok, to, cta]) => (
              <li key={label} className="flex items-center gap-3 py-3 text-sm">
                {ok ? <Check size={18} className="text-green-600" /> : <Circle size={18} className="text-gray-300" />}
                <span className={`flex-1 ${ok ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{label}</span>
                {!ok && <Link to={to} className="font-semibold text-navy hover:text-accent-dark">{cta} →</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Charts ---------- */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Enquiries you sent, last 30 days" loading={enqQ.isLoading}>
          <TrendArea data={series} emptyText="You have not sent any enquiries in the last 30 days" />
        </ChartCard>
        <ChartCard title="Your viewings" loading={vwQ.isLoading}>
          <Donut data={viewingData} centerLabel="Viewings" emptyText="No viewings yet" />
        </ChartCard>
      </div>

      {/* ---------- Upcoming viewings ---------- */}
      <Section id="viewings" className="mt-10" title="Upcoming viewings" subtitle="Times are shown in your local time">
        {upcoming.length === 0 ? (
          <EmptyBox icon={CalendarCheck} title="No upcoming viewings" text="Open a listing and use Request a viewing to book a time.">
            <Link to="/properties" className="btn-primary">Browse properties</Link>
          </EmptyBox>
        ) : (
          <ul className="card divide-y divide-gray-100">
            {upcoming.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <div className="min-w-0 flex-1">
                  <Link to={`/property/${v.property_id}`} className="font-semibold text-navy hover:underline">{v.property_title}</Link>
                  <p className="text-gray-500">{fmtWhen(v.when)}</p>
                </div>
                <Pill tone={v.status === 'confirmed' ? 'blue' : 'yellow'}>{v.status}</Pill>
                <button disabled={cancel.isPending}
                  onClick={() => window.confirm('Cancel this viewing?') && cancel.mutate(v.id)}
                  className="flex items-center gap-1 text-sm font-medium text-red-600 hover:underline disabled:opacity-50">
                  <XCircle size={15} /> Cancel
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* ---------- Saved ---------- */}
      <Section id="saved" className="mt-10" title="Recently saved"
        action={ids.length > 0 && <Link to="/saved" className="text-sm font-semibold text-navy hover:text-accent-dark">View all {ids.length} →</Link>}>
        {saved.length === 0 ? (
          <EmptyBox icon={Heart} title="Nothing saved yet" text="Tap the heart on any listing to keep it here.">
            <Link to="/buy" className="btn-primary">Properties for sale</Link>
            <Link to="/map" className="btn-outline"><MapIcon size={16} /> Search on the map</Link>
          </EmptyBox>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {saved.map((s) => <PropertyCard key={s.id} property={s.data} />)}
          </div>
        )}
      </Section>

      {/* ---------- Enquiries ---------- */}
      <Section id="enquiries" className="mt-10" title="Your recent enquiries">
        {enquiries.length === 0 ? (
          <EmptyBox icon={MessageSquare} title="No enquiries yet" text="Messages you send to owners and agents appear here." />
        ) : (
          <ul className="card divide-y divide-gray-100">
            {enquiries.slice(0, 5).map((e) => (
              <li key={e.id} className="p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/property/${e.property_id}`} className="font-semibold text-navy hover:underline">{e.property_title}</Link>
                  <span className="text-xs text-gray-400">{parseUtc(e.created_at)?.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-gray-600">{e.message}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* ---------- Picks ---------- */}
      {picks.data?.length > 0 && (
        <Section className="mt-10" title="New on the market" subtitle="The latest properties for sale"
          action={<Link to="/buy" className="flex items-center gap-1 text-sm font-semibold text-navy hover:text-accent-dark">See all <ArrowRight size={15} /></Link>}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {picks.data.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        </Section>
      )}
    </DashLayout>
  )
}