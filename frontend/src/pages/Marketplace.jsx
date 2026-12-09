import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  Search, MapPin, SlidersHorizontal, X, LayoutGrid, List, Link2, ChevronLeft, ChevronRight,
  Heart, BedDouble, Bath, Camera, Building2, RotateCcw,
} from 'lucide-react'
import client from '../api/client'
import PropertyCard from '../components/PropertyCard'
import { mediaUrl } from '../utils/media'
import { useSaved } from '../hooks/useSaved'
import { COUNTIES, CATEGORIES } from '../utils/kenya'

const PAGE_SIZE = 12
const SORTS = [['newest', 'Newest first'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']]
const SORT_KEYS = SORTS.map(([k]) => k)
const CAT_KEYS = CATEGORIES.map(([k]) => k)
const CAT_LABEL = Object.fromEntries(CATEGORIES)
const BEDS = [['', 'Any'], ['1', '1+'], ['2', '2+'], ['3', '3+'], ['4', '4+'], ['5', '5+']]

// [label, min, max]
const PRESETS = {
  rent: [['Under 10,000', '', '10000'], ['10,000 – 30,000', '10000', '30000'],
    ['30,000 – 60,000', '30000', '60000'], ['60,000+', '60000', '']],
  sale: [['Under 5M', '', '5000000'], ['5M – 10M', '5000000', '10000000'],
    ['10M – 25M', '10000000', '25000000'], ['25M+', '25000000', '']],
}

// ---------- helpers ----------
// Empty values must not be sent: the backend validates enums and would answer 422
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null))
const money = (v) => (v !== '' && v != null && Number.isFinite(Number(v)) && Number(v) >= 0 ? String(v) : '')
const whole = (v) => (/^\d+$/.test(v || '') ? String(v) : '')
const kes = (v) => `KSh ${Number(v).toLocaleString()}`

function priceLabel(min, max) {
  if (min && max) return `${kes(min)} – ${kes(max)}`
  if (min) return `From ${kes(min)}`
  if (max) return `Up to ${kes(max)}`
  return ''
}

// What the URL currently says. This is the single source of truth for every filter.
function readFilters(p) {
  const cat = p.get('category') || ''
  return {
    q: (p.get('q') || '').trim(),
    category: CAT_KEYS.includes(cat) ? cat : '',
    county: (p.get('county') || '').trim(),
    min_price: money(p.get('min_price')),
    max_price: money(p.get('max_price')),
    bedrooms: whole(p.get('bedrooms')),
  }
}

// Only the text and number boxes keep a draft while you type
const pickText = (f) => ({ q: f.q, county: f.county, min_price: f.min_price, max_price: f.max_price })

function pageList(page, total) {
  const set = new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total))
  const sorted = [...set].sort((a, b) => a - b)
  const out = []
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(`gap-${n}`)
    out.push(n)
  })
  return out
}

