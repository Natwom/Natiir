import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Building2, TrendingUp, MapPin, Heart, Calculator, Target, ArrowRight, Trash2, Info,
} from 'lucide-react'
import client from '../../api/client'
import { useAuth } from '../../contexts/AuthContext'
import { useSaved } from '../../hooks/useSaved'
import { useStats, useSavedProperties } from '../../hooks/useDashData'
import { CATEGORIES } from '../../utils/kenya'
import { median, priceBands, medianBy, shortKes } from '../../utils/dashStats'
import DashLayout from '../../components/dash/DashLayout'
import { Kpi, Section, EmptyBox } from '../../components/dash/ui'
import { ChartCard, Donut, HBars } from '../../components/lister/charts'
import Columns from '../../components/dash/Columns'
import PropertyCard from '../../components/PropertyCard'

const CAT_LABEL = Object.fromEntries(CATEGORIES)
const PALETTE = ['#0B1F3A', '#F5B301', '#16a34a', '#2563eb', '#dc2626', '#7c3aed', '#0ea5e9', '#9ca3af']
const kes = (n) => `KSh ${Number(n || 0).toLocaleString()}`
const SAMPLE = 50

function Yield() {
  const [price, setPrice] = useState('')
  const [rent, setRent] = useState('')
  const [costs, setCosts] = useState('15')

  const p = Number(price)
  const r = Number(rent)
  const c = Math.min(Math.max(Number(costs) || 0, 0), 100)
  const ok = p > 0 && r > 0
  const gross = ok ? ((r * 12) / p) * 100 : 0
  const net = ok ? gross * (1 - c / 100) : 0
  const payback = ok && net > 0 ? 100 / net : 0
  const annual = ok ? r * 12 * (1 - c / 100) : 0

  const input = 'input'
  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 font-bold text-navy"><Calculator size={18} /> Rental yield calculator</h2>
      <p className="mt-0.5 text-xs text-gray-500">Illustrative only. Use your own numbers, this is not financial advice.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block text-sm"><span className="mb-1 block text-gray-600">Purchase price (KSh)</span>
          <input className={input} type="number" min="0" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="8,500,000" /></label>
        <label className="block text-sm"><span className="mb-1 block text-gray-600">Monthly rent (KSh)</span>
          <input className={input} type="number" min="0" inputMode="numeric" value={rent} onChange={(e) => setRent(e.target.value)} placeholder="60,000" /></label>
        <label className="block text-sm"><span className="mb-1 block text-gray-600">Yearly costs (% of rent)</span>
          <input className={input} type="number" min="0" max="100" inputMode="numeric" value={costs} onChange={(e) => setCosts(e.target.value)} /></label>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Gross yield', ok ? `${gross.toFixed(1)}%` : '—'],
          ['Net yield', ok ? `${net.toFixed(1)}%` : '—'],
          ['Net income per year', ok ? kes(annual) : '—'],
          ['Payback', ok && payback ? `${payback.toFixed(1)} years` : '—'],
        ].map(([l, v]) => (
          <div key={l} className="rounded-xl bg-gray-50 p-3">
            <p className="text-lg font-extrabold text-navy">{v}</p>
            <p className="text-xs text-gray-500">{l}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-gray-400">The cost percentage is an assumption you can change. It should cover things like management fees, repairs, rates, insurance and empty months.</p>
    </section>
  )
}

