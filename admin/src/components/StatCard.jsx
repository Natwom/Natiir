import { Link } from 'react-router-dom'

const tones = {
  accent: 'bg-accent/15 text-accent-dark',
  navy: 'bg-navy/10 text-navy',
  green: 'bg-emerald-50 text-emerald-600',
  blue: 'bg-blue-50 text-blue-600',
  red: 'bg-red-50 text-red-600',
  purple: 'bg-purple-50 text-purple-600',
}

export default function StatCard({ label, value, icon: Icon, hint, tone = 'accent', to, loading }) {
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-gray-500">{label}</p>
        {loading ? (
          <div className="mt-2 h-8 w-24 animate-pulse rounded bg-gray-100" />
        ) : (
          <p className="mt-1 truncate text-2xl font-bold text-navy sm:text-3xl">{value}</p>
        )}
        {hint && !loading && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
      </div>
      {Icon && (
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={20} />
        </div>
      )}
    </div>
  )
  return to ? (
    <Link to={to} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-md">{body}</Link>
  ) : (
    <div className="card p-5">{body}</div>
  )
}