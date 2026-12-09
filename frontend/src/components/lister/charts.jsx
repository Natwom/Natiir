import { useId } from 'react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts'

const tick = { fontSize: 11, fill: '#6b7280' }
const trunc = (s, n = 14) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : s)

export function Empty({ text = 'No data yet' }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-lg bg-gray-50 px-4 text-center text-sm text-gray-400">
      {text}
    </div>
  )
}

export function ChartCard({ title, subtitle, loading, className = '', children }) {
  return (
    <section className={`card p-5 ${className}`}>
      <h2 className="font-bold text-navy">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
      <div className="mt-4">
        {loading ? <div className="h-40 animate-pulse rounded-lg bg-gray-100" /> : children}
      </div>
    </section>
  )
}

export function Donut({ data, centerLabel = 'Total', emptyText }) {
  const rows = data.filter((d) => d.value > 0)
  const total = rows.reduce((s, d) => s + d.value, 0)
  if (!total) return <Empty text={emptyText} />
  return (
    <div>
      <div className="relative h-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={52} outerRadius={74}
              paddingAngle={rows.length > 1 ? 2 : 0} stroke="none">
              {rows.map((r) => <Cell key={r.key || r.name} fill={r.color} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-navy">{total}</span>
          <span className="text-xs text-gray-500">{centerLabel}</span>
        </div>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {rows.map((r) => (
          <li key={r.key || r.name} className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-gray-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />
              {r.name}
            </span>
            <span className="font-semibold text-navy">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TrendArea({ data, emptyText }) {
  const gid = useId().replace(/:/g, '')
  const total = data.reduce((s, d) => s + d.count, 0)
  if (!total) return <Empty text={emptyText} />
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5B301" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#F5B301" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={tick} minTickGap={28} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={tick} />
          <Tooltip formatter={(v) => [v, 'Enquiries']} />
          <Area type="monotone" dataKey="count" stroke="#D99E00" strokeWidth={2.5} fill={`url(#${gid})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function HBars({ data, color = '#0B1F3A', unit = '', emptyText }) {
  if (!data.length) return <Empty text={emptyText} />
  const height = Math.max(150, data.length * 42 + 16)
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, left: 0, bottom: 0 }}>
          <XAxis type="number" allowDecimals={false} hide />
          <YAxis type="category" dataKey="name" width={112} tickLine={false} axisLine={false}
            tick={{ fontSize: 12, fill: '#374151' }} tickFormatter={(s) => trunc(s, 16)} />
          <Tooltip cursor={{ fill: '#f3f4f6' }} formatter={(v) => [v, unit]} />
          <Bar dataKey="value" fill={color} radius={[0, 6, 6, 0]} barSize={18}
            label={{ position: 'right', fontSize: 12, fill: '#374151' }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function StackedBars({ data, emptyText }) {
  if (!data.length) return <Empty text={emptyText} />
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={tick} tickFormatter={(s) => trunc(s, 12)} />
          <YAxis tickLine={false} axisLine={false} tick={tick}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}K` : v)} />
          <Tooltip formatter={(v, n) => [`KSh ${Number(v).toLocaleString()}`, n]} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="paid" name="Paid" stackId="rent" fill="#16a34a" />
          <Bar dataKey="outstanding" name="Outstanding" stackId="rent" fill="#dc2626" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}