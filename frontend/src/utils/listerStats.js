import { CATEGORIES } from './kenya'

export const STATUS = {
  published: { label: 'Published', color: '#16a34a', pill: 'bg-green-100 text-green-700' },
  pending_approval: { label: 'Pending approval', color: '#F5B301', pill: 'bg-yellow-100 text-yellow-700' },
  rejected: { label: 'Rejected', color: '#dc2626', pill: 'bg-red-100 text-red-700' },
  draft: { label: 'Draft', color: '#9ca3af', pill: 'bg-gray-100 text-gray-700' },
  suspended: { label: 'Suspended', color: '#7c3aed', pill: 'bg-purple-100 text-purple-700' },
  sold: { label: 'Sold', color: '#0B1F3A', pill: 'bg-blue-100 text-blue-700' },
  rented: { label: 'Rented', color: '#0ea5e9', pill: 'bg-sky-100 text-sky-700' },
  archived: { label: 'Archived', color: '#6b7280', pill: 'bg-gray-100 text-gray-600' },
}
export const STATUS_ORDER = Object.keys(STATUS)
export const statusOf = (s) =>
  STATUS[s] || { label: String(s || '').replaceAll('_', ' '), color: '#9ca3af', pill: 'bg-gray-100 text-gray-700' }

export const VIEWING = {
  requested: { label: 'Requested', color: '#F5B301' },
  confirmed: { label: 'Confirmed', color: '#2563eb' },
  completed: { label: 'Completed', color: '#16a34a' },
  cancelled: { label: 'Cancelled', color: '#9ca3af' },
}

const CAT_LABEL = Object.fromEntries(CATEGORIES)
const pad = (n) => String(n).padStart(2, '0')

// The API sends UTC times without a "Z", so add it before parsing
export function parseUtc(s) {
  if (!s) return null
  const text = /[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`
  const d = new Date(text)
  return Number.isNaN(d.getTime()) ? null : d
}

export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const kes = (n) => `KSh ${Number(n || 0).toLocaleString()}`

export function enquirySeries(enquiries, days = 30) {
  const counts = {}
  for (const e of enquiries) {
    const d = parseUtc(e.created_at)
    if (d) counts[dayKey(d)] = (counts[dayKey(d)] || 0) + 1
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const out = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    out.push({
      date: dayKey(d),
      label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
      count: counts[dayKey(d)] || 0,
    })
  }
  return out
}

export function enquiriesByProperty(enquiries, top = 5) {
  const map = new Map()
  for (const e of enquiries) {
    const row = map.get(e.property_id) || { id: e.property_id, name: e.property_title || `#${e.property_id}`, value: 0 }
    row.value += 1
    map.set(e.property_id, row)
  }
  return [...map.values()].sort((a, b) => b.value - a.value).slice(0, top)
}

export function listingsByStatus(listings) {
  return STATUS_ORDER
    .map((key) => ({ key, name: STATUS[key].label, color: STATUS[key].color, value: listings.filter((p) => p.status === key).length }))
    .filter((r) => r.value > 0)
}

export function listingsByCategory(listings, top = 6) {
  const map = {}
  for (const p of listings) map[p.category] = (map[p.category] || 0) + 1
  return Object.entries(map)
    .map(([k, value]) => ({ name: CAT_LABEL[k] || String(k).replaceAll('_', ' '), value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, top)
}

export function viewingsByStatus(viewings) {
  return Object.entries(VIEWING).map(([key, m]) => ({
    key, name: m.label, color: m.color, value: viewings.filter((v) => v.status === key).length,
  }))
}

export function upcomingViewings(viewings, top = 5) {
  const now = Date.now()
  return viewings
    .filter((v) => (v.status === 'requested' || v.status === 'confirmed'))
    .map((v) => ({ ...v, when: parseUtc(v.scheduled_at) }))
    .filter((v) => v.when && v.when.getTime() >= now)
    .sort((a, b) => a.when - b.when)
    .slice(0, top)
}