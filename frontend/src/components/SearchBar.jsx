import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, Home as HomeIcon, Wallet } from 'lucide-react'
import { COUNTIES, CATEGORIES } from '../utils/kenya'

const TABS = [['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']]

// The budget choices change with Buy and Rent, because the prices are very different
const BUDGETS = {
  rent: [['', 'Any budget'], ['10000', 'Up to KSh 10,000'], ['20000', 'Up to KSh 20,000'],
    ['35000', 'Up to KSh 35,000'], ['60000', 'Up to KSh 60,000'], ['100000', 'Up to KSh 100,000']],
  sale: [['', 'Any budget'], ['2000000', 'Up to KSh 2M'], ['5000000', 'Up to KSh 5M'],
    ['10000000', 'Up to KSh 10M'], ['25000000', 'Up to KSh 25M'], ['50000000', 'Up to KSh 50M']],
}

function Field({ label, icon: Icon, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-white/85">{label}</span>
      <span className="relative block">
        <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy" />
        {children}
      </span>
    </label>
  )
}

const control =
  'h-12 w-full rounded-xl bg-white pl-10 pr-3 text-[15px] text-gray-900 placeholder:text-gray-500 ' +
  'outline-none ring-2 ring-transparent transition focus:ring-accent ' +
  'disabled:cursor-not-allowed disabled:bg-white/70 disabled:text-gray-500'

export default function SearchBar({ listingType = '' }) {
  const [mode, setMode] = useState(listingType)
  const [q, setQ] = useState('')
  const [county, setCounty] = useState('')
  const [category, setCategory] = useState('')
  const [budget, setBudget] = useState('')
  const navigate = useNavigate()
  const listId = useId()
  const locked = Boolean(listingType)
  const budgets = BUDGETS[mode] || null

  const changeMode = (m) => { setMode(m); setBudget('') }

  const submit = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (county.trim()) params.set('county', county.trim())
    if (category) params.set('category', category)
    if (budget) params.set('max_price', budget)
    const type = locked ? listingType : mode
    if (type) params.set('listing_type', type)
    navigate(`/properties?${params.toString()}`)
  }

  return (
    <form
      onSubmit={submit}
      aria-label="Search properties"
      className="rounded-2xl bg-navy/85 p-4 text-left shadow-2xl ring-1 ring-white/20 backdrop-blur-md md:p-5"
    >
      {!locked && (
        <div className="mb-4 inline-flex rounded-xl bg-white/10 p-1" role="tablist" aria-label="Listing type">
          {TABS.map(([val, label]) => (
            <button key={label} type="button" role="tab" aria-selected={mode === val} onClick={() => changeMode(val)}
              className={`rounded-lg px-5 py-2 text-sm font-bold transition ${
                mode === val ? 'bg-accent text-navy shadow' : 'text-white/80 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field label="Keyword" icon={Search}>
          <input className={control} placeholder="Town, estate or title" value={q}
            onChange={(e) => setQ(e.target.value)} />
        </Field>

        <Field label="County" icon={MapPin}>
          <input className={control} placeholder="e.g. Nairobi" list={listId} value={county}
            onChange={(e) => setCounty(e.target.value)} />
          <datalist id={listId}>{COUNTIES.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>

        <Field label="Property type" icon={HomeIcon}>
          <select className={control} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All types</option>
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>

        <Field label="Budget" icon={Wallet}>
          <select className={control} value={budget} disabled={!budgets}
            title={budgets ? undefined : 'Choose Buy or Rent to set a budget'}
            onChange={(e) => setBudget(e.target.value)}>
            {budgets
              ? budgets.map(([v, l]) => <option key={l} value={v}>{l}</option>)
              : <option value="">Pick Buy or Rent first</option>}
          </select>
        </Field>

        <button
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-8 text-[15px] font-bold text-navy shadow-lg transition hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-white sm:col-span-2 lg:col-span-1"
        >
          <Search size={18} /> Search
        </button>
      </div>
    </form>
  )
}