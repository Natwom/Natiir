import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlarmClock, BadgeDollarSign, CheckCircle2, Download, XCircle } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api/queries'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard, { COLORS, SERIES, axisTick, tooltipStyle } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import Badge from '../components/Badge'
import Tabs from '../components/Tabs'
import SearchInput from '../components/SearchInput'
import { countBy, daysFromNow, downloadCSV, fmtDate, parseDate } from '../utils'

const EMPTY = []

const stateOf = (s) => {
  if (!s.is_active) return 'inactive'
  const d = daysFromNow(s.expires_at)
  if (d === null) return 'active'
  if (d < 0) return 'expired'
  return d <= 7 ? 'expiring' : 'active'
}

export default function Subscriptions() {
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-subscriptions'], queryFn: api.subscriptions })
  const all = data ?? EMPTY

  const withState = useMemo(() => all.map((s) => ({ ...s, state: stateOf(s) })), [all])
  const count = (...st) => withState.filter((s) => st.includes(s.state)).length

  const tabs = [
    { value: 'all', label: 'All', count: withState.length },
    { value: 'active', label: 'Active', count: count('active', 'expiring') },
    { value: 'expiring', label: 'Expiring soon', count: count('expiring') },
    { value: 'ended', label: 'Expired / inactive', count: count('expired', 'inactive') },
  ]

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase()
    return withState.filter((x) => {
      const okTab = tab === 'all' || (tab === 'active' && ['active', 'expiring'].includes(x.state)) || (tab === 'expiring' && x.state === 'expiring') || (tab === 'ended' && ['expired', 'inactive'].includes(x.state))
      return okTab && (!s || `${x.user_id} ${x.plan || ''}`.toLowerCase().includes(s))
    })
  }, [withState, tab, search])

  const planData = countBy(withState.filter((x) => ['active', 'expiring'].includes(x.state)), (x) => x.plan || 'Unknown').map((d, i) => ({ ...d, color: SERIES[i % SERIES.length] }))

  const upcoming = useMemo(() => {
    const buckets = [
      { label: 'This week', value: 0 }, { label: 'Next week', value: 0 }, { label: 'Week 3', value: 0 }, { label: 'Week 4', value: 0 },
    ]
    for (const s of withState) {
      if (!s.is_active) continue
      const d = daysFromNow(s.expires_at)
      if (d !== null && d >= 0 && d < 28) buckets[Math.floor(d / 7)].value += 1
    }
    return buckets
  }, [withState])

  const exportCsv = () =>
    downloadCSV('natiir-subscriptions.csv', [
      { label: 'ID', value: (s) => s.id }, { label: 'User', value: (s) => s.user_id }, { label: 'Plan', value: (s) => s.plan },
      { label: 'Starts', value: (s) => fmtDate(s.starts_at) }, { label: 'Expires', value: (s) => fmtDate(s.expires_at) }, { label: 'State', value: (s) => s.state },
    ], rows)

  const columns = [
    { label: 'ID', key: 'id', render: (s) => <span className="font-medium">#{s.id}</span> },
    { label: 'User', sortValue: (s) => s.user_id, render: (s) => `#${s.user_id}` },
    { label: 'Plan', sortValue: (s) => s.plan, render: (s) => <span className="font-medium">{s.plan || '—'}</span> },
    { label: 'Starts', sortValue: (s) => parseDate(s.starts_at)?.getTime(), render: (s) => fmtDate(s.starts_at) },
    { label: 'Expires', sortValue: (s) => parseDate(s.expires_at)?.getTime(), render: (s) => fmtDate(s.expires_at) },
    {
      label: 'Time left', sortValue: (s) => daysFromNow(s.expires_at) ?? 99999,
      render: (s) => {
        const d = daysFromNow(s.expires_at)
        if (d === null) return <span className="text-gray-300">—</span>
        if (d < 0) return <span className="text-red-600">Ended {Math.abs(d)}d ago</span>
        return <span className={d <= 7 ? 'font-semibold text-amber-600' : 'text-gray-600'}>{d === 0 ? 'Today' : `${d} day${d === 1 ? '' : 's'}`}</span>
      },
    },
    { label: 'Status', sortValue: (s) => s.state, render: (s) => <Badge value={s.state} /> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscriptions"
        subtitle="Who is subscribed, to what, and when it ends."
        actions={<button className="btn-secondary" onClick={exportCsv} disabled={!rows.length}><Download size={15} /> Export CSV</button>}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total subscriptions" value={withState.length} icon={BadgeDollarSign} tone="navy" loading={isLoading} />
        <StatCard label="Active" value={count('active', 'expiring')} icon={CheckCircle2} tone="green" loading={isLoading} />
        <StatCard label="Expiring in 7 days" value={count('expiring')} icon={AlarmClock} tone="accent" loading={isLoading} hint="Good time to nudge renewals" />
        <StatCard label="Expired / inactive" value={count('expired', 'inactive')} icon={XCircle} tone="red" loading={isLoading} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Upcoming expirations" subtitle="Active subscriptions ending in the next 4 weeks" loading={isLoading}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={upcoming} margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Expiring']} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" fill={COLORS.accent} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Subscribers by plan" loading={isLoading}><DonutChart data={planData} centerLabel="active" /></ChartCard>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} value={tab} onChange={setTab} />
        <SearchInput className="w-full sm:w-64" value={search} onChange={setSearch} placeholder="Search user ID or plan" />
      </div>

      {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load subscriptions.</p>}
      <DataTable columns={columns} rows={rows} loading={isLoading} empty="No subscriptions here" />
    </div>
  )
}