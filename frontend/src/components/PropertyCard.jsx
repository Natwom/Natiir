import { Link } from 'react-router-dom'
import { BedDouble, Bath, MapPin, Heart, Camera } from 'lucide-react'
import { mediaUrl } from '../utils/media'
import { useSaved } from '../hooks/useSaved'

const WEEK = 7 * 24 * 60 * 60 * 1000
const isNew = (d) => d && Date.now() - new Date(d).getTime() < WEEK

export default function PropertyCard({ property: p }) {
  const { isSaved, toggle } = useSaved()
  const saved = isSaved(p.id)
  const img = mediaUrl(p.images?.[0]?.url) || 'https://placehold.co/600x400?text=NATIIR'
  const place = [p.town, p.county].filter(Boolean).join(', ')
  const photos = p.images?.length || 0

  return (
    <Link to={`/property/${p.id}`}
      className="group card block overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-52 overflow-hidden bg-gray-100">
        <img src={img} alt={p.title} loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent" />

        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded bg-accent px-2 py-1 text-xs font-bold text-navy">
            {p.listing_type === 'rent' ? 'FOR RENT' : 'FOR SALE'}
          </span>
          {isNew(p.created_at) && (
            <span className="rounded bg-white/90 px-2 py-1 text-xs font-bold text-navy">NEW</span>
          )}
          {p.is_featured && (
            <span className="rounded bg-navy px-2 py-1 text-xs font-bold text-accent">FEATURED</span>
          )}
        </div>

        <button type="button" aria-label={saved ? 'Remove from saved' : 'Save property'}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(p.id) }}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow transition hover:scale-110">
          <Heart size={18} className={saved ? 'fill-red-500 text-red-500' : 'text-gray-600'} />
        </button>

        {photos > 1 && (
          <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
            <Camera size={12} /> {photos}
          </span>
        )}
      </div>

      <div className="p-4">
        <p className="text-lg font-bold text-navy">
          KSh {Number(p.price).toLocaleString()}
          {p.listing_type === 'rent' && <span className="text-sm font-normal text-gray-500"> /month</span>}
        </p>
        <h3 className="mt-1 line-clamp-1 font-semibold text-gray-900">{p.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
          <MapPin size={14} className="shrink-0" /> <span className="truncate">{place || 'Kenya'}</span>
        </p>
        <div className="mt-3 flex gap-4 border-t border-gray-100 pt-3 text-sm text-gray-600">
          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs capitalize">
            {String(p.category).replaceAll('_', ' ')}
          </span>
          {p.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble size={16} /> {p.bedrooms}</span>}
          {p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={16} /> {p.bathrooms}</span>}
        </div>
      </div>
    </Link>
  )
}