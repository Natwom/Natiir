import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  Search, PlusCircle, Eye, Camera, Trash2, MapPin, BedDouble, Bath, MessageSquare, Building2, Video, Map as MapIcon,
} from 'lucide-react'
import client from '../../api/client'
import ListerLayout from '../../components/lister/ListerLayout'
import { useListings, useReceivedEnquiries } from '../../hooks/useListerData'
import { STATUS_ORDER, statusOf, parseUtc } from '../../utils/listerStats'
import { mediaUrl } from '../../utils/media'
import { errorText } from '../../utils/errors'

const SORTS = [['newest', 'Newest first'], ['price_desc', 'Price: high to low'], ['price_asc', 'Price: low to high']]

export default function MyProperties() {
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('newest')

  const listingsQ = useListings()
  const enquiriesQ = useReceivedEnquiries()
  const listings = listingsQ.data || []

  const status = params.get('status') || 'all'
  const setStatus = (s) => {
    const next = new URLSearchParams(params)
    s === 'all' ? next.delete('status') : next.set('status', s)
    setParams(next)
  }

  const enquiryCount = useMemo(() => {
    const m = {}
    ;(enquiriesQ.data || []).forEach((e) => { m[e.property_id] = (m[e.property_id] || 0) + 1 })
    return m
  }, [enquiriesQ.data])

  const tabs = useMemo(() => {
    const counts = {}
    listings.forEach((p) => { counts[p.status] = (counts[p.status] || 0) + 1 })
    return [['all', 'All', listings.length], ...STATUS_ORDER.filter((s) => counts[s]).map((s) => [s, statusOf(s).label, counts[s]])]
  }, [listings])

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase()
    const rows = listings.filter((p) => {
      if (status !== 'all' && p.status !== status) return false
      if (!term) return true
      return [p.title, p.reference, p.town, p.county].filter(Boolean).some((s) => s.toLowerCase().includes(term))
    })
    rows.sort((a, b) => {
      if (sort === 'price_asc') return Number(a.price) - Number(b.price)
      if (sort === 'price_desc') return Number(b.price) - Number(a.price)
      return (parseUtc(b.created_at) || 0) - (parseUtc(a.created_at) || 0)
    })
    return rows
  }, [listings, status, q, sort])

  const del = useMutation({
    mutationFn: (id) => client.delete(`/properties/${id}`),
    onSuccess: () => { toast.success('Listing deleted'); qc.invalidateQueries({ queryKey: ['my-properties'] }) },
    onError: (e) => toast.error(errorText(e, 'Could not delete this listing')),
  })

  const askDelete = (p) => {
    if (window.confirm(`Delete "${p.title}"? Its photos and video will be removed too. This cannot be undone.`)) del.mutate(p.id)
  }

  return (
    <ListerLayout
      title="My properties"
      subtitle="Every listing you have posted, with its approval status"
      actions={<Link to="/dashboard/landlord/add" className="btn-primary"><PlusCircle size={18} /> Add property</Link>}
    >
      {/* ---------- Toolbar ---------- */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by status">
          {tabs.map(([key, label, n]) => (
            <button key={key} role="tab" aria-selected={status === key} onClick={() => setStatus(key)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                status === key ? 'border-navy bg-navy text-accent' : 'border-gray-200 bg-white text-gray-600 hover:border-navy'}`}>
              {label} <span className="opacity-60">{n}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap gap-3">
          <label className="relative">
            <span className="sr-only">Search your listings</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input w-56 py-2 pl-9 text-sm" placeholder="Search title or town" value={q}
              onChange={(e) => setQ(e.target.value)} />
          </label>
          <select className="input w-auto py-2 text-sm" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      {/* ---------- Results ---------- */}
      <div className="mt-6">
        {listingsQ.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-gray-200" />)}
          </div>
        ) : listingsQ.isError ? (
          <div className="card p-8 text-center">
            <p className="font-semibold text-gray-900">Could not load your listings</p>
            <button className="btn-primary mt-4" onClick={() => listingsQ.refetch()}>Try again</button>
          </div>
        ) : listings.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <Building2 size={40} className="text-gray-300" />
            <h2 className="mt-4 text-xl font-bold text-navy">No listings yet</h2>
            <p className="mt-1 max-w-sm text-sm text-gray-500">Add your first property with photos and a video. Our team reviews it before it goes live.</p>
            <Link to="/dashboard/landlord/add" className="btn-primary mt-6"><PlusCircle size={18} /> Add your first property</Link>
          </div>
        ) : shown.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-14 text-center">
            <Search size={32} className="text-gray-300" />
            <p className="mt-3 font-semibold text-gray-900">No listings match</p>
            <button className="btn-outline mt-4" onClick={() => { setQ(''); setStatus('all') }}>Show all listings</button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p) => {
              const st = statusOf(p.status)
              const cover = mediaUrl(p.images?.[0]?.url)
              const photos = p.images?.length || 0
              const enq = enquiryCount[p.id] || 0
              const listed = parseUtc(p.created_at)
              const hasPin = p.latitude != null && p.longitude != null
              return (
                <article key={p.id} className="card flex flex-col overflow-hidden">
                  <div className="relative h-44 bg-gray-100">
                    {cover
                      ? <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                      : (
                        <Link to={`/dashboard/landlord/properties/${p.id}/media`}
                          className="flex h-full flex-col items-center justify-center gap-1 text-sm text-gray-400 hover:text-navy">
                          <Camera size={28} /> Add photos
                        </Link>
                      )}
                    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.pill}`}>{st.label}</span>
                    <span className="absolute right-3 top-3 rounded bg-accent px-2 py-0.5 text-xs font-bold text-navy">
                      {p.listing_type === 'rent' ? 'FOR RENT' : 'FOR SALE'}
                    </span>
                    <div className="absolute bottom-3 left-3 flex gap-1.5">
                      {photos > 0 && <span className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"><Camera size={12} /> {photos}</span>}
                      {p.video_url && <span className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"><Video size={12} /> Video</span>}
                      {hasPin && <span className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"><MapIcon size={12} /> On map</span>}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-lg font-bold text-navy">
                      KSh {Number(p.price).toLocaleString()}
                      {p.listing_type === 'rent' && <span className="text-sm font-normal text-gray-500"> /month</span>}
                    </p>
                    <h3 className="mt-0.5 line-clamp-1 font-semibold text-gray-900">{p.title}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                      <MapPin size={14} className="shrink-0" />
                      <span className="truncate">{[p.town, p.county].filter(Boolean).join(', ') || 'No location'}</span>
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs capitalize">{String(p.category).replaceAll('_', ' ')}</span>
                      {p.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble size={15} /> {p.bedrooms}</span>}
                      {p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={15} /> {p.bathrooms}</span>}
                      <span className={`flex items-center gap-1 ${enq ? 'font-semibold text-navy' : 'text-gray-400'}`}>
                        <MessageSquare size={15} /> {enq}
                      </span>
                    </div>

                    {!hasPin && (
                      <Link to={`/dashboard/landlord/properties/${p.id}/location`}
                        className="mt-3 flex items-center gap-2 rounded-lg bg-blue-50 p-2.5 text-xs text-blue-800 hover:bg-blue-100">
                        <MapIcon size={14} className="shrink-0" />
                        <span>Not on the map yet. <strong className="underline">Add a pin</strong> so buyers can find it.</span>
                      </Link>
                    )}
                    {p.status === 'rejected' && (
                      <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
                        This listing was not approved. <Link to="/contact" className="font-semibold underline">Contact support</Link> for details.
                      </p>
                    )}
                    {p.status === 'pending_approval' && (
                      <p className="mt-3 rounded-lg bg-yellow-50 p-2.5 text-xs text-yellow-800">Waiting for review. It goes live once approved.</p>
                    )}

                    <p className="mt-3 text-xs text-gray-400">
                      {p.reference}{listed ? ` · Listed ${listed.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                    </p>

                    <div className="mt-auto flex gap-2 pt-4">
                      <Link to={`/property/${p.id}`} className="btn-outline flex-1 px-2 py-2 text-xs"><Eye size={14} /> View</Link>
                      <Link to={`/dashboard/landlord/properties/${p.id}/media`} className="btn-outline flex-1 px-2 py-2 text-xs"><Camera size={14} /> Media</Link>
                      <Link to={`/dashboard/landlord/properties/${p.id}/location`} className="btn-outline flex-1 px-2 py-2 text-xs"><MapIcon size={14} /> Map</Link>
                      <button onClick={() => askDelete(p)} disabled={del.isPending} aria-label={`Delete ${p.title}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </ListerLayout>
  )
}