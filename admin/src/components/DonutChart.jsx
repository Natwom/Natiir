import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { tooltipStyle } from './ChartCard'

export default function DonutChart({ data, centerLabel = 'total' }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  if (!total) {
    return <div className="flex h-56 items-center justify-center text-sm text-gray-400">No data yet</div>
  }
  return (
    <div>
      <div className="relative mx-auto h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data.filter((d) => d.value > 0)} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="100%" paddingAngle={2} stroke="none">
              {data.filter((d) => d.value > 0).map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-navy">{total.toLocaleString()}</span>
          <span className="text-[11px] text-gray-500">{centerLabel}</span>
        </div>
      </div>
      <ul className="mt-4 space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
            <span className="flex-1 truncate capitalize text-gray-600">{String(d.name).replaceAll('_', ' ')}</span>
            <span className="font-semibold text-gray-900">{d.value.toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}