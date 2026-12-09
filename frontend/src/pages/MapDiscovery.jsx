import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  LocateFixed, Maximize2, Heart, List as ListIcon, Map as MapIcon, MapPin, Search,
  BedDouble, Bath, Loader2, RotateCcw, Building2,
} from 'lucide-react'
import client from '../api/client'
import MapView from '../components/MapView'
import { mediaUrl } from '../utils/media'
import { useSaved } from '../hooks/useSaved'
import { CATEGORIES } from '../utils/kenya'

// "Everywhere": the default search area. Panning never re-queries until you press "Search this area".
const ALL = { sw_lat: -90, sw_lng: -180, ne_lat: 90, ne_lng: 180 }
const KENYA_CENTER = [0.5, 37.9]
const LIMIT = 500

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null))
const money = (v) => (v !== '' && v != null && Number.isFinite(Number(v)) && Number(v) >= 0 ? String(v) : '')
const inside = (outer, inner) =>
  inner.sw_lat >= outer.sw_lat && inner.sw_lng >= outer.sw_lng
  && inner.ne_lat <= outer.ne_lat && inner.ne_lng <= outer.ne_lng

function useDebounced(value, ms = 500) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

const TYPES = [['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']]
const SORTS = [['default', 'Newest first'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']]
const BEDS = [['', 'Any beds'], ['1', '1+ beds'], ['2', '2+ beds'], ['3', '3+ beds'], ['4', '4+ beds']]

function ListRow({ p, active, onHover, onShow }) {
  const { isSaved, toggle } = useSaved()
  const saved = isSaved(p.id)
  const place = [p.town, p.county].filter(Boolean).join(', ')

  return (
    <div id={`pin-${p.id}`} onMouseEnter={() => onHover(p.id)} onMouseLeave={() => onHover(null)}
      className={`flex overflow-hidden rounded-xl border bg-white transition ${
        active ? 'border-accent ring-2 ring-accent/50' : 'border-gray-200 hover:shadow-md'}`}>
      <Link to={`/property/${p.id}`} className="flex min-w-0 flex-1">
        {p.cover
          ? <img src={mediaUrl(p.cover)} alt="" loading="lazy" className="h-28 w-28 shrink-0 object-cover" />
          : <div className="flex h-28 w-28 shrink-0 items-center justify-center bg-gray-100 text-gray-300"><Building2 size={28} /></div>}
        <div className="min-w-0 flex-1 p-3">
          <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-navy">
            {p.type === 'rent' ? 'FOR RENT' : 'FOR SALE'}
          </span>
          <p className="mt-1 font-bold text-navy">
            KSh {Number(p.price).toLocaleString()}
            {p.type === 'rent' && <span className="text-xs font-normal text-gray-500"> /mo</span>}
          </p>
          <p className="line-clamp-1 text-sm font-medium text-gray-900">{p.title}</p>
          <p className="flex items-center gap-1 truncate text-xs text-gray-500">
            <MapPin size={12} className="shrink-0" /> {place || 'Kenya'}
          </p>
          <div className="mt-1 flex gap-3 text-xs text-gray-600">
            {p.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble size={13} /> {p.bedrooms}</span>}
            {p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={13} /> {p.bathrooms}</span>}
          </div>
        </div>
      </Link>
      <div className="flex flex-col items-center justify-between gap-1 border-l border-gray-100 p-1.5">
        <button type="button" aria-label={saved ? 'Remove from saved' : 'Save property'} onClick={() => toggle(p.id)}
          className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-gray-100">
          <Heart size={16} className={saved ? 'fill-red-500 text-red-500' : 'text-gray-500'} />
        </button>
        <button type="button" aria-label="Show on map" title="Show on map" onClick={() => onShow(p)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-navy hover:bg-gray-100">
          <MapPin size={16} />
        </button>
      </div>
    </div>
  )
}

export default function MapDiscovery() {
  const mapRef = useRef(null)
  const [mode, setMode] = useState('')
  const [category, setCategory] = useState('')
  const [minP, setMinP] = useState('')
  const [maxP, setMaxP] = useState('')
  const [beds, setBeds] = useState('')
  const [sort, setSort] = useState('default')

  const [queryBounds, setQueryBounds] = useState(ALL)
  const [viewBounds, setViewBounds] = useState(null)
  const [fitSignal, setFitSignal] = useState(0)
  const [selected, setSelected] = useState(null)
  const [hover, setHover] = useState(null)
  const [me, setMe] = useState(null)
  const [mobileView, setMobileView] = useState('map')

  const isAll = queryBounds === ALL
  const activeId = hover ?? selected

  useEffect(() => { document.title = 'Map search | NATIIR' }, [])

  // ---------- data ----------
  const dMin = useDebounced(minP)
  const dMax = useDebounced(maxP)
  const priceInvalid = Boolean(dMin && dMax && Number(dMin) > Number(dMax))
  const params = clean({
    ...queryBounds,
    category,
    listing_type: mode,
    min_price: priceInvalid ? '' : money(dMin),
    max_price: priceInvalid ? '' : money(dMax),
    bedrooms: beds,
    limit: LIMIT,
  })

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useQuery({
    queryKey: ['map-search', params],
    queryFn: () => client.get('/properties/map/search', { params }).then((r) => r.data),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  })
  const items = useMemo(() => data || [], [data])

  const sorted = useMemo(() => {
    const a = [...items]
    if (sort === 'price_asc') a.sort((x, y) => x.price - y.price)
    if (sort === 'price_desc') a.sort((x, y) => y.price - x.price)
    return a
  }, [items, sort])

  // Fit the map to the results, but only when searching everywhere (never after "Search this area")
  useEffect(() => {
    if (!data || isPlaceholderData || !isAll) return
    if (data.some((p) => p.lat != null && p.lng != null)) setFitSignal((s) => s + 1)
  }, [data, isPlaceholderData, isAll])

  // Phones show either the map or the list
  useEffect(() => {
    if (mobileView !== 'map') return undefined
    const t = setTimeout(() => mapRef.current?.invalidateSize(), 60)
    return () => clearTimeout(t)
  }, [mobileView])

  // ---------- actions ----------
  const needsSearch = !isAll && viewBounds && !inside(queryBounds, viewBounds)
  const hasFilters = Boolean(mode || category || minP || maxP || beds)

  const clearFilters = () => { setMode(''); setCategory(''); setMinP(''); setMaxP(''); setBeds('') }

  const onSelect = useCallback((id) => {
    setSelected(id)
    document.getElementById(`pin-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  const showOnMap = (p) => {
    setSelected(p.id)
    setMobileView('map')
    setTimeout(() => {
      const map = mapRef.current
      if (!map) return
      map.invalidateSize()
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 14), { duration: 0.8 })
    }, 80)
  }

  const locate = () => {
    if (!navigator.geolocation) return toast.error('Location is not supported in this browser')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll = [pos.coords.latitude, pos.coords.longitude]
        setMe(ll)
        mapRef.current?.flyTo(ll, 13, { duration: 1 })
      },
      () => toast.error('Could not get your location. Check the browser permission.'),
      { timeout: 10000 },
    )
  }

  const count = `${sorted.length.toLocaleString()}${sorted.length >= LIMIT ? '+' : ''}`
  const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-lg bg-white text-navy shadow-md ring-1 ring-black/10 hover:bg-gray-50'

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-[560px] flex-col">
      {/* ---------- Filter toolbar ---------- */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3 overflow-x-auto px-4 py-3">
          <div className="inline-flex shrink-0 rounded-xl bg-gray-100 p-1" role="tablist" aria-label="Listing type">
            {TYPES.map(([v, l]) => (
              <button key={l} role="tab" aria-selected={mode === v} onClick={() => setMode(v)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                  mode === v ? 'bg-navy text-accent shadow' : 'text-gray-600 hover:text-navy'}`}>
                {l}
              </button>
            ))}
          </div>

          <select className="input w-auto shrink-0 py-2 text-sm" aria-label="Category" value={category}
            onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>

          <div className="flex shrink-0 items-center gap-1.5">
            <input className={`input w-28 py-2 text-sm ${priceInvalid ? 'border-red-400' : ''}`} type="number" min="0"
              inputMode="numeric" placeholder="Min KSh" aria-label="Minimum price" value={minP}
              onChange={(e) => setMinP(e.target.value)} />
            <span className="text-gray-400">–</span>
            <input className={`input w-28 py-2 text-sm ${priceInvalid ? 'border-red-400' : ''}`} type="number" min="0"
              inputMode="numeric" placeholder="Max KSh" aria-label="Maximum price" value={maxP}
              onChange={(e) => setMaxP(e.target.value)} />
          </div>
          {priceInvalid && <span className="shrink-0 text-xs text-red-600">Min is higher than max</span>}

          <select className="input w-auto shrink-0 py-2 text-sm" aria-label="Bedrooms" value={beds}
            onChange={(e) => setBeds(e.target.value)}>
            {BEDS.map(([v, l]) => <option key={l} value={v}>{l}</option>)}
          </select>

          <select className="input w-auto shrink-0 py-2 text-sm" aria-label="Sort list" value={sort}
            onChange={(e) => setSort(e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>

          {hasFilters && (
            <button onClick={clearFilters}
              className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-navy hover:text-accent-dark">
              <RotateCcw size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1">
        {/* ---------- List ---------- */}
        <aside className={`${mobileView === 'list' ? 'flex' : 'hidden'} w-full flex-col bg-cream lg:flex lg:w-[420px] lg:shrink-0 lg:border-r lg:border-gray-200`}>
          <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2.5 text-sm">
            <p className="font-semibold text-navy" aria-live="polite">
              {isLoading ? 'Searching…' : `${count} ${sorted.length === 1 ? 'property' : 'properties'}${isAll ? '' : ' in this area'}`}
            </p>
            {isFetching && !isLoading && <Loader2 size={16} className="animate-spin text-gray-400" />}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3 pb-24 lg:pb-3">
            {isError ? (
              <div className="card p-6 text-center">
                <p className="font-semibold text-gray-900">We could not load the map data</p>
                <button className="btn-primary mt-4" onClick={() => refetch()}>Try again</button>
              </div>
            ) : isLoading ? (
              [0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-gray-200" />)
            ) : sorted.length === 0 ? (
              <div className="card flex flex-col items-center p-8 text-center">
                <Building2 size={34} className="text-gray-300" />
                <p className="mt-3 font-semibold text-gray-900">No properties with a map location</p>
                <p className="mt-1 text-sm text-gray-500">
                  {hasFilters || !isAll ? 'Try removing a filter or searching a wider area.' : 'Listings appear here once they are approved and have a location.'}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {hasFilters && <button className="btn-primary" onClick={clearFilters}>Clear filters</button>}
                  {!isAll && <button className="btn-outline" onClick={() => setQueryBounds(ALL)}>Show all listings</button>}
                </div>
              </div>
            ) : (
              <>
                {sorted.map((p) => (
                  <ListRow key={p.id} p={p} active={activeId === p.id} onHover={setHover} onShow={showOnMap} />
                ))}
                <p className="px-1 pt-1 text-center text-xs text-gray-400">
                  Only listings with a map location are shown here.{' '}
                  <Link to="/properties" className="font-semibold text-navy underline">Browse all listings</Link>
                </p>
              </>
            )}
          </div>
        </aside>

        {/* ---------- Map ---------- */}
        <div className={`${mobileView === 'map' ? 'block' : 'hidden'} relative min-w-0 flex-1 lg:block`}>
          <MapView
            className="h-full w-full"
            center={KENYA_CENTER}
            zoom={6}
            mapRef={mapRef}
            properties={sorted}
            activeId={activeId}
            onSelect={onSelect}
            onBoundsChange={setViewBounds}
            fitSignal={fitSignal}
            me={me}
          />

          <div className="pointer-events-none absolute inset-x-0 top-4 z-[1000] flex justify-center px-14">
            {needsSearch ? (
              <button onClick={() => setQueryBounds(viewBounds)}
                className="pointer-events-auto flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white shadow-xl hover:bg-navy-light">
                <Search size={16} /> Search this area
              </button>
            ) : !isAll ? (
              <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-white px-4 py-2 text-sm shadow-xl ring-1 ring-black/10">
                <span className="font-medium text-navy">Showing this area only</span>
                <button onClick={() => setQueryBounds(ALL)} className="font-semibold text-accent-dark hover:underline">
                  Show all listings
                </button>
              </div>
            ) : null}
          </div>

          <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
            <button className={iconBtn} onClick={locate} aria-label="Show my location" title="Show my location">
              <LocateFixed size={20} />
            </button>
            <button className={iconBtn} onClick={() => setFitSignal((s) => s + 1)} aria-label="Fit all pins" title="Fit all pins">
              <Maximize2 size={20} />
            </button>
          </div>

          {isFetching && (
            <div className="absolute bottom-4 left-4 z-[1000] flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs shadow-md ring-1 ring-black/10">
              <Loader2 size={14} className="animate-spin" /> Updating…
            </div>
          )}
        </div>

        {/* ---------- Mobile toggle ---------- */}
        <button
          onClick={() => setMobileView((v) => (v === 'map' ? 'list' : 'map'))}
          className="fixed bottom-5 left-1/2 z-[1100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white shadow-2xl lg:hidden">
          {mobileView === 'map' ? <><ListIcon size={16} /> Show list ({count})</> : <><MapIcon size={16} /> Show map</>}
        </button>
      </div>
    </div>
  )
}