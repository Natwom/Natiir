import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Banknote, CheckCircle2, Download, Receipt, XCircle } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api/queries'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard, { COLORS, SERIES, axisTick, statusColor, tooltipStyle } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import Badge from '../components/Badge'
import Tabs from '../components/Tabs'
import SearchInput from '../components/SearchInput'
import { buildDailySeries, compact, countBy, downloadCSV, fmt, kes, parseDate } from '../utils'

const EMPTY = []
const RANGES = [{ value: 7, label: '7d' }, { value: 30, label: '30d' }, { value: 90, label: '90d' }]

export default function Payments() {
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [range, setRange] = useState(30)

  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-payments'], queryFn: api.payments, refetchInterval: 60000 })
  const all = data ?? EMPTY

  // Everything except the status tab, so the tab counts and donut stay meaningful.
  const base = useMemo(() => {
    const s = search.trim().toLowerCase()
    const f = from ? new Date(`${from}T00:00:00`).getTime() : null
    const t = to ? new Date(`${to}T23:59:59.999`).getTime() : null
    return all.filter((p) => {
      const ts = parseDate(p.created_at)?.getTime()
      if (f && (!ts || ts < f)) return false
      if (t && (!ts || ts > t)) return false
      return !s || `${p.id} ${p.user_id} ${p.phone || ''} ${p.purpose || ''} ${p.mpesa_receipt || ''}`.toLowerCase().includes(s)
    })
  }, [all, search, from, to])

  const rows = useMemo(() => (status === 'all' ? base : base.filter((p) => p.status === status)), [base, status])

  const statuses = useMemo(() => [...new Set(all.map((p) => p.status))], [all])
  const tabs = [{ value: 'all', label: 'All', count: base.length }, ...statuses.map((s) => ({ value: s, label: s.replaceAll('_', ' '), count: base.filter((p) => p.status === s).length }))]

  const success = rows.filter((p) => p.status === 'success')
  const volume = success.reduce((a, p) => a + p.amount, 0)
  const failed = rows.filter((p) => p.status === 'failed').length
  const avg = success.length ? volume / success.length : 0

  const series = useMemo(() => buildDailySeries(success, (p) => p.created_at, (p) => p.amount, range), [success, range])
  const purposeData = countBy(success, (p) => p.purpose || 'other').map((d, i) => ({ ...d, color: SERIES[i % SERIES.length] }))
  const statusData = countBy(base, (p) => p.status).map((d) => ({ ...d, color: statusColor[d.name] || COLORS.slate }))

  const columns = [
    { label: 'ID', key: 'id', render: (p) => <span className="font-medium">#{p.id}</span> },
    { label: 'User', sortValue: (p) => p.user_id, render: (p) => `#${p.user_id}` },
    { label: 'Amount', sortValue: (p) => p.amount, render: (p) => <span className="whitespace-nowrap font-semibold text-gray-900">{kes(p.amount)}</span> },
    { label: 'Phone', key: 'phone' },
    { label: 'Purpose', sortValue: (p) => p.purpose, render: (p) => <span className="capitalize">{(p.purpose || '—').replaceAll('_', ' ')}</span> },
    { label: 'Status', sortValue: (p) => p.status, render: (p) => <Badge value={p.status} /> },
    { label: 'Receipt', render: (p) => (p.mpesa_receipt ? <span className="font-mono text-xs">{p.mpesa_receipt}</span> : <span className="text-gray-300">—</span>) },
    { label: 'Date', sortValue: (p) => parseDate(p.created_at)?.getTime(), render: (p) => <span className="whitespace-nowrap text-gray-500">{fmt(p.created_at)}</span> },
  ]

  const exportCsv = () =>
    downloadCSV('natiir-payments.csv', [
      { label: 'ID', value: (p) => p.id }, { label: 'User', value: (p) => p.user_id }, { label: 'Amount (KES)', value: (p) => p.amount },
      { label: 'Phone', value: (p) => p.phone }, { label: 'Purpose', value: (p) => p.purpose }, { label: 'Status', value: (p) => p.status },
      { label: 'M-Pesa receipt', value: (p) => p.mpesa_receipt }, { label: 'Date', value: (p) => fmt(p.created_at) },
    ], rows)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        subtitle="M-Pesa transactions across the platform (latest 500)."
        actions={<button className="btn-secondary" onClick={exportCsv} disabled={!rows.length}><Download size={15} /> Export CSV</button>}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Successful volume" value={kes(volume)} icon={Banknote} tone="accent" loading={isLoading} hint="For the current filters" />
        <StatCard label="Successful payments" value={success.length} icon={CheckCircle2} tone="green" loading={isLoading} />
        <StatCard label="Failed payments" value={failed} icon={XCircle} tone="red" loading={isLoading} />
        <StatCard label="Average payment" value={kes(Math.round(avg))} icon={Receipt} tone="navy" loading={isLoading} />
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" title="Revenue trend" subtitle="Successful payments by day" loading={isLoading}
          action={<Tabs items={RANGES} value={range} onChange={setRange} />}>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={series} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="payFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.navy} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={COLORS.navy} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} width={44} tickFormatter={compact} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v, n, p) => [kes(v), `${p.payload.count} payment${p.payload.count === 1 ? '' : 's'}`]} />
              <Area type="monotone" dataKey="value" stroke={COLORS.navy} strokeWidth={2.5} fill="url(#payFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <div className="grid gap-4">
          <ChartCard title="Revenue by purpose" loading={isLoading}><DonutChart data={purposeData} centerLabel="paid" /></ChartCard>
        </div>
      </section>

      <ChartCard title="Status breakdown" subtitle="Respects search and date filters" loading={isLoading}>
        <div className="mx-auto max-w-xs"><DonutChart data={statusData} centerLabel="payments" /></div>
      </ChartCard>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} value={status} onChange={setStatus} />
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput className="w-56" value={search} onChange={setSearch} placeholder="Phone, receipt, purpose…" />
          <input type="date" className="input w-auto py-2" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <span className="text-gray-400">–</span>
          <input type="date" className="input w-auto py-2" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          {(from || to) && <button className="text-xs text-gray-500 hover:text-gray-800" onClick={() => { setFrom(''); setTo('') }}>Clear dates</button>}
        </div>
      </div>

      {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load payments.</p>}
      <DataTable columns={columns} rows={rows} loading={isLoading} empty="No payments match your filters" />
    </div>
  )
}