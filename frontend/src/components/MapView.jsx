import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import { mediaUrl } from '../utils/media'

const NAIROBI = [-1.2921, 36.8219]
const r4 = (n) => Math.round(n * 1e4) / 1e4
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

function short(price) {
  const n = Number(price)
  if (!Number.isFinite(n)) return ''
  if (n >= 1e6) return `${+(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`
  if (n >= 1e3) return `${Math.round(n / 1e3)}K`
  return String(Math.round(n))
}

const iconCache = new Map()
function pinIcon(label, active) {
  const key = `${label}|${active}`
  if (!iconCache.has(key)) {
    iconCache.set(key, L.divIcon({
      className: '',
      html: `<div class="price-pin${active ? ' price-pin--active' : ''}">${label}</div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
      popupAnchor: [0, -40],
    }))
  }
  return iconCache.get(key)
}

// Re-fits the map to the pins each time `signal` changes
function Fit({ points, signal }) {
  const map = useMap()
  useEffect(() => {
    if (!signal || points.length === 0) return
    if (points.length === 1) map.setView(points[0], 14)
    else map.fitBounds(points, { padding: [60, 60], maxZoom: 15 })
  }, [signal]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

// Reports the visible area to the parent after every move
function Bounds({ onChange }) {
  const map = useMap()
  useEffect(() => {
    if (!onChange) return undefined
    const emit = () => {
      const b = map.getBounds()
      onChange({
        sw_lat: r4(clamp(b.getSouth(), -90, 90)), sw_lng: r4(clamp(b.getWest(), -180, 180)),
        ne_lat: r4(clamp(b.getNorth(), -90, 90)), ne_lng: r4(clamp(b.getEast(), -180, 180)),
      })
    }
    map.on('moveend', emit)
    emit()
    return () => map.off('moveend', emit)
  }, [map, onChange])
  return null
}

export default function MapView({
  properties = [],
  center = NAIROBI,
  zoom = 12,
  className = 'h-[600px] w-full rounded-2xl',
  activeId = null,
  onSelect,
  onBoundsChange,
  mapRef,
  fitSignal = 0,
  me = null,
  scrollWheelZoom = true,
}) {
  const pins = properties.filter((p) => p.lat != null && p.lng != null)
  const points = pins.map((p) => [p.lat, p.lng])

  return (
    <MapContainer center={center} zoom={zoom} ref={mapRef} scrollWheelZoom={scrollWheelZoom}
      className={`${className} z-0`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Fit points={points} signal={fitSignal} />
      <Bounds onChange={onBoundsChange} />

      {pins.map((p) => {
        const active = activeId === p.id
        return (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={pinIcon(short(p.price), active)}
            zIndexOffset={active ? 1000 : 0}
            eventHandlers={{ click: () => onSelect?.(p.id) }}>
            <Popup>
              <div className="w-56">
                {p.cover && (
                  <img src={mediaUrl(p.cover)} alt="" className="h-28 w-full object-cover" />
                )}
                <div className="p-3 text-sm">
                  <p className="font-bold text-navy">
                    KSh {Number(p.price).toLocaleString()}
                    {p.type === 'rent' && <span className="font-normal text-gray-500"> /month</span>}
                  </p>
                  <p className="mt-0.5 line-clamp-1 font-semibold text-gray-900">{p.title}</p>
                  {(p.town || p.county) && (
                    <p className="text-xs text-gray-500">{[p.town, p.county].filter(Boolean).join(', ')}</p>
                  )}
                  <Link to={`/property/${p.id}`} className="mt-2 inline-block font-semibold text-navy underline">
                    View details
                  </Link>
                </div>
              </div>
            </Popup>
          </Marker>
        )
      })}

      {me && (
        <CircleMarker center={me} radius={8}
          pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }} />
      )}
    </MapContainer>
  )
}