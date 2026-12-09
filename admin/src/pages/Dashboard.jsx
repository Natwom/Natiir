import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight, BadgeDollarSign, Building2, Clock, Mail, MessageSquare, RefreshCw, ShieldCheck, Users, Wallet,
} from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api/queries'
import { useAdminAuth } from '../contexts/AdminAuthContext'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard, { COLORS, SERIES, axisTick, statusColor, tooltipStyle } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import Tabs from '../components/Tabs'
import { buildDailySeries, compact, countBy, kes, mediaUrl, parseDate, timeAgo } from '../utils'

const EMPTY = []
const RANGES = [{ value: 7, label: '7d' }, { value: 30, label: '30d' }, { value: 90, label: '90d' }]

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function Attention({ to, icon: Icon, label, value }) {
  const hot = value > 0
  return (
    <Link to={to} className={`flex items-center gap-3 rounded-xl border p-4 transition hover:shadow-md ${hot ? 'border-accent/40 bg-accent/10' : 'border-gray-200 bg-white'}`}>
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${hot ? 'bg-accent text-navy' : 'bg-gray-100 text-gray-400'}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold leading-none text-navy">{value}</p>
        <p className="mt-1 truncate text-xs text-gray-500">{label}</p>
      </div>
      <ArrowRight size={16} className="text-gray-300" />
    </Link>
  )
}

