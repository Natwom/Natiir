export const COLORS = {
  navy: '#0B1F3A', navyLight: '#16325C', accent: '#F5B301', green: '#10B981',
  red: '#EF4444', blue: '#3B82F6', purple: '#8B5CF6', orange: '#F97316', slate: '#94A3B8',
}

export const SERIES = [COLORS.navy, COLORS.accent, COLORS.green, COLORS.blue, COLORS.purple, COLORS.orange, COLORS.red, COLORS.slate]

export const statusColor = {
  success: COLORS.green, published: COLORS.green, verified: COLORS.green, active: COLORS.green, resolved: COLORS.green,
  failed: COLORS.red, rejected: COLORS.red, expired: COLORS.red, inactive: COLORS.red, suspended: COLORS.red,
  pending: COLORS.accent, pending_approval: COLORS.accent, new: COLORS.accent, expiring: COLORS.accent,
  initiated: COLORS.blue, under_review: COLORS.blue, read: COLORS.blue,
  more_info_required: COLORS.orange,
}

export const tooltipStyle = {
  borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 8px 24px rgba(11,31,58,.12)', fontSize: 12, padding: '8px 12px',
}

export const axisTick = { fontSize: 11, fill: '#9ca3af' }

export default function ChartCard({ title, subtitle, action, loading, className = '', children }) {
  return (
    <div className={`card p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-bold text-navy">{title}</h2>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {loading ? <div className="h-56 animate-pulse rounded-xl bg-gray-50" /> : children}
    </div>
  )
}