import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Building2, Home as HomeIcon, BedDouble, Trees, Briefcase, Warehouse, Store, Landmark, Sprout,
  MapPin, ShieldCheck, BadgeCheck, Wallet, ArrowRight, ListPlus, UserPlus, LayoutDashboard,
  Search, CalendarCheck, KeyRound, Map as MapIcon, Check,
} from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { dashboardPath } from '../utils/dashboardPath'
import SearchBar from '../components/SearchBar'
import PropertyCard from '../components/PropertyCard'

const categories = [
  ['apartment', 'Apartments', Building2],
  ['house', 'Houses', HomeIcon],
  ['bedsitter', 'Bedsitters', BedDouble],
  ['residential_land', 'Residential land', Trees],
  ['commercial_land', 'Commercial land', Landmark],
  ['agricultural_land', 'Agricultural land', Sprout],
  ['office', 'Offices', Briefcase],
  ['shop', 'Shops', Store],
  ['warehouse', 'Warehouses', Warehouse],
]

const tabs = [['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']]

const quickLinks = [
  ['/rent?max_price=20000', 'Rent under KSh 20,000'],
  ['/rent?category=apartment', 'Apartments to rent'],
  ['/properties?category=bedsitter', 'Bedsitters'],
  ['/properties?category=agricultural_land', 'Agricultural land'],
]

const trust = ['Every listing reviewed', 'Contact owners directly', 'Pay rent with M-Pesa']

const steps = [
  [Search, 'Search and filter', 'Browse by keyword, county, category and price, or explore listings on the map.'],
  [CalendarCheck, 'Enquire or book a viewing', 'Message the owner directly and request a viewing time that suits you.'],
  [KeyRound, 'Move in with confidence', 'Tenants can pay rent through M-Pesa and keep a record of every payment.'],
]

const pillars = [
  [ShieldCheck, 'Reviewed listings', 'Every listing is checked by our team before it appears on the marketplace.'],
  [BadgeCheck, 'Verified professionals', 'Agents, agencies and landlords can apply for identity and business verification.'],
  [Wallet, 'Rent payments, recorded', 'Pay rent from your phone, and every payment is saved with a receipt.'],
]

const ownerBenefits = [
  'Add photos, a video and an exact map pin',
  'Receive enquiries and viewing requests in one inbox',
  'Record tenants and rent payments, and print receipts',
  'Reviewed by our team before it goes live',
]

const titleCase = (s) => String(s).replace(/\b\w/g, (c) => c.toUpperCase())

