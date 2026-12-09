import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { Search, LocateFixed, Loader2, X, MapPin } from 'lucide-react'
import { toast } from 'react-toastify'

const KENYA_CENTER = [0.5, 37.9]
const LIMITS = { minLat: -4.9, maxLat: 5.2, minLng: 33.8, maxLng: 42.1 }
const inKenya = (lat, lng) =>
  lat >= LIMITS.minLat && lat <= LIMITS.maxLat && lng >= LIMITS.minLng && lng <= LIMITS.maxLng
const r6 = (n) => Math.round(n * 1e6) / 1e6

const pinIcon = L.divIcon({
  className: '',
  html: '<div style="width:26px;height:26px;border-radius:50%;background:#F5B301;border:4px solid #0B1F3A;box-shadow:0 2px 8px rgba(0,0,0,.45)"></div>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
})

// Place search uses OpenStreetMap Nominatim, only when the user presses Search
async function geocode(text) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=ke&q=${encodeURIComponent(text)}`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('Search failed')
  const rows = await res.json()
  return rows.map((r) => ({ name: r.display_name, lat: Number(r.lat), lng: Number(r.lon) }))
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.8 })
  }, [target, map])
  return null
}

function ClickToPlace({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) })
  return null
}

export default function LocationPicker({ value, onChange, hint, className = 'h-80' }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [locating, setLocating] = useState(false)
  const [fly, setFly] = useState(null)

  const place = (lat, lng, zoom) => {
    if (!inKenya(lat, lng)) {
      toast.error('That spot is outside Kenya. Pick a point inside the country.')
      return false
    }
    onChange({ lat: r6(lat), lng: r6(lng) })
    if (zoom) setFly({ lat, lng, zoom })
    return true
  }

  const search = async (text) => {
    const term = (text ?? q).trim()
    if (term.length < 3) return toast.info('Type at least 3 letters')
    setQ(term)
    setBusy(true)
    setResults(null)
    try {
      const rows = (await geocode(term)).filter((r) => inKenya(r.lat, r.lng))
      setResults(rows)
    } catch {
      toast.error('Place search is not available right now. Click the map to place the pin instead.')
    } finally {
      setBusy(false)
    }
  }

  const locate = () => {
    if (!navigator.geolocation) return toast.error('Location is not supported in this browser')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const { latitude, longitude, accuracy } = pos.coords
        const rough = accuracy > 500
        if (place(latitude, longitude, rough ? 13 : 17)) {
          toast.info(rough
            ? `Your device is only accurate to about ${Math.round(accuracy)} m. Drag the pin to the exact spot.`
            : 'Pin placed at your location. Drag it to fine-tune.')
        }
      },
      () => {
        setLocating(false)
        toast.error('Could not get your location. Check the browser permission.')
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9" placeholder="Search a place, e.g. Kilimani, Nairobi" value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search() } }}
            aria-label="Search for a place"
          />
        </div>
        <button type="button" className="btn-outline" onClick={() => search()} disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Search
        </button>
        <button type="button" className="btn-outline" onClick={locate} disabled={locating}>
          {locating ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />} My location
        </button>
      </div>

      {hint && !q && (
        <button type="button" onClick={() => search(hint)} className="text-sm font-semibold text-navy hover:text-accent-dark">
          Search for “{hint}” →
        </button>
      )}

      {results && (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white text-sm">
          {results.length === 0 ? (
            <li className="p-3 text-gray-500">No match in Kenya. Try a bigger area, or click the map.</li>
          ) : results.map((r) => (
            <li key={`${r.lat},${r.lng}`}>
              <button type="button" onClick={() => { place(r.lat, r.lng, 16); setResults(null) }}
                className="flex w-full items-start gap-2 p-3 text-left hover:bg-gray-50">
                <MapPin size={15} className="mt-0.5 shrink-0 text-gray-400" />
                <span className="line-clamp-2">{r.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <MapContainer
        center={value ? [value.lat, value.lng] : KENYA_CENTER}
        zoom={value ? 16 : 6}
        className={`${className} z-0 w-full rounded-xl`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FlyTo target={fly} />
        <ClickToPlace onPick={(lat, lng) => place(lat, lng)} />
        {value && (
          <Marker
            position={[value.lat, value.lng]} icon={pinIcon} draggable
            eventHandlers={{
              dragend: (e) => {
                const ll = e.target.getLatLng()
                if (!place(ll.lat, ll.lng)) e.target.setLatLng([value.lat, value.lng])
              },
            }}
          />
        )}
      </MapContainer>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        {value ? (
          <>
            <span>Pin at <strong className="text-gray-800">{value.lat.toFixed(5)}, {value.lng.toFixed(5)}</strong>. Drag it or click elsewhere to move it.</span>
            <button type="button" onClick={() => onChange(null)} className="flex items-center gap-1 font-semibold text-red-600 hover:underline">
              <X size={12} /> Remove pin
            </button>
          </>
        ) : (
          <span>Click the map to drop a pin, or search for a place above. Without a pin, your listing will not appear on the map.</span>
        )}
      </div>
    </div>
  )
}