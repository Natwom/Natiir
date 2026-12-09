import { parseUtc } from './listerStats'

export const METHODS = [['cash', 'Cash'], ['mpesa', 'M-Pesa'], ['bank', 'Bank transfer'], ['other', 'Other']]
export const METHOD_LABEL = Object.fromEntries(METHODS)

const pad = (n) => String(n).padStart(2, '0')

export const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const thisMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export function fmtDate(v) {
  if (!v) return '—'
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : parseUtc(v)
  return d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}

export function monthLabel(p) {
  if (!/^\d{4}-\d{2}$/.test(p || '')) return p || '—'
  const [y, m] = p.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

// Months to choose from when recording a payment: the next one, this one, and the last 11
export function monthOptions() {
  const now = new Date()
  const out = []
  for (let i = -1; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const v = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
    out.push([v, monthLabel(v)])
  }
  return out
}

// One status for a lease, used for the pills and the filter tabs
export function leaseHealth(l) {
  if (l.status !== 'active') return { key: 'ended', label: 'Ended', tone: 'gray' }
  if (l.balance <= 0) return { key: 'paid', label: l.balance < 0 ? 'Paid ahead' : 'Paid up', tone: 'green' }
  if (l.balance > l.outstanding_this_period + 0.5) return { key: 'overdue', label: 'Overdue', tone: 'red' }
  if (l.paid_this_period > 0) return { key: 'partial', label: 'Part paid', tone: 'yellow' }
  return { key: 'due', label: 'Due', tone: 'yellow' }
}