export default function Dashboard() {
  const { admin } = useAdminAuth()
  const qc = useQueryClient()
  const fetching = useIsFetching()
  const [range, setRange] = useState(30)

  const stats = useQuery({ queryKey: ['admin-stats'], queryFn: api.stats, refetchInterval: 30000 })
  const payments = useQuery({ queryKey: ['admin-payments'], queryFn: api.payments })
  const subs = useQuery({ queryKey: ['admin-subscriptions'], queryFn: api.subscriptions })
  const users = useQuery({ queryKey: ['admin-users', ''], queryFn: () => api.users('') })
  const audit = useQuery({ queryKey: ['admin-audit'], queryFn: api.audit })
  const pending = useQuery({ queryKey: ['admin-listings', 'pending-preview'], queryFn: api.pendingListings })
  const msgs = useQuery({ queryKey: ['admin-msg-summary'], queryFn: api.messageSummary, refetchInterval: 60000 })

  const s = stats.data || {}
  const pay = payments.data ?? EMPTY
  const subList = subs.data ?? EMPTY
  const userList = users.data ?? EMPTY

  const success = useMemo(() => pay.filter((p) => p.status === 'success'), [pay])

  const revenueSeries = useMemo(() => buildDailySeries(success, (p) => p.created_at, (p) => p.amount, range), [success, range])
  const rangeTotal = revenueSeries.reduce((a, d) => a + d.value, 0)

  const delta = useMemo(() => {
    const ms = range * 864e5
    const now = Date.now()
    let cur = 0, prev = 0
    for (const p of success) {
      const t = parseDate(p.created_at)?.getTime()
      if (!t) continue
      if (t > now - ms) cur += Number(p.amount) || 0
      else if (t > now - 2 * ms) prev += Number(p.amount) || 0
    }
    return prev > 0 ? ((cur - prev) / prev) * 100 : null
  }, [success, range])

  const finished = pay.filter((p) => p.status === 'success' || p.status === 'failed')
  const successRate = finished.length ? Math.round((success.length / finished.length) * 100) : null
  const failed7 = pay.filter((p) => p.status === 'failed' && Date.now() - (parseDate(p.created_at)?.getTime() || 0) < 7 * 864e5).length

  const signups = useMemo(() => buildDailySeries(userList, (u) => u.created_at, () => 1, 14), [userList])
  const signups7 = signups.slice(-7).reduce((a, d) => a + d.value, 0)

  const listingData = Object.entries(s.listings_by_status || {}).map(([name, value]) => ({
    name, value, color: statusColor[name] || COLORS.slate,
  }))
  const payStatusData = countBy(pay, (p) => p.status).map((d) => ({ ...d, color: statusColor[d.name] || COLORS.slate }))
  const planData = countBy(subList.filter((x) => x.is_active), (x) => x.plan || 'Unknown').map((d, i) => ({ ...d, color: SERIES[i % SERIES.length] }))

  const firstName = (admin?.full_name || '').split(' ')[0] || 'Admin'
  const pendingRows = (pending.data ?? EMPTY).slice(0, 5)
  const activity = (audit.data ?? EMPTY).slice(0, 8)

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        subtitle="Here is what is happening on the platform."
        actions={
          <button className="btn-secondary" onClick={() => qc.invalidateQueries()}>
            <RefreshCw size={15} className={fetching ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Attention to="/listings" icon={Building2} label="Listings awaiting approval" value={s.pending_listings || 0} />
        <Attention to="/verifications" icon={ShieldCheck} label="Verifications to review" value={s.pending_verifications || 0} />
        <Attention to="/messages" icon={Mail} label="Unread messages" value={msgs.data?.new || 0} />
        <Attention to="/payments" icon={Wallet} label="Failed payments (7 days)" value={failed7} />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total users" value={(s.total_users ?? 0).toLocaleString()} icon={Users} tone="navy" loading={stats.isLoading} hint={`+${signups7} in the last 7 days`} />
        <StatCard label="Published listings" value={(s.published ?? 0).toLocaleString()} icon={Building2} tone="green" loading={stats.isLoading} hint={`of ${s.total_properties ?? 0} total`} to="/listings" />
        <StatCard label="Payment volume" value={kes(s.payment_volume)} icon={Wallet} tone="accent" loading={stats.isLoading} hint={successRate !== null ? `${successRate}% payment success rate` : undefined} to="/payments" />
        <StatCard label="Active subscriptions" value={(s.active_subscriptions ?? 0).toLocaleString()} icon={BadgeDollarSign} tone="purple" loading={stats.isLoading} to="/subscriptions" hint={`${s.total_enquiries ?? 0} enquiries received`} />
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Revenue"
          loading={payments.isLoading}
          subtitle={`${kes(rangeTotal)} in the last ${range} days${delta !== null ? ` · ${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(0)}% vs previous period` : ''}`}
          action={<Tabs items={RANGES} value={range} onChange={setRange} />}
        >
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={revenueSeries} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.accent} stopOpacity={0.45} />
                  <stop offset="95%" stopColor={COLORS.accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} width={44} tickFormatter={compact} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [kes(v), 'Revenue']} />
              <Area type="monotone" dataKey="value" stroke={COLORS.accent} strokeWidth={2.5} fill="url(#revFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Listings by status" subtitle="All properties on the platform" loading={stats.isLoading}>
          <DonutChart data={listingData} centerLabel="listings" />
        </ChartCard>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="New signups" subtitle="Last 14 days" loading={users.isLoading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={signups} margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={20} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Signups']} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" fill={COLORS.navy} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Payment outcomes" subtitle="Latest 500 transactions" loading={payments.isLoading}>
          <DonutChart data={payStatusData} centerLabel="payments" />
        </ChartCard>

        <ChartCard title="Active plans" subtitle="Subscribers by plan" loading={subs.isLoading}>
          <DonutChart data={planData} centerLabel="active" />
        </ChartCard>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-navy">Awaiting approval</h2>
            <Link to="/listings" className="flex items-center gap-1 text-xs font-medium text-navy hover:underline">View all <ArrowRight size={12} /></Link>
          </div>
          {pendingRows.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">Nothing waiting. Great job.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {pendingRows.map((p) => (
                <li key={p.id}>
                  <Link to="/listings" className="flex items-center gap-3 py-3 hover:bg-gray-50">
                    {p.cover
                      ? <img src={mediaUrl(p.cover)} alt="" className="h-12 w-16 rounded-lg object-cover" />
                      : <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-gray-100 text-[10px] text-gray-400">No photo</div>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{p.title}</p>
                      <p className="truncate text-xs text-gray-500">{[p.town, p.county].filter(Boolean).join(', ')} · {kes(p.price)}</p>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-gray-400"><Clock size={12} />{timeAgo(p.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-navy">Recent admin activity</h2>
            <Link to="/audit" className="flex items-center gap-1 text-xs font-medium text-navy hover:underline">Audit log <ArrowRight size={12} /></Link>
          </div>
          {activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">No activity recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {activity.map((a) => (
                <li key={a.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy/10 text-navy"><MessageSquare size={14} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm capitalize text-gray-800">{a.action.replaceAll('_', ' ')}</p>
                    <p className="truncate text-xs text-gray-500">
                      Admin #{a.actor_id}{a.resource ? ` · ${a.resource} #${a.resource_id ?? ''}` : ''}{a.detail ? ` · ${a.detail}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-gray-400">{timeAgo(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}