function CountUp({ value }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const to = Number(value) || 0
    if (!to) { setN(0); return undefined }
    const start = performance.now()
    let raf
    const tick = (t) => {
      const p = Math.min((t - start) / 800, 1)
      setN(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return n.toLocaleString()
}

function SectionHeader({ eyebrow, title, subtitle, to, linkLabel = 'View all' }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-widest text-accent-dark">{eyebrow}</p>}
        <h2 className="text-2xl font-extrabold tracking-tight text-navy md:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-navy hover:text-accent-dark sm:flex">
          {linkLabel} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

function CardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="h-52 animate-pulse bg-gray-200" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-1/2 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-gray-200" />
      </div>
    </div>
  )
}

export default function Home() {
  const { user, hasRole } = useAuth()
  const [mode, setMode] = useState('')

  const stats = useQuery({
    queryKey: ['home-stats'],
    queryFn: () => client.get('/properties/stats').then((r) => r.data),
    staleTime: 60_000,
  })
  const featured = useQuery({
    queryKey: ['home-featured'],
    queryFn: () => client.get('/properties', { params: { page_size: 4, featured: true } }).then((r) => r.data),
  })
  const latest = useQuery({
    queryKey: ['home-latest', mode],
    queryFn: () => client.get('/properties', {
      params: { page_size: 8, sort: 'newest', ...(mode ? { listing_type: mode } : {}) },
    }).then((r) => r.data),
  })

  const s = stats.data
  const towns = s?.top_towns || []
  const canList = !!user && ['landlord', 'owner', 'agent', 'agency', 'developer'].some((r) => hasRole(r))
  const cta = canList
    ? { to: '/dashboard/landlord/add', label: 'List your property', Icon: ListPlus }
    : user
      ? { to: dashboardPath(user), label: 'Go to your dashboard', Icon: LayoutDashboard }
      : { to: '/register', label: 'Create a free account', Icon: UserPlus }
  const viewAll = mode === 'sale' ? '/buy' : mode === 'rent' ? '/rent' : '/properties'

  const statItems = [
    ['Active listings', s?.total, Building2],
    ['For sale', s?.for_sale, HomeIcon],
    ['For rent', s?.for_rent, KeyRound],
    ['Towns covered', s?.locations, MapPin],
  ]

  const intents = [
    { to: '/buy', Icon: HomeIcon, title: 'Buy a property', text: 'Homes, land and commercial property for sale across Kenya.', label: 'Browse for sale' },
    { to: '/rent', Icon: KeyRound, title: 'Rent a place', text: 'Apartments, bedsitters, offices and shops to rent.', label: 'Browse rentals' },
    { to: cta.to, Icon: cta.Icon, title: canList ? 'List a property' : 'Own or manage property?', text: 'Reach buyers and tenants, and manage enquiries and rent in one place.', label: cta.label },
  ]

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="hero-bg relative overflow-hidden text-white">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />

        <div className="relative mx-auto max-w-7xl px-4 pb-32 pt-16 md:pb-36 md:pt-24">
          <div className="fade-up mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Kenya property marketplace
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight md:text-6xl">
              Find your next <span className="text-accent">home, office or plot</span> in Kenya
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-white/70 md:text-lg">
              Browse reviewed listings for sale and rent, contact owners and agents directly, and pay rent with M-Pesa.
            </p>
          </div>

          <div className="fade-up mx-auto mt-10 max-w-6xl" style={{ animationDelay: '0.1s' }}>
            <SearchBar />
          </div>

          <div className="fade-up mt-6 flex flex-wrap items-center justify-center gap-2" style={{ animationDelay: '0.2s' }}>
            <span className="text-sm text-white/60">Popular:</span>
            {quickLinks.map(([to, label]) => (
              <Link key={to} to={to}
                className="rounded-full border border-white/20 px-3.5 py-1 text-sm text-white/90 transition hover:border-accent hover:text-accent">
                {label}
              </Link>
            ))}
            <Link to="/map"
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/60 px-3.5 py-1 text-sm font-semibold text-accent transition hover:bg-accent hover:text-navy">
              <MapIcon size={14} /> Search on the map
            </Link>
          </div>

          <ul className="fade-up mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-white/70" style={{ animationDelay: '0.3s' }}>
            {trust.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-navy"><Check size={12} strokeWidth={3} /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Live stats ---------- */}
      <section className="relative z-10 mx-auto -mt-14 max-w-5xl px-4">
        <div className="card grid grid-cols-2 gap-px overflow-hidden bg-gray-100 shadow-xl md:grid-cols-4">
          {statItems.map(([label, value, Icon]) => (
            <div key={label} className="flex items-center gap-3 bg-white p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-accent">
                <Icon size={20} />
              </span>
              <div>
                <p className="text-2xl font-extrabold text-navy">{s ? <CountUp value={value} /> : '—'}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- What would you like to do ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="grid gap-5 md:grid-cols-3">
          {intents.map(({ to, Icon, title, text, label }, i) => (
            <Link key={title} to={to}
              className={`group relative overflow-hidden rounded-2xl border p-6 transition hover:-translate-y-1 hover:shadow-xl ${
                i === 2 ? 'border-navy bg-navy text-white' : 'border-gray-100 bg-white'}`}>
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${i === 2 ? 'bg-accent text-navy' : 'bg-navy text-accent'}`}>
                <Icon size={22} />
              </span>
              <h3 className={`mt-4 text-lg font-bold ${i === 2 ? 'text-white' : 'text-navy'}`}>{title}</h3>
              <p className={`mt-1 text-sm ${i === 2 ? 'text-white/70' : 'text-gray-600'}`}>{text}</p>
              <span className={`mt-4 inline-flex items-center gap-1 text-sm font-semibold ${i === 2 ? 'text-accent' : 'text-navy'}`}>
                {label} <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader eyebrow="Explore" title="Browse by category" subtitle="Start with the kind of property you need" to="/properties" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {categories.map(([val, label, Icon]) => {
            const count = s?.categories?.[val] ?? 0
            return (
              <Link key={val} to={`/properties?category=${val}`}
                className="group card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-lg">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy/5 text-navy transition group-hover:bg-navy group-hover:text-accent">
                  <Icon size={22} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-navy">{label}</span>
                  <span className="block text-xs text-gray-500">
                    {count > 0 ? `${count} listing${count === 1 ? '' : 's'}` : 'No listings yet'}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ---------- Featured (only when listings are marked featured) ---------- */}
      {featured.data?.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16">
          <SectionHeader eyebrow="Hand-picked" title="Featured properties" subtitle="Chosen by our team" to="/properties" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.data.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        </section>
      )}

      {/* ---------- Latest, with tabs ---------- */}
      <section className="mx-auto max-w-7xl px-4 pb-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-accent-dark">Just listed</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-navy md:text-3xl">Recently added</h2>
            <p className="mt-1 text-sm text-gray-500">The newest approved listings</p>
          </div>
          <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-gray-200" role="tablist" aria-label="Listing type">
            {tabs.map(([val, label]) => (
              <button key={label} role="tab" aria-selected={mode === val} onClick={() => setMode(val)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  mode === val ? 'bg-navy text-accent' : 'text-gray-600 hover:text-navy'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {latest.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : latest.data?.length ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {latest.data.map((p) => <PropertyCard key={p.id} property={p} />)}
            </div>
            <div className="mt-10 text-center">
              <Link to={viewAll} className="btn-outline">View all listings <ArrowRight size={16} /></Link>
            </div>
          </>
        ) : (
          <div className="card flex flex-col items-center px-6 py-14 text-center">
            <Building2 size={36} className="text-gray-300" />
            <p className="mt-4 font-semibold text-gray-900">
              {latest.isError ? 'Could not load listings right now' : 'No listings here yet'}
            </p>
            <p className="mt-1 max-w-md text-sm text-gray-500">
              {latest.isError ? 'Please try again in a moment.' : 'Approved listings appear here. Be the first to list a property.'}
            </p>
            <Link to={cta.to} className="btn-primary mt-6"><cta.Icon size={16} /> {cta.label}</Link>
          </div>
        )}
      </section>

      {/* ---------- Popular locations ---------- */}
      {towns.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16">
          <SectionHeader eyebrow="Where to look" title="Popular locations" subtitle="Where most listings are right now" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {towns.slice(0, 8).map((t) => (
              <Link key={t.town} to={`/properties?q=${encodeURIComponent(t.town)}`}
                className="group relative overflow-hidden rounded-2xl bg-navy p-5 text-white transition hover:-translate-y-1 hover:shadow-xl">
                <span className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-accent/15 transition group-hover:scale-125" aria-hidden="true" />
                <MapPin size={20} className="relative text-accent" />
                <p className="relative mt-6 truncate text-lg font-bold">{titleCase(t.town)}</p>
                <p className="relative text-sm text-white/60">{t.count} listing{t.count === 1 ? '' : 's'}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- How it works ---------- */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-accent-dark">Simple</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-navy md:text-3xl">How NATIIR works</h2>
            <p className="mt-2 text-gray-500">From the first search to the first rent payment, in three steps.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {steps.map(([Icon, title, text], i) => (
              <div key={title} className="relative rounded-2xl border border-gray-100 bg-cream p-6">
                <span className="absolute right-5 top-3 text-6xl font-extrabold text-navy/5">{i + 1}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-accent"><Icon size={22} /></span>
                <h3 className="mt-4 text-lg font-bold text-navy">{title}</h3>
                <p className="mt-2 text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Why NATIIR ---------- */}
      <section className="hero-bg relative overflow-hidden py-16 text-white">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-accent">Why NATIIR</p>
            <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Property you can trust</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {pillars.map(([Icon, title, text]) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-navy"><Icon size={22} /></span>
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-white/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- For owners and agents ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid items-center gap-8 rounded-3xl bg-accent p-8 md:p-12 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-navy/70">For owners, agents and developers</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-navy md:text-4xl">
              {canList ? 'Ready to reach more people?' : 'Own or manage property?'}
            </h2>
            <p className="mt-3 max-w-lg text-navy/80">
              List it on NATIIR, handle enquiries and viewings in one place, and keep a clear record of your tenants and rent.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={cta.to}
                className="inline-flex items-center gap-2 rounded-lg bg-navy px-6 py-3 font-semibold text-white transition hover:bg-navy-light">
                <cta.Icon size={18} /> {cta.label}
              </Link>
              <Link to="/about"
                className="inline-flex items-center gap-2 rounded-lg border border-navy/30 px-6 py-3 font-semibold text-navy transition hover:bg-navy/10">
                How it works
              </Link>
            </div>
          </div>

          <ul className="space-y-3">
            {ownerBenefits.map((b) => (
              <li key={b} className="flex items-start gap-3 rounded-xl bg-white/60 p-4 text-sm font-medium text-navy">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-accent">
                  <Check size={12} strokeWidth={3} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}