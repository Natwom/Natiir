import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { BedDouble, Bath, MapPin, Square } from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import MapView from '../components/MapView'
import { errorText } from '../utils/errors'
import { mediaUrl } from '../utils/media'

const approx = (n) => (n == null ? null : Math.round(n * 100) / 100) // ~1 km precision

export default function PropertyDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const [message, setMessage] = useState('')
  const [when, setWhen] = useState('')
  const [active, setActive] = useState(0)

  const { data: p, isLoading } = useQuery({
    queryKey: ['property', id],
    queryFn: () => client.get(`/properties/${id}`).then((r) => r.data),
  })

  const enquiry = useMutation({
    mutationFn: () => client.post('/enquiries', { property_id: Number(id), message }),
    onSuccess: () => { toast.success('Enquiry sent!'); setMessage('') },
    onError: (e) => toast.error(errorText(e, 'Failed to send')),
  })

  const viewing = useMutation({
    mutationFn: () => client.post('/viewings', {
      property_id: Number(id), scheduled_at: new Date(when).toISOString(),
    }),
    onSuccess: () => { toast.success('Viewing requested!'); setWhen('') },
    onError: (e) => toast.error(errorText(e, 'Failed to request viewing')),
  })

  if (isLoading) return <p className="p-10 text-center">Loading…</p>
  if (!p) return <p className="p-10 text-center">Property not found.</p>

  const images = p.images || []
  const main = mediaUrl(images[active]?.url || images[0]?.url) || 'https://placehold.co/800x500?text=NATIIR'
  const lat = approx(p.latitude)
  const lng = approx(p.longitude)

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <img src={main} alt={p.title} className="w-full h-96 object-cover rounded-2xl" />
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((img, i) => (
                <button key={img.id} onClick={() => setActive(i)}
                  className={`shrink-0 overflow-hidden rounded-lg border-2 ${i === active ? 'border-accent' : 'border-transparent'}`}>
                  <img src={mediaUrl(img.url)} alt="" className="h-16 w-24 object-cover" />
                </button>
              ))}
            </div>
          )}

          <h1 className="text-3xl font-bold text-navy mt-6">{p.title}</h1>
          <p className="text-gray-500 flex items-center gap-1 mt-1">
            <MapPin size={16} /> {p.neighbourhood && `${p.neighbourhood}, `}{p.town}, {p.county}
          </p>
          <p className="text-3xl font-bold text-accent mt-4">
            KSh {Number(p.price).toLocaleString()}
            {p.listing_type === 'rent' && <span className="text-base"> /month</span>}
          </p>
          <div className="flex gap-6 mt-4 text-gray-600">
            {p.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble /> {p.bedrooms} Beds</span>}
            {p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath /> {p.bathrooms} Baths</span>}
            {p.size_sqm && <span className="flex items-center gap-1"><Square /> {p.size_sqm} m²</span>}
          </div>
          <h2 className="text-xl font-bold text-navy mt-8 mb-2">Description</h2>
          <p className="text-gray-700 whitespace-pre-line">{p.description || 'No description provided.'}</p>

          {p.video_url && (
            <>
              <h2 className="text-xl font-bold text-navy mt-8 mb-2">Video</h2>
              <video src={mediaUrl(p.video_url)} controls preload="metadata"
                className="w-full max-h-[28rem] rounded-2xl bg-black" />
            </>
          )}

          {p.amenities && (
            <>
              <h2 className="text-xl font-bold text-navy mt-6 mb-2">Amenities</h2>
              <div className="flex flex-wrap gap-2">
                {p.amenities.split(',').filter(Boolean).map((a) => (
                  <span key={a} className="bg-white border border-gray-200 rounded-full px-3 py-1 text-sm">{a.trim()}</span>
                ))}
              </div>
            </>
          )}
          {lat != null && lng != null && (
            <>
              <h2 className="text-xl font-bold text-navy mt-8 mb-2">Location</h2>
              <p className="text-xs text-gray-400 mb-2">Approximate location (within about 1 km) shown for privacy.</p>
              <MapView center={[lat, lng]} zoom={13}
                properties={[{ id: p.id, title: p.title, price: p.price, lat, lng }]} />
            </>
          )}
        </div>

        <div className="card p-6 h-fit sticky top-24">
          <h3 className="font-bold text-navy text-lg">Enquire about this property</h3>
          {user ? (
            <>
              <textarea className="input mt-4" rows="4" placeholder="Your message…"
                value={message} onChange={(e) => setMessage(e.target.value)} />
              <button className="btn-primary w-full mt-3"
                disabled={enquiry.isPending || !message.trim()}
                onClick={() => enquiry.mutate()}>
                {enquiry.isPending ? 'Sending…' : 'Send Enquiry'}
              </button>
              <hr className="my-5" />
              <label className="text-sm font-semibold">Request a viewing</label>
              <input type="datetime-local" className="input mt-2" value={when}
                onChange={(e) => setWhen(e.target.value)} />
              <button className="btn-outline w-full mt-3"
                disabled={viewing.isPending || !when}
                onClick={() => viewing.mutate()}>
                {viewing.isPending ? 'Requesting…' : 'Request viewing'}
              </button>
            </>
          ) : (
            <p className="text-sm text-gray-500 mt-2">
              <Link to="/login" className="text-accent font-semibold">Sign in</Link> to enquire or book a viewing.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}