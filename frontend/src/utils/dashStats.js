import { parseUtc } from './listerStats'

const pad = (n) => String(n).padStart(2, '0')

export const sum = (arr, fn) => arr.reduce((s, x) => s + Number(fn(x) || 0), 0)

export function median(nums) {
  if (!nums.length) return 0
  const s = [...nums].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function shortKes(n) {
  const v = Number(n) || 0
  if (v >= 1e6) return `${+(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M`
  if (v >= 1e3) return `${Math.round(v / 1e3)}K`
  return String(Math.round(v))
}

// Rent actually paid per month (successful M-Pesa rent payments), last N months
export function paymentsByMonth(payments, months = 6) {
  const now = new Date()
  const rows = []
  const index = {}
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
    index[key] = rows.length
    rows.push({ key, name: d.toLocaleDateString(undefined, { month: 'short' }), value: 0 })
  }
  for (const p of payments) {
    if (p.purpose !== 'rent' || p.status !== 'success') continue
    const d = parseUtc(p.created_at)
    if (!d) continue
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
    if (key in index) rows[index[key]].value += Number(p.amount)
  }
  return rows
}

const BANDS = [
  ['Under 2M', 0, 2e6], ['2M–5M', 2e6, 5e6], ['5M–10M', 5e6, 1e7],
  ['10M–25M', 1e7, 2.5e7], ['25M–50M', 2.5e7, 5e7], ['50M+', 5e7, Infinity],
]

export function priceBands(listings) {
  return BANDS.map(([name, lo, hi]) => ({
    name,
    value: listings.filter((p) => Number(p.price) >= lo && Number(p.price) < hi).length,
  }))
}

// Median asking price for the places that have the most listings
export function medianBy(listings, key, top = 6) {
  const groups = {}
  for (const p of listings) {
    const k = p[key]
    if (!k) continue
    ;(groups[k] ||= []).push(Number(p.price))
  }
  return Object.entries(groups)
    .map(([name, prices]) => ({ name, value: median(prices), count: prices.length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, top)
}