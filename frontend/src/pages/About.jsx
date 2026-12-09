import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Building2, Home as HomeIcon, KeyRound, MapPin, Search, MessageSquare, CalendarCheck, Heart,
  ShieldCheck, BadgeCheck, Wallet, Camera, LayoutDashboard, Users, Target, Eye, UserCheck,
  Briefcase, ClipboardList, HardHat, TrendingUp, ListPlus, UserPlus, ChevronDown, Mail, Map,
} from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { dashboardPath } from '../utils/dashboardPath'

const audiences = [
  [HomeIcon, 'Buyers', 'Search reviewed listings for sale, save favourites, ask questions and book viewings.'],
  [KeyRound, 'Tenants', 'Find a place to rent, request viewings, and pay rent with M-Pesa from your dashboard.'],
  [Building2, 'Landlords and owners', 'List properties with photos and video, receive enquiries and manage viewing requests.'],
  [UserCheck, 'Agents', 'Market properties for your clients and handle enquiries from one inbox.'],
  [Briefcase, 'Agencies', 'Publish and manage your agency listings and respond to leads in one place.'],
  [ClipboardList, 'Property managers', 'Find rentals and keep track of the properties you look after.'],
  [HardHat, 'Developers', 'Present new developments and units to buyers across Kenya.'],
  [TrendingUp, 'Investors', 'Compare properties and land by location, price and type.'],
]

const features = [
  [Search, 'Smart search', 'Filter by keyword, county, category, price and bedrooms, then sort by newest or price.'],
  [Map, 'Map discovery', 'See listings on a map and explore an area before you visit it.'],
  [Camera, 'Photos and video', 'Owners add up to ten photos and a video so you can see a property before you go.'],
  [MessageSquare, 'Direct enquiries', 'Message the owner or agent from the listing page and keep every reply in one place.'],
  [CalendarCheck, 'Viewing requests', 'Pick a time, and the owner can confirm, decline or complete the viewing.'],
  [Heart, 'Saved properties', 'Tap the heart to shortlist listings on your device. No account needed.'],
  [Wallet, 'M-Pesa rent payments', 'Tenants with an active lease pay rent from their phone and keep a record.'],
  [LayoutDashboard, 'Dashboards for every role', 'Each kind of user lands on a dashboard built for what they do.'],
]

const steps = [
  [UserPlus, 'Create an account', 'Choose how you use NATIIR: buy, rent, list, manage or invest. You can pick more than one role.'],
  [Search, 'Search or list', 'Browse the marketplace, or add a property with photos, video and location details.'],
  [ShieldCheck, 'Reviewed before it goes live', 'Our team checks every new listing, so what you see on the marketplace has been looked at.'],
  [MessageSquare, 'Connect and close', 'Enquire, book viewings, sign a lease with your landlord, and pay rent through the platform.'],
]

const trust = [
  [ShieldCheck, 'Every listing is reviewed', 'New listings and edited listings go to our team for approval before they are published.'],
  [BadgeCheck, 'Verification for professionals', 'Users, agents and agencies can apply for verification, which our team reviews by hand.'],
  [MapPin, 'Location privacy', 'The map on a listing shows an approximate area (about 1 km), not the exact pin.'],
  [Wallet, 'Recorded payments', 'Every M-Pesa payment is stored with its receipt and status, so there is always a trail.'],
]

const faqs = [
  ['How do I list a property?',
    'Create an account and choose Landlord / Owner, Agent, Agency or Developer. Then open your dashboard, select "Add a property", fill in the details and upload photos and an optional video. Our team reviews it before it appears on the marketplace.'],
  ['Why is my listing "pending approval"?',
    'Every new listing, and every edit to an existing one, is reviewed before it goes live. Adding photos or a video to a published listing also sends it back for a quick review.'],
  ['How do I pay rent?',
    'Your landlord adds your lease using the email address of your NATIIR account. Once it is active, open your tenant dashboard and choose "Pay rent with M-Pesa". You will get a prompt on your phone.'],
  ['Do I need an account to save properties?',
    'No. Saved properties are kept on the device you are using. To get alerts, enquire or book a viewing, you will need to sign in.'],
  ['Is the exact address of a property shown?',
    'The listing page shows an approximate location to protect owners. Exact details are shared when you enquire or arrange a viewing.'],
  ['How do I get in touch with NATIIR?',
    'Use the Contact page and tell us what you need. For anything about a specific property, enquire from the listing page so the owner gets your message directly.'],
]

function Faq({ q, a, open, onToggle, id }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <h3>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-navy">
          {q}
          <ChevronDown size={20} className={`shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </h3>
      <div id={id} role="region" hidden={!open} className="px-5 pb-5 text-sm leading-relaxed text-gray-600">{a}</div>
    </div>
  )
}

export default function About() {
  const { user } = useAuth()
  const [openFaq, setOpenFaq] = useState(0)

  useEffect(() => { document.title = 'About NATIIR' }, [])

  const stats = useQuery({
    queryKey: ['home-stats'],
    queryFn: () => client.get('/properties/stats').then((r) => r.data),
    staleTime: 60_000,
  })
  const s = stats.data

  const cta = user
    ? { to: dashboardPath(user) === '/' ? '/properties' : dashboardPath(user), label: user ? 'Go to your dashboard' : '', Icon: LayoutDashboard }
    : { to: '/register', label: 'Create a free account', Icon: UserPlus }

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center md:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> About NATIIR
          </span>
          <h1 className="fade-up mt-5 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            One trusted place for the <span className="text-accent">whole property journey</span>
          </h1>
          <p className="fade-up mx-auto mt-5 max-w-2xl text-base text-white/70 md:text-lg" style={{ animationDelay: '0.1s' }}>
            NATIIR is Kenya's real estate platform, connecting buyers, sellers, tenants, landlords, agents,
            agencies, developers and investors. From discovery to payments, and from verification to managing
            your portfolio, the whole journey happens online.
          </p>
          <div className="fade-up mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: '0.2s' }}>
            <Link to="/properties" className="btn-primary px-6 py-3"><Search size={18} /> Browse properties</Link>
            <Link to={cta.to} className="btn-light px-6 py-3"><cta.Icon size={18} /> {cta.label}</Link>
          </div>
        </div>
      </section>

      {/* ---------- Live numbers ---------- */}
      {s && (
        <section className="relative z-10 mx-auto -mt-10 max-w-5xl px-4">
          <div className="card grid grid-cols-2 gap-px overflow-hidden bg-gray-100 shadow-xl md:grid-cols-4">
            {[
              ['Active listings', s.total, Building2],
              ['For sale', s.for_sale, HomeIcon],
              ['For rent', s.for_rent, KeyRound],
              ['Towns covered', s.locations, MapPin],
            ].map(([label, value, Icon]) => (
              <div key={label} className="flex items-center gap-3 bg-white p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-accent"><Icon size={20} /></span>
                <div>
                  <p className="text-2xl font-extrabold text-navy">{Number(value || 0).toLocaleString()}</p>
                  <p className="text-xs text-gray-500">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Mission and vision ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-accent"><Target size={22} /></span>
            <h2 className="mt-4 text-2xl font-bold text-navy">Our mission</h2>
            <p className="mt-3 leading-relaxed text-gray-600">
              To make finding, listing, renting and managing property in Kenya simple, transparent and safe,
              by bringing everyone involved onto one platform and putting the paperwork, the messages and the
              payments in one place.
            </p>
          </div>
          <div className="card p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-accent"><Eye size={22} /></span>
            <h2 className="mt-4 text-2xl font-bold text-navy">Our vision</h2>
            <p className="mt-3 leading-relaxed text-gray-600">
              A property market where listings can be trusted, owners and professionals are accountable, and
              moving into a new home or business space feels straightforward from the first search to the
              first rent payment.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Who it is for ---------- */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-navy md:text-3xl">Built for everyone in property</h2>
            <p className="mt-2 text-gray-500">Pick one role or several. Each one gets its own dashboard.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {audiences.map(([Icon, title, text]) => (
              <div key={title} className="rounded-2xl border border-gray-100 bg-cream p-5 transition hover:-translate-y-1 hover:shadow-lg">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-accent"><Icon size={20} /></span>
                <h3 className="mt-4 font-bold text-navy">{title}</h3>
                <p className="mt-1.5 text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- What you can do ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-navy md:text-3xl">What you can do on NATIIR</h2>
          <p className="mt-2 text-gray-500">The tools behind the marketplace.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(([Icon, title, text]) => (
            <div key={title} className="card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy/5 text-navy"><Icon size={20} /></span>
              <h3 className="mt-3 font-semibold text-navy">{title}</h3>
              <p className="mt-1.5 text-sm text-gray-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="hero-bg py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-2xl font-bold md:text-3xl">How it works</h2>
            <p className="mt-2 text-white/70">Four steps from sign-up to settled in.</p>
          </div>
          <ol className="grid gap-6 md:grid-cols-4">
            {steps.map(([Icon, title, text], i) => (
              <li key={title} className="relative rounded-2xl border border-white/10 bg-white/5 p-5">
                <span className="absolute right-4 top-3 text-4xl font-extrabold text-white/10">{i + 1}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-accent"><Icon size={20} /></span>
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-1.5 text-sm text-white/70">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Trust and safety ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-navy md:text-3xl">Trust and safety come first</h2>
            <p className="mt-3 leading-relaxed text-gray-600">
              Property decisions are big ones. NATIIR is designed so that what you see has been looked at, the
              people you deal with can be held to account, and money moves in a way that leaves a record.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/privacy" className="btn-outline">Privacy policy</Link>
              <Link to="/terms" className="btn-outline">Terms of use</Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {trust.map(([Icon, title, text]) => (
              <div key={title} className="card p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy text-accent"><Icon size={20} /></span>
                <h3 className="mt-3 font-semibold text-navy">{title}</h3>
                <p className="mt-1.5 text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-navy md:text-3xl">Frequently asked questions</h2>
            <p className="mt-2 text-gray-500">Quick answers to the things people ask most.</p>
          </div>
          <div className="space-y-3">
            {faqs.map(([q, a], i) => (
              <Faq key={q} id={`faq-${i}`} q={q} a={a} open={openFaq === i}
                onToggle={() => setOpenFaq(openFaq === i ? -1 : i)} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-accent p-8 text-center md:flex-row md:p-12 md:text-left">
          <div>
            <h2 className="text-2xl font-extrabold text-navy md:text-3xl">Ready to get started?</h2>
            <p className="mt-2 max-w-xl text-navy/80">
              Create a free account to search, save, enquire and list, or get in touch if you have a question first.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to={cta.to} className="inline-flex items-center gap-2 rounded-lg bg-navy px-6 py-3 font-semibold text-white transition hover:bg-navy-light">
              <cta.Icon size={18} /> {cta.label}
            </Link>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-lg border border-navy/30 px-6 py-3 font-semibold text-navy transition hover:bg-navy/10">
              <Mail size={18} /> Contact us
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}