import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'
let ORIGIN = ''
try { ORIGIN = new URL(API_URL).origin } catch { ORIGIN = '' }

/* ---------- dates ---------- */
// The API returns naive UTC timestamps ("2026-11-30T10:00:00", no "Z").
// Browsers read those as LOCAL time, which shows Kenyan users times 3h early.
export function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) return isNaN(value) ? null : value
  let s = String(value)
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
    s = s.replace(' ', 'T') + 'Z'
  }
  const d = new Date(s)
  return isNaN(d) ? null : d
}

const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

export const fmt = (v) => { const d = parseDate(v); return d ? dateTimeFmt.format(d) : '—' }
export const fmtDate = (v) => { const d = parseDate(v); return d ? dateFmt.format(d) : '—' }

export function timeAgo(v) {
  const d = parseDate(v)
  if (!d) return '—'
  const s = Math.round((Date.now() - d.getTime()) / 1000)
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const days = Math.round(h / 24)
  if (days < 30) return `${days}d ago`
  return fmtDate(d)
}

export function daysFromNow(v) {
  const d = parseDate(v)
  return d ? Math.ceil((d.getTime() - Date.now()) / 864e5) : null
}

export function fmtDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '—'
  const h = ms / 36e5
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`
  if (h < 48) return `${Math.round(h)}h`
  return `${(h / 24).toFixed(1)}d`
}

/* ---------- numbers ---------- */
export const kes = (n) =>
  `KSh ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
export const compact = (n) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n) || 0)
export const humanize = (s) => String(s ?? '').replaceAll('_', ' ')
export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'

/* ---------- errors / media ---------- */
export function errMsg(e, fallback = 'Something went wrong') {
  const d = e?.response?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d) && d[0]?.msg) return d[0].msg
  if (e?.response?.status === 403) return 'You do not have permission to do that'
  if (e?.response?.status === 429) return 'Too many requests, slow down a little'
  if (!e?.response && e?.request) return 'Cannot reach the server'
  return e?.message || fallback
}

export function mediaUrl(path) {
  if (!path) return ''
  if (/^(https?:|data:|blob:)/i.test(path)) return path
  return `${ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

/* ---------- hooks ---------- */
export function useDebounce(value, delay = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

/* ---------- bulk actions ---------- */
export async function runBulk(ids, fn) {
  const res = await Promise.allSettled(ids.map(fn))
  const ok = res.filter((r) => r.status === 'fulfilled').length
  return { ok, fail: ids.length - ok }
}

/* ---------- CSV export ---------- */
export function downloadCSV(filename, columns, rows) {
  const esc = (v) => {
    let s = v == null ? '' : String(v)
    if (/^(=|@|[+-](?!\d))/.test(s)) s = `'${s}` // block spreadsheet formula injection
    return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  const head = columns.map((c) => esc(c.label)).join(',')
  const body = rows.map((r) => columns.map((c) => esc(c.value(r))).join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + head + '\n' + body], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/* ---------- chart helpers ---------- */
export const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// One row per day for the last `days` days (gaps filled with 0).
export function buildDailySeries(items, getDate, getValue, days) {
  const map = new Map()
  const out = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const row = {
      key: dayKey(d),
      label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      value: 0,
      count: 0,
    }
    map.set(row.key, row)
    out.push(row)
  }
  for (const it of items || []) {
    const d = parseDate(getDate(it))
    const row = d && map.get(dayKey(d))
    if (row) { row.value += Number(getValue(it)) || 0; row.count += 1 }
  }
  return out
}

export function countBy(items, getKey) {
  const m = new Map()
  for (const it of items || []) {
    const k = getKey(it) ?? 'unknown'
    m.set(k, (m.get(k) || 0) + 1)
  }
  return [...m.entries()].map(([name, value]) => ({ name, value }))
}