// ---------- small components ----------
function Skeleton() {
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

function PropertyRow({ property: p }) {
  const { isSaved, toggle } = useSaved()
  const saved = isSaved(p.id)
  const img = mediaUrl(p.images?.[0]?.url) || 'https://placehold.co/600x400?text=NATIIR'
  const place = [p.neighbourhood, p.town, p.county].filter(Boolean).join(', ')
  const photos = p.images?.length || 0

  return (
    <Link to={`/property/${p.id}`} className="group card flex overflow-hidden transition hover:shadow-lg">
      <div className="relative w-40 shrink-0 sm:w-64">
        <img src={img} alt={p.title} loading="lazy"
          className="h-full min-h-[10rem] w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-2.5 top-2.5 rounded bg-accent px-2 py-1 text-xs font-bold text-navy">
          {p.listing_type === 'rent' ? 'FOR RENT' : 'FOR SALE'}
        </span>
        {photos > 1 && (
          <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
            <Camera size={12} /> {photos}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-lg font-bold text-navy">
            KSh {Number(p.price).toLocaleString()}
            {p.listing_type === 'rent' && <span className="text-sm font-normal text-gray-500"> /month</span>}
          </p>
          <button type="button" aria-label={saved ? 'Remove from saved' : 'Save property'}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(p.id) }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 hover:scale-110">
            <Heart size={18} className={saved ? 'fill-red-500 text-red-500' : 'text-gray-500'} />
          </button>
        </div>
        <h3 className="mt-1 line-clamp-1 font-semibold text-gray-900">{p.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
          <MapPin size={14} className="shrink-0" /> <span className="truncate">{place || 'Kenya'}</span>
        </p>
        {p.description && <p className="mt-2 hidden line-clamp-2 text-sm text-gray-600 sm:block">{p.description}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-sm text-gray-600">
          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs capitalize">{String(p.category).replaceAll('_', ' ')}</span>
          {p.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble size={16} /> {p.bedrooms}</span>}
          {p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={16} /> {p.bathrooms}</span>}
        </div>
      </div>
    </Link>
  )
}

function Pagination({ page, totalPages, hasNext, onChange }) {
  if (page === 1 && !hasNext) return null
  const btn = 'flex h-10 min-w-10 items-center justify-center gap-1 rounded-lg border px-3 text-sm font-medium transition'
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button className={`${btn} border-gray-200 bg-white hover:border-navy disabled:opacity-40`}
        disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={16} /> Prev
      </button>
      {totalPages
        ? pageList(page, totalPages).map((n) =>
          typeof n === 'string'
            ? <span key={n} className="px-1 text-gray-400">…</span>
            : (
              <button key={n} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}
                className={`${btn} ${n === page ? 'border-navy bg-navy text-accent' : 'border-gray-200 bg-white hover:border-navy'}`}>
                {n}
              </button>
            ))
        : <span className="px-3 text-sm text-gray-500">Page {page}</span>}
      <button className={`${btn} border-gray-200 bg-white hover:border-navy disabled:opacity-40`}
        disabled={!hasNext} onClick={() => onChange(page + 1)}>
        Next <ChevronRight size={16} />
      </button>
    </nav>
  )
}

// Buttons change the URL straight away (onPick). Text boxes use Enter or the footer button (onApplyText).
function FilterPanel({ filters, draft, setDraft, mode, counts, onPick, onApplyText, onClear, doneLabel }) {
  const listId = useId()
  const setText = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const presets = PRESETS[mode] || []
  const heading = 'mb-2 text-sm font-semibold text-navy'
  const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); onApplyText() } }

  return (
    <div className="space-y-6">
      <section>
        <h3 className={heading}>Category</h3>
        <div className="flex flex-wrap gap-1.5">
          {[['', 'All'], ...CATEGORIES].map(([v, l]) => {
            const on = filters.category === v
            const n = v ? counts[v] : undefined
            const empty = Boolean(v) && counts.__loaded && !(n > 0)
            return (
              <button key={v || 'all'} type="button" aria-pressed={on}
                onClick={() => onPick({ category: v })}
                title={empty ? 'No approved listings in this category yet' : undefined}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  on ? 'border-navy bg-navy text-accent'
                    : empty ? 'border-gray-200 text-gray-400 hover:border-navy'
                      : 'border-gray-200 text-gray-600 hover:border-navy'}`}>
                {l}{v && counts.__loaded ? <span className="ml-1 opacity-60">{n || 0}</span> : null}
              </button>
            )
          })}
        </div>
      </section>

      <section>
        <h3 className={heading}>County</h3>
        <div className="relative">
          <MapPin size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9" list={listId} placeholder="e.g. Nairobi" value={draft.county}
            onChange={(e) => setText('county', e.target.value)} onKeyDown={enter} />
          <datalist id={listId}>{COUNTIES.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
      </section>

      <section>
        <h3 className={heading}>Price (KSh){mode === 'rent' ? ' per month' : ''}</h3>
        <div className="grid grid-cols-2 gap-2">
          <input className="input" type="number" min="0" inputMode="numeric" placeholder="Min"
            value={draft.min_price} onChange={(e) => setText('min_price', e.target.value)} onKeyDown={enter} />
          <input className="input" type="number" min="0" inputMode="numeric" placeholder="Max"
            value={draft.max_price} onChange={(e) => setText('max_price', e.target.value)} onKeyDown={enter} />
        </div>
        {presets.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {presets.map(([label, min, max]) => {
              const on = filters.min_price === min && filters.max_price === max
              return (
                <button key={label} type="button" aria-pressed={on}
                  onClick={() => onPick({ min_price: min, max_price: max })}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    on ? 'border-navy bg-navy text-accent' : 'border-gray-200 text-gray-600 hover:border-navy'}`}>
                  {label}
                </button>
              )
            })}
          </div>
        ) : (
          <p className="mt-2 text-xs text-gray-400">Choose Buy or Rent above for quick price ranges.</p>
        )}
      </section>

      <section>
        <h3 className={heading}>Bedrooms</h3>
        <div className="grid grid-cols-6 overflow-hidden rounded-lg border border-gray-200">
          {BEDS.map(([v, l]) => (
            <button key={l} type="button" aria-pressed={filters.bedrooms === v}
              onClick={() => onPick({ bedrooms: v })}
              className={`py-2 text-sm font-medium transition ${
                filters.bedrooms === v ? 'bg-navy text-accent' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
              {l}
            </button>
          ))}
        </div>
      </section>

      {/* Always visible at the bottom of the panel */}
      <div className="sticky bottom-0 -mx-5 -mb-5 flex gap-2 border-t border-gray-100 bg-white px-5 py-4">
        <button type="button" className="btn-primary flex-1" onClick={onApplyText}>{doneLabel}</button>
        <button type="button" className="btn-outline" onClick={onClear} aria-label="Clear all filters">
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  )
}

// ---------- page ----------
export default function Marketplace({ listingType = '' }) {
  const [params, setParams] = useSearchParams()
  const paramsKey = params.toString()
  const resultsRef = useRef(null)

  const typeParam = params.get('listing_type')
  const mode = listingType || (typeParam === 'sale' || typeParam === 'rent' ? typeParam : '')
  const filters = useMemo(() => readFilters(params), [paramsKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const sortParam = params.get('sort')
  const sort = SORT_KEYS.includes(sortParam) ? sortParam : 'newest'
  const page = Math.max(1, parseInt(params.get('page'), 10) || 1)

  const [draft, setDraft] = useState(() => pickText(filters))
  useEffect(() => { setDraft(pickText(filters)) }, [filters])
  const [drawer, setDrawer] = useState(false)
  const [view, setView] = useState(() => {
    try { return localStorage.getItem('natiir_view') === 'list' ? 'list' : 'grid' } catch { return 'grid' }
  })
  const changeView = (v) => {
    setView(v)
    try { localStorage.setItem('natiir_view', v) } catch { /* storage unavailable */ }
  }

  const title = mode === 'sale' ? 'Properties for sale' : mode === 'rent' ? 'Properties to rent' : 'All properties'
  useEffect(() => { document.title = `${title} | NATIIR` }, [title])

  useEffect(() => {
    if (!drawer) return undefined
    const onKey = (e) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [drawer])

  // Number of approved listings per category (shared with the home page)
  const statsQ = useQuery({
    queryKey: ['home-stats'],
    queryFn: () => client.get('/properties/stats').then((r) => r.data),
    staleTime: 60_000,
  })
  const counts = useMemo(
    () => ({ ...(statsQ.data?.categories || {}), __loaded: Boolean(statsQ.data) }),
    [statsQ.data],
  )

  // ---------- data ----------
  const apiParams = clean({ ...filters, sort, page, page_size: PAGE_SIZE, listing_type: mode })
  const { data, isLoading, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['marketplace', apiParams],
    queryFn: async () => {
      const res = await client.get('/properties', { params: apiParams })
      const total = res.headers['x-total-count']
      return { items: res.data, total: total != null ? Number(total) : null }
    },
    placeholderData: keepPreviousData,
  })
  const items = data?.items || []
  const total = data?.total ?? null
  const totalPages = total != null ? Math.max(1, Math.ceil(total / PAGE_SIZE)) : null
  const hasNext = totalPages != null ? page < totalPages : items.length === PAGE_SIZE

  // ---------- URL updates: every change merges into the CURRENT address and goes back to page 1 ----------
  const update = (partial) => {
    const next = new URLSearchParams(params)
    Object.entries(partial).forEach(([k, v]) => {
      if (v) next.set(k, String(v))
      else next.delete(k)
    })
    next.delete('page')
    setParams(next)
  }

  const applyText = () => {
    const min = money(draft.min_price)
    const max = money(draft.max_price)
    if (min && max && Number(min) > Number(max)) {
      toast.error('The minimum price is higher than the maximum')
      return false
    }
    update({ q: draft.q.trim(), county: draft.county.trim(), min_price: min, max_price: max })
    return true
  }

  const clearAll = () => { setParams(new URLSearchParams()); setDrawer(false) }

  const goPage = (n) => {
    const next = new URLSearchParams(params)
    if (n > 1) next.set('page', String(n))
    else next.delete('page')
    setParams(next)
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Link to this search copied')
    } catch {
      toast.error('Could not copy the link')
    }
  }

  // Tabs keep your filters but switch between /properties, /buy and /rent
  const keep = new URLSearchParams(params)
  keep.delete('listing_type')
  keep.delete('page')
  const qs = keep.toString() ? `?${keep}` : ''
  const tabs = [['/properties', 'All', ''], ['/buy', 'Buy', 'sale'], ['/rent', 'Rent', 'rent']]

  const chips = [
    filters.q && { key: 'q', label: `“${filters.q}”`, clear: { q: '' } },
    filters.category && { key: 'category', label: CAT_LABEL[filters.category], clear: { category: '' } },
    filters.county && { key: 'county', label: filters.county, clear: { county: '' } },
    (filters.min_price || filters.max_price) && {
      key: 'price', label: priceLabel(filters.min_price, filters.max_price), clear: { min_price: '', max_price: '' },
    },
    filters.bedrooms && { key: 'beds', label: `${filters.bedrooms}+ bedrooms`, clear: { bedrooms: '' } },
    !listingType && mode && { key: 'type', label: mode === 'sale' ? 'For sale' : 'For rent', clear: { listing_type: '' } },
  ].filter(Boolean)

  const from = (page - 1) * PAGE_SIZE + 1
  const summary = isLoading ? 'Searching…'
    : items.length === 0 ? 'No properties found'
      : total != null ? `Showing ${from}–${from + items.length - 1} of ${total.toLocaleString()} properties`
        : `${items.length} properties on this page`

  // True when the chosen category has no approved listings at all
  const categoryHasNone = Boolean(filters.category && counts.__loaded && !(counts[filters.category] > 0))

  const renderPanel = (onDone, label) => (
    <FilterPanel
      filters={filters} draft={draft} setDraft={setDraft} mode={mode} counts={counts}
      onPick={update} onApplyText={onDone} onClear={clearAll} doneLabel={label}
    />
  )
  const closeDrawerAfterApply = () => { if (applyText()) setDrawer(false) }

  return (
    <div>
      {/* ---------- Header and keyword search ---------- */}
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 md:py-14">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-white/70">
            Browse approved listings across Kenya, then narrow them down by location, price and size.
          </p>

          <div className="mt-5 inline-flex rounded-xl bg-white/10 p-1" role="tablist" aria-label="Listing type">
            {tabs.map(([path, label, val]) => (
              <Link key={label} to={`${path}${qs}`} role="tab" aria-selected={mode === val}
                className={`rounded-lg px-5 py-1.5 text-sm font-semibold transition ${
                  mode === val ? 'bg-accent text-navy' : 'text-white/80 hover:text-white'}`}>
                {label}
              </Link>
            ))}
          </div>

          <form className="mt-5 flex max-w-2xl flex-col gap-3 sm:flex-row"
            onSubmit={(e) => { e.preventDefault(); applyText() }}>
            <label className="relative flex-1">
              <span className="sr-only">Keyword</span>
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input pl-10 text-gray-900" placeholder="Keyword, town or neighbourhood"
                value={draft.q} onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))} />
            </label>
            <button className="btn-primary px-8"><Search size={18} /> Search</button>
          </form>
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-8">
        {/* ---------- Sidebar (desktop) ---------- */}
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="card sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy">
              <SlidersHorizontal size={18} /> Filters
            </h2>
            {renderPanel(applyText, 'Apply filters')}
          </div>
        </aside>

        {/* ---------- Results ---------- */}
        <div ref={resultsRef} className="min-w-0 flex-1 scroll-mt-24">
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn-outline lg:hidden" onClick={() => setDrawer(true)}>
              <SlidersHorizontal size={16} /> Filters
              {chips.length > 0 && (
                <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-navy">{chips.length}</span>
              )}
            </button>
            <p className="min-w-0 flex-1 text-sm text-gray-600" aria-live="polite">{summary}</p>

            <select className="input w-auto py-2 text-sm" aria-label="Sort results" value={sort}
              onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>

            <div className="hidden rounded-lg border border-gray-200 bg-white p-0.5 sm:flex" role="group" aria-label="View">
              {[['grid', LayoutGrid, 'Grid view'], ['list', List, 'List view']].map(([v, Icon, label]) => (
                <button key={v} aria-label={label} aria-pressed={view === v} onClick={() => changeView(v)}
                  className={`flex h-9 w-9 items-center justify-center rounded-md transition ${
                    view === v ? 'bg-navy text-accent' : 'text-gray-500 hover:text-navy'}`}>
                  <Icon size={18} />
                </button>
              ))}
            </div>

            <button onClick={copyLink} aria-label="Copy link to this search" title="Copy link to this search"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-navy">
              <Link2 size={18} />
            </button>
          </div>

          {chips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <span key={c.key} className="inline-flex items-center gap-1.5 rounded-full bg-navy py-1 pl-3 pr-1.5 text-sm text-white">
                  {c.label}
                  <button onClick={() => update(c.clear)} aria-label={`Remove filter ${c.label}`}
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 hover:bg-white/30">
                    <X size={12} />
                  </button>
                </span>
              ))}
              <button onClick={clearAll} className="text-sm font-semibold text-navy hover:text-accent-dark">Clear all</button>
            </div>
          )}

          <div className={`mt-6 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} />)}
              </div>
            ) : isError ? (
              <div className="card flex flex-col items-center px-6 py-14 text-center">
                <p className="font-semibold text-gray-900">We could not load properties</p>
                <p className="mt-1 text-sm text-gray-500">Check your connection and try again.</p>
                <button className="btn-primary mt-5" onClick={() => refetch()}>Try again</button>
              </div>
            ) : items.length === 0 ? (
              <div className="card flex flex-col items-center px-6 py-16 text-center">
                <Building2 size={38} className="text-gray-300" />
                <p className="mt-4 text-lg font-semibold text-gray-900">
                  {categoryHasNone ? `No ${CAT_LABEL[filters.category].toLowerCase()} listings yet` : 'No properties match your search'}
                </p>
                <p className="mt-1 max-w-md text-sm text-gray-500">
                  {page > 1
                    ? 'This page is empty. Go back to the first page.'
                    : categoryHasNone
                      ? 'There are no approved listings in this category yet. Listings appear here once an admin approves them. Try another category, or clear the filters.'
                      : 'Try removing a filter, widening the price range or choosing a different county.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {page > 1 && <button className="btn-outline" onClick={() => goPage(1)}>Go to page 1</button>}
                  <button className="btn-primary" onClick={clearAll}><RotateCcw size={16} /> Clear all filters</button>
                </div>
              </div>
            ) : view === 'list' ? (
              <div className="space-y-4">{items.map((p) => <PropertyRow key={p.id} property={p} />)}</div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((p) => <PropertyCard key={p.id} property={p} />)}
              </div>
            )}
          </div>

          {!isError && items.length > 0 && (
            <Pagination page={page} totalPages={totalPages} hasNext={hasNext} onChange={goPage} />
          )}
        </div>
      </div>

      {/* ---------- Filter drawer (mobile) ---------- */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
                <SlidersHorizontal size={18} /> Filters
              </h2>
              <button onClick={() => setDrawer(false)} aria-label="Close filters"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {renderPanel(closeDrawerAfterApply, total != null ? `Show ${total.toLocaleString()} results` : 'Show results')}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}