import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { Empty } from '../lister/charts'

const tick = { fontSize: 11, fill: '#6b7280' }
const trunc = (s, n = 12) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : s)
const axis = (v) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${Math.round(v / 1e3)}K` : v)

export default function Columns({ data, color = '#0B1F3A', money = false, unit = '', emptyText, height = 240 }) {
  if (!data.some((d) => d.value > 0)) return <Empty text={emptyText} />
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={tick} tickFormatter={(s) => trunc(s)} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={tick} tickFormatter={money ? axis : undefined} />
          <Tooltip cursor={{ fill: '#f3f4f6' }}
            formatter={(v) => [money ? `KSh ${Number(v).toLocaleString()}` : v, unit || (money ? 'Amount' : 'Count')]} />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}