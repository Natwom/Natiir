import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity, Download, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api/queries'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard, { COLORS, SERIES, axisTick, tooltipStyle } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import SearchInput from '../components/SearchInput'
import { buildDailySeries, countBy, downloadCSV, fmt, humanize, parseDate } from '../utils'

const EMPTY = []

const tone = (action = '') =>
  /approve|activate|verified/.test(action)
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
    : /reject|suspend/.test(action)
      ? 'bg-red-50 text-red-700 ring-red-600/20'
      : 'bg-blue-50 text-blue-700 ring-blue-600/20'

export default function AuditLogs() {
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('all')
  const [resource, setResource] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-audit'], queryFn: api.audit })
  const all = data ?? EMPTY

  const actions = useMemo(() => [...new Set(all.map((a) => a.action))].sort(), [all])
  const resources = useMemo(() => [...new Set(all.map((a) => a.resource).filter(Boolean))].sort(), [all])

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase()
    const f = from ? new Date(`${from}T00:00:00`).getTime() : null
    const t = to ? new Date(`${to}T23:59:59.999`).getTime() : null
    return all.filter((a) => {
      const ts = parseDate(a.created_at)?.getTime()
      if (f && (!ts || ts < f)) return false
      if (t && (!ts || ts > t)) return false
      return (action === 'all' || a.action === action) &&
        (resource === 'all' || a.resource === resource) &&
        (!s || `${a.actor_id} ${a.action} ${a.resource || ''} ${a.resource_id ?? ''} ${a.detail || ''}`.toLowerCase().includes(s))
    })
  }, [all, search, action, resource, from, to])

  const perDay = useMemo(() => buildDailySeries(rows, (a) => a.created_at, () => 1, 14), [rows])
  const actionData = countBy(rows, (a) => a.action).sort((x, y) => y.value - x.value).slice(0, 6).map((d, i) => ({ ...d, color: SERIES[i % SERIES.length] }))
  const approvals = rows.filter((a) => /approve|activate|verified/.test(a.action)).length
  const denials = rows.filter((a) => /reject|suspend/.test(a.action)).length
  const admins = new Set(rows.map((a) => a.actor_id)).size

  const columns = [
    { label: 'When', sortValue: (a) => parseDate(a.created_at)?.getTime(), render: (a) => <span className="whitespace-nowrap text-gray-500">{fmt(a.created_at)}</span> },
    { label: 'Actor', sortValue: (a) => a.actor_id, render: (a) => `Admin #${a.actor_id}` },
    { label: 'Action', sortValue: (a) => a.action, render: (a) => <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${tone(a.action)}`}>{humanize(a.action)}</span> },
    { label: 'Resource', sortValue: (a) => a.resource, render: (a) => (a.resource ? <span className="capitalize">{a.resource} <span className="text-gray-400">#{a.resource_id ?? ''}</span></span> : '—') },
    { label: 'Detail', render: (a) => <span className="line-clamp-2 max-w-md text-gray-600">{a.detail || '—'}</span> },
  ]

  const exportCsv = () =>
    downloadCSV('natiir-audit-log.csv', [
      { label: 'When', value: (a) => fmt(a.created_at) }, { label: 'Actor', value: (a) => a.actor_id }, { label: 'Action', value: (a) => a.action },
      { label: 'Resource', value: (a) => a.resource }, { label: 'Resource ID', value: (a) => a.resource_id }, { label: 'Detail', value: (a) => a.detail },
    ], rows)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        subtitle="A record of every admin action (latest 500 events)."
        actions={<button className="btn-secondary" onClick={exportCsv} disabled={!rows.length}><Download size={15} /> Export CSV</button>}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Events" value={rows.length} icon={Activity} tone="navy" loading={isLoading} hint="For the current filters" />
        <StatCard label="Approvals & activations" value={approvals} icon={ShieldCheck} tone="green" loading={isLoading} />
        <StatCard label="Rejections & suspensions" value={denials} icon={ShieldAlert} tone="red" loading={isLoading} />
        <StatCard label="Active admins" value={admins} icon={Users} tone="accent" loading={isLoading} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Activity" subtitle="Events per day, last 14 days" loading={isLoading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={perDay} margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={20} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Events']} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" fill={COLORS.navy} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Top actions" loading={isLoading}><DonutChart data={actionData} centerLabel="events" /></ChartCard>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput className="w-full sm:w-64" value={search} onChange={setSearch} placeholder="Search logs" />
        <select className="input w-auto py-2" value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="all">All actions</option>
          {actions.map((a) => <option key={a} value={a}>{humanize(a)}</option>)}
        </select>
        <select className="input w-auto py-2" value={resource} onChange={(e) => setResource(e.target.value)}>
          <option value="all">All resources</option>
          {resources.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <input type="date" className="input w-auto py-2" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <span className="text-gray-400">–</span>
        <input type="date" className="input w-auto py-2" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </div>

      {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load the audit log.</p>}
      <DataTable columns={columns} rows={rows} loading={isLoading} pageSize={20} empty="No activity matches your filters" />
    </div>
  )
}