export default function InvestorDashboard() {
  const { user } = useAuth()
  const { ids, toggle } = useSaved()
  const statsQ = useStats()
  const [budget, setBudget] = useState('')

  const saleQ = useQuery({
    queryKey: ['investor-sale-sample'],
    queryFn: () => client.get('/properties', {
      params: { listing_type: 'sale', page_size: SAMPLE, sort: 'newest' },
    }).then((r) => r.data),
  })

  const stats = statsQ.data
  const sample = useMemo(() => saleQ.data || [], [saleQ.data])
  const prices = useMemo(() => sample.map((p) => Number(p.price)).filter((n) => n > 0), [sample])
  const med = median(prices)

  const bands = useMemo(() => priceBands(sample), [sample])
  const byCounty = useMemo(() => medianBy(sample, 'county'), [sample])
  const categoryData = useMemo(() => Object.entries(stats?.categories || {})
    .sort((a, b) => b[1] - a[1])
    .map(([k, value], i) => ({ key: k, name: CAT_LABEL[k] || k.replaceAll('_', ' '), value, color: PALETTE[i % PALETTE.length] })), [stats])
  const towns = useMemo(() => (stats?.top_towns || []).map((t) => ({ name: t.town, value: t.count })), [stats])

  const budgetNum = Number(budget)
  const withinBudget = budgetNum > 0 ? sample.filter((p) => Number(p.price) <= budgetNum).length : null

  const savedList = useSavedProperties(useMemo(() => [...ids].reverse().slice(0, 12), [ids]))
  const savedRows = savedList.filter((s) => s.data).map((s) => s.data).sort((a, b) => Number(a.price) - Number(b.price))

  const firstName = (user?.full_name || '').split(' ')[0]
  const loading = statsQ.isLoading || saleQ.isLoading

  return (
    <DashLayout
      variant="investor"
      title="Investor dashboard"
      subtitle={firstName ? `Welcome back, ${firstName}. Market snapshot, tools and your shortlist.` : 'Market snapshot, tools and your shortlist.'}
      actions={<Link to="/buy" className="btn-primary"><TrendingUp size={18} /> Browse opportunities</Link>}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={Building2} label="Properties for sale" value={statsQ.isLoading ? '—' : (stats?.for_sale ?? 0).toLocaleString()} to="/buy" />
        <Kpi icon={TrendingUp} tone="blue" label="Median asking price" value={loading || !prices.length ? '—' : kes(med)} hint={prices.length ? `Newest ${prices.length} for sale` : undefined} />
        <Kpi icon={MapPin} tone="green" label="Towns covered" value={statsQ.isLoading ? '—' : (stats?.locations ?? 0)} />
        <Kpi icon={Heart} tone="red" label="On your shortlist" value={ids.length} to="/saved" />
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs text-gray-400">
        <Info size={14} className="mt-0.5 shrink-0" />
        Price charts use the {SAMPLE} newest properties for sale on NATIIR. Category and location charts cover every published listing. These are asking prices, not sale prices.
      </p>

      {/* ---------- Charts ---------- */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard title="Listings by category" subtitle="All published listings" loading={statsQ.isLoading}>
          <Donut data={categoryData} centerLabel="Listings" emptyText="No published listings yet" />
        </ChartCard>
        <ChartCard className="lg:col-span-2" title="Asking prices for sale" subtitle={`Number of properties in each price band (newest ${SAMPLE})`} loading={saleQ.isLoading}>
          <Columns data={bands} color="#F5B301" unit="Properties" emptyText="No properties for sale yet" />
        </ChartCard>
        <ChartCard className="lg:col-span-2" title="Median asking price by county" subtitle="Counties with the most recent listings" loading={saleQ.isLoading}>
          <Columns data={byCounty} money color="#0B1F3A" unit="Median price" emptyText="No location data yet" />
        </ChartCard>
        <ChartCard title="Busiest towns" subtitle="Published listings" loading={statsQ.isLoading}>
          <HBars data={towns} color="#16a34a" unit="Listings" emptyText="No location data yet" />
        </ChartCard>
      </div>

      {/* ---------- Tools ---------- */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-bold text-navy"><Target size={18} /> Budget finder</h2>
          <p className="mt-0.5 text-xs text-gray-500">See how much of the market fits your budget.</p>
          <label className="mt-4 block text-sm">
            <span className="mb-1 block text-gray-600">Maximum budget (KSh)</span>
            <input className="input" type="number" min="0" inputMode="numeric" placeholder="e.g. 10000000"
              value={budget} onChange={(e) => setBudget(e.target.value)} />
          </label>
          {withinBudget != null && (
            <div className="mt-4 rounded-xl bg-gray-50 p-4 text-sm">
              <p className="text-2xl font-extrabold text-navy">{withinBudget}<span className="text-sm font-normal text-gray-500"> of {sample.length}</span></p>
              <p className="text-gray-500">of the newest properties for sale are at or under {shortKes(budgetNum)}.</p>
              <Link to={`/buy?max_price=${budgetNum}`} className="mt-3 inline-flex items-center gap-1 font-semibold text-navy hover:text-accent-dark">
                See them all <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </section>
        <div className="lg:col-span-2"><Yield /></div>
      </div>

      {/* ---------- Shortlist comparison ---------- */}
      <Section id="shortlist" className="mt-10" title="Compare your shortlist" subtitle="Your saved properties, cheapest first"
        action={ids.length > 0 && <Link to="/saved" className="text-sm font-semibold text-navy hover:text-accent-dark">Manage saved →</Link>}>
        {savedRows.length === 0 ? (
          <EmptyBox icon={Heart} title="Your shortlist is empty" text="Tap the heart on listings you are considering, then compare them here side by side.">
            <Link to="/buy" className="btn-primary">Find opportunities</Link>
          </EmptyBox>
        ) : (
          <div className="card overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Property</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Location</th><th className="px-4 py-3">Beds</th><th className="px-4 py-3">Price</th><th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {savedRows.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium"><Link to={`/property/${p.id}`} className="text-navy hover:underline">{p.title}</Link></td>
                    <td className="px-4 py-3">{p.listing_type === 'rent' ? 'For rent' : 'For sale'}</td>
                    <td className="px-4 py-3 capitalize">{CAT_LABEL[p.category] || String(p.category).replaceAll('_', ' ')}</td>
                    <td className="px-4 py-3">{[p.town, p.county].filter(Boolean).join(', ') || '—'}</td>
                    <td className="px-4 py-3">{p.bedrooms ?? '—'}</td>
                    <td className="px-4 py-3 font-semibold text-navy">{kes(p.price)}{p.listing_type === 'rent' ? ' /mo' : ''}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => toggle(p.id)} aria-label={`Remove ${p.title} from shortlist`}
                        className="text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* ---------- Newest ---------- */}
      {sample.length > 0 && (
        <Section className="mt-10" title="Newest opportunities" subtitle="The latest properties for sale"
          action={<Link to="/buy" className="flex items-center gap-1 text-sm font-semibold text-navy hover:text-accent-dark">See all <ArrowRight size={15} /></Link>}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {sample.slice(0, 4).map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        </Section>
      )}
    </DashLayout>
  )
}