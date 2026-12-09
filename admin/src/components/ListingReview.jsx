import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle, Bath, Bed, CheckCircle2, ExternalLink, Loader2, Mail, MapPin, Phone, Ruler, ShieldCheck, XCircle,
} from 'lucide-react'
import client from '../api/client'
import Modal from './Modal'
import Badge from './Badge'
import { fmt, kes, mediaUrl } from '../utils'

const toList = (a) => {
  if (!a) return []
  if (Array.isArray(a)) return a
  if (typeof a === 'string') {
    try { const j = JSON.parse(a); if (Array.isArray(j)) return j } catch { /* plain text */ }
    return a.split(',').map((s) => s.trim()).filter(Boolean)
  }
  if (typeof a === 'object') return Object.keys(a).filter((k) => a[k])
  return []
}

export default function ListingReview({ id, busy, onClose, onApprove, onReject }) {
  const [active, setActive] = useState(0)
  const { data: p, isLoading, isError } = useQuery({
    queryKey: ['admin-listing', id],
    queryFn: () => client.get(`/admin/listings/${id}`).then((r) => r.data),
  })
  useEffect(() => setActive(0), [id])

  const images = p?.images || []
  const amenities = toList(p?.amenities)
  const checks = p
    ? [
        { ok: images.length >= 3, text: `${images.length} photo${images.length === 1 ? '' : 's'} (3+ recommended)` },
        { ok: (p.description || '').trim().length >= 50, text: 'Description is detailed enough' },
        { ok: !!p.owner?.is_verified, text: 'Owner account is verified' },
        { ok: p.latitude != null && p.longitude != null, text: 'Map location is set' },
        { ok: !!p.video_url, text: 'Has a video walkthrough' },
      ]
    : []

  const facts = p
    ? [
        p.bedrooms != null && { icon: Bed, label: `${p.bedrooms} bed` },
        p.bathrooms != null && { icon: Bath, label: `${p.bathrooms} bath` },
        p.size_sqm != null && { icon: Ruler, label: `${p.size_sqm} m²` },
        p.land_size != null && { icon: Ruler, label: `Land ${p.land_size}` },
      ].filter(Boolean)
    : []

  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title={p?.title || 'Listing review'}
      subtitle={p ? `${p.reference} · submitted ${fmt(p.created_at)}` : undefined}
      footer={
        p && (
          <>
            <button className="btn-secondary" onClick={onClose}>Close</button>
            {p.status !== 'rejected' && (
              <button className="btn-outline-danger" disabled={busy} onClick={() => onReject(p.id)}>
                <XCircle size={16} /> Reject
              </button>
            )}
            {p.status !== 'published' && (
              <button className="btn-success" disabled={busy} onClick={() => onApprove(p.id)}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} Approve &amp; publish
              </button>
            )}
          </>
        )
      }
    >
      {isLoading && <div className="flex h-64 items-center justify-center text-gray-400"><Loader2 className="animate-spin" /></div>}
      {isError && <p className="py-10 text-center text-red-600">Could not load this listing.</p>}

      {p && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-3">
            {images.length ? (
              <>
                <img src={mediaUrl(images[active]?.url)} alt={p.title} className="aspect-video w-full rounded-xl bg-gray-100 object-cover" />
                {images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {images.map((im, i) => (
                      <button key={im.id ?? i} onClick={() => setActive(i)}
                        className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 transition ${i === active ? 'ring-accent' : 'ring-transparent opacity-70 hover:opacity-100'}`}>
                        <img src={mediaUrl(im.url)} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-xl bg-gray-100 text-gray-400">No photos uploaded</div>
            )}
            {p.video_url && <video src={mediaUrl(p.video_url)} controls preload="metadata" className="w-full rounded-xl bg-black" />}
            <div>
              <h3 className="mb-1 text-sm font-semibold text-navy">Description</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{p.description || 'No description provided.'}</p>
            </div>
            {amenities.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-semibold text-navy">Amenities</h3>
                <div className="flex flex-wrap gap-1.5">
                  {amenities.map((a) => <span key={String(a)} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600">{String(a)}</span>)}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-2">
            <div className="rounded-xl border border-gray-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-2xl font-bold text-navy">{kes(p.price)}</p>
                <Badge value={p.status} />
              </div>
              <p className="mt-1 text-xs capitalize text-gray-500">{[p.listing_type, p.category].filter(Boolean).join(' · ').replaceAll('_', ' ')}</p>
              <p className="mt-3 flex items-start gap-1.5 text-sm text-gray-600">
                <MapPin size={15} className="mt-0.5 shrink-0 text-gray-400" />
                {[p.neighbourhood, p.town, p.county].filter(Boolean).join(', ') || 'Location not set'}
              </p>
              {p.latitude != null && p.longitude != null && (
                <a href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`} target="_blank" rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-navy hover:underline">
                  Open in Google Maps <ExternalLink size={12} />
                </a>
              )}
              {facts.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-gray-100 pt-3 text-sm text-gray-600">
                  {facts.map(({ icon: Icon, label }) => (
                    <span key={label} className="flex items-center gap-1.5"><Icon size={15} className="text-gray-400" />{label}</span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-gray-200 p-4">
              <h3 className="mb-2 text-sm font-semibold text-navy">Review checklist</h3>
              <ul className="space-y-1.5 text-sm">
                {checks.map((c) => (
                  <li key={c.text} className={`flex items-center gap-2 ${c.ok ? 'text-gray-700' : 'text-amber-700'}`}>
                    {c.ok ? <CheckCircle2 size={15} className="text-emerald-500" /> : <AlertTriangle size={15} />}
                    {c.text}
                  </li>
                ))}
              </ul>
            </div>

            {p.owner && (
              <div className="rounded-xl border border-gray-200 p-4">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy">
                  Owner {p.owner.is_verified && <ShieldCheck size={15} className="text-emerald-500" />}
                </h3>
                <p className="text-sm font-medium text-gray-800">{p.owner.full_name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500"><Mail size={14} />{p.owner.email}</p>
                {p.owner.phone && <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500"><Phone size={14} />{p.owner.phone}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}