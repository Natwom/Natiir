import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQueries, useQuery } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  Heart, Share2, Trash2, Building2, KeyRound, Home as HomeIcon, MapPin, Search, Map as MapIcon,
  RotateCcw, AlertTriangle, Users,
} from 'lucide-react'
import client from '../api/client'
import PropertyCard from '../components/PropertyCard'
import { useSaved } from '../hooks/useSaved'

const MAX_SHARED = 50
const TABS = [['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']]
const SORTS = [
  ['saved', 'Recently saved'], ['newest', 'Newest listed'],
  ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'],
]

const sorters = {
  newest: (a, b) => new Date(b.data.created_at || 0) - new Date(a.data.created_at || 0),
  price_asc: (a, b) => Number(a.data.price) - Number(b.data.price),
  price_desc: (a, b) => Number(b.data.price) - Number(a.data.price),
}

function parseIds(raw) {
  if (!raw) return null
  const ids = [...new Set(
    raw.split(',').map((s) => parseInt(s, 10)).filter((n) => Number.isInteger(n) && n > 0),
  )]
  return ids.length ? ids.slice(0, MAX_SHARED) : null
}

function undoToast(message, onUndo) {
  toast(({ closeToast }) => (
    <div className="flex items-center justify-between gap-4">
      <span>{message}</span>
      <button onClick={() => { onUndo(); closeToast() }}
        className="flex items-center gap-1 font-semibold underline">
        <RotateCcw size={14} /> Undo
      </button>
    </div>
  ), { autoClose: 7000 })
}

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

export default function Saved() {
  const [params, setParams] = useSearchParams()
  const { ids: mine, setAll, addMany, clear } = useSaved()
  const [mode, setMode] = useState('')
  const [sort, setSort] = useState('saved')

  const shared = useMemo(() => parseIds(params.get('ids')), [params])
  const isShared = Boolean(shared)
  const ids = useMemo(() => (isShared ? shared : [...mine].reverse()), [isShared, shared, mine])

  useEffect(() => { document.title = `${isShared ? 'Shared list' : 'Saved properties'} | NATIIR` }, [isShared])

  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['property', String(id)],
      queryFn: () => client.get(`/properties/${id}`).then((r) => r.data),
      retry: false,
      staleTime: 60_000,
    })),
  })

  const items = results.map((r, i) => ({
    id: ids[i],
    data: r.data,
    status: r.data ? 'ok' : r.isLoading ? 'loading' : r.error?.response?.status === 404 ? 'gone' : 'error',
    refetch: r.refetch,
  }))
  const ok = items.filter((i) => i.status === 'ok')
  const goneIds = items.filter((i) => i.status === 'gone').map((i) => i.id)

  const count = (type) => ok.filter((i) => i.data.listing_type === type).length
  const towns = new Set(ok.map((i) => i.data.town).filter(Boolean)).size

  const shownOk = ok
    .filter((i) => !mode || i.data.listing_type === mode)
    .sort(sorters[sort] || (() => 0))
  const others = mode ? [] : items.filter((i) => i.status !== 'ok')

  const suggestions = useQuery({
    queryKey: ['saved-suggestions'],
    queryFn: () => client.get('/properties', { params: { page_size: 4, sort: 'newest' } }).then((r) => r.data),
    enabled: !isShared && mine.length === 0,
  })

  // ---------- actions ----------
  const share = async () => {
    const list = ids.slice(0, MAX_SHARED)
    const link = `${window.location.origin}/saved?ids=${list.join(',')}`
    try {
      await navigator.clipboard.writeText(link)
      toast.success(ids.length > MAX_SHARED
        ? `Link copied (the first ${MAX_SHARED} properties are included)`
        : 'Link to your saved list copied')
    } catch {
      toast.error('Could not copy the link')
    }
  }

  const clearAll = () => {
    if (!window.confirm(`Remove all ${mine.length} saved properties?`)) return
    const previous = mine
    clear()
    undoToast('Saved list cleared', () => setAll(previous))
  }

  const removeGone = () => {
    const previous = mine
    setAll(mine.filter((id) => !goneIds.includes(id)))
    undoToast(`Removed ${goneIds.length} unavailable ${goneIds.length === 1 ? 'listing' : 'listings'}`, () => setAll(previous))
  }

  const saveShared = () => {
    addMany(ok.map((i) => i.id))
    toast.success(`Saved ${ok.length} ${ok.length === 1 ? 'property' : 'properties'} to your list`)
    setParams({})
  }

  const stats = [
    ['Saved', isShared ? items.length : mine.length, Heart],
    ['For sale', count('sale'), HomeIcon],
    ['For rent', count('rent'), KeyRound],
    ['Towns', towns, MapPin],
  ]

  return (
    <div>
      {/* ---------- Header ---------- */}
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 md:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-white/80">
                {isShared ? <Users size={13} /> : <Heart size={13} className="text-accent" />}
                {isShared ? 'Shared list' : 'Your shortlist'}
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-4xl">
                {isShared ? 'Properties shared with you' : 'Saved properties'}
              </h1>
              <p className="mt-2 max-w-xl text-white/70">
                {isShared
                  ? 'Someone sent you this list. Tap the heart on any listing to keep it, or save them all at once.'
                  : 'Everything you have hearted, in one place. Saved on this device, no sign-in needed.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {isShared ? (
                <>
                  <button className="btn-primary" onClick={saveShared} disabled={ok.length === 0}>
                    <Heart size={16} /> Save all to my list
                  </button>
                  <Link to="/saved" onClick={() => setParams({})} className="btn-light">My saved list</Link>
                </>
              ) : mine.length > 0 && (
                <>
                  <button className="btn-primary" onClick={share}><Share2 size={16} /> Share list</button>
                  <button className="btn-light" onClick={clearAll}><Trash2 size={16} /> Clear all</button>
                </>
              )}
            </div>
          </div>

          {items.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
              {stats.map(([label, value, Icon]) => (
                <div key={label} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-accent"><Icon size={18} /></span>
                  <div>
                    <p className="text-2xl font-extrabold">{value}</p>
                    <p className="text-xs text-white/60">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* ---------- Empty state ---------- */}
        {ids.length === 0 ? (
          <div>
            <div className="card flex flex-col items-center px-6 py-14 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-400"><Heart size={32} /></span>
              <h2 className="mt-5 text-xl font-bold text-navy">Nothing saved yet</h2>
              <p className="mt-1 max-w-md text-sm text-gray-500">
                Tap the heart on any listing to keep it here. Compare options, come back later, or share the list with family.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/buy" className="btn-primary"><HomeIcon size={16} /> Properties for sale</Link>
                <Link to="/rent" className="btn-outline"><KeyRound size={16} /> Properties to rent</Link>
                <Link to="/map" className="btn-outline"><MapIcon size={16} /> Search on the map</Link>
              </div>
            </div>

            {suggestions.data?.length > 0 && (
              <section className="mt-12">
                <h2 className="mb-5 text-xl font-bold text-navy">Recently added, to get you started</h2>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {suggestions.data.map((p) => <PropertyCard key={p.id} property={p} />)}
                </div>
              </section>
            )}
          </div>
        ) : (
          <>
            {/* ---------- Toolbar ---------- */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-gray-200" role="tablist" aria-label="Listing type">
                {TABS.map(([v, l]) => {
                  const n = v ? count(v) : ok.length
                  return (
                    <button key={l} role="tab" aria-selected={mode === v} onClick={() => setMode(v)}
                      className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                        mode === v ? 'bg-navy text-accent' : 'text-gray-600 hover:text-navy'}`}>
                      {l} <span className="opacity-60">{n}</span>
                    </button>
                  )
                })}
              </div>

              <p className="min-w-0 flex-1 text-sm text-gray-500" aria-live="polite">
                {shownOk.length} {shownOk.length === 1 ? 'property' : 'properties'}
              </p>

              <select className="input w-auto py-2 text-sm" aria-label="Sort saved properties" value={sort}
                onChange={(e) => setSort(e.target.value)}>
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>

            {!isShared && goneIds.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-900">
                <span className="flex items-center gap-2">
                  <AlertTriangle size={16} />
                  {goneIds.length} saved {goneIds.length === 1 ? 'listing is' : 'listings are'} no longer available.
                </span>
                <button onClick={removeGone} className="font-semibold underline">Remove {goneIds.length === 1 ? 'it' : 'them'}</button>
              </div>
            )}

            {/* ---------- Grid ---------- */}
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {shownOk.map((i) => <PropertyCard key={i.id} property={i.data} />)}

              {others.map((i) =>
                i.status === 'loading' ? (
                  <Skeleton key={i.id} />
                ) : i.status === 'gone' ? (
                  <div key={i.id} className="card flex flex-col items-center justify-center p-6 text-center text-sm text-gray-500">
                    <Building2 size={28} className="text-gray-300" />
                    <p className="mt-2 font-medium text-gray-700">No longer available</p>
                    <p className="mt-0.5 text-xs">This listing was removed or is not published.</p>
                    {!isShared && (
                      <button onClick={() => setAll(mine.filter((x) => x !== i.id))}
                        className="mt-3 font-semibold text-navy hover:underline">Remove from list</button>
                    )}
                  </div>
                ) : (
                  <div key={i.id} className="card flex flex-col items-center justify-center p-6 text-center text-sm text-gray-500">
                    <AlertTriangle size={26} className="text-yellow-500" />
                    <p className="mt-2 font-medium text-gray-700">Could not load this listing</p>
                    <button onClick={() => i.refetch()} className="mt-3 font-semibold text-navy hover:underline">Try again</button>
                  </div>
                ),
              )}
            </div>

            {mode && shownOk.length === 0 && (
              <div className="card mt-6 flex flex-col items-center px-6 py-12 text-center">
                <Search size={30} className="text-gray-300" />
                <p className="mt-3 font-semibold text-gray-900">
                  No {mode === 'sale' ? 'properties for sale' : 'rentals'} in your saved list
                </p>
                <button className="btn-outline mt-4" onClick={() => setMode('')}>Show all saved</button>
              </div>
            )}

            {!isShared && (
              <p className="mt-8 text-center text-xs text-gray-400">
                Saved properties live in this browser. Clearing your browser data removes them.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}