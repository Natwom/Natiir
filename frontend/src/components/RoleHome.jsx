import { Link } from 'react-router-dom'
import DashboardShell from './DashboardShell'
import ListingsPanel, { useMyListings } from './ListingsPanel'
import InboxPanel from './InboxPanel'
import ActivityPanel from './ActivityPanel'
import LeasePanel from './LeasePanel'

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-2xl font-semibold text-gray-900">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-gray-500">{label}</div>
    </div>
  )
}

function ListingStats() {
  const { data } = useMyListings()
  const all = data || []
  const count = (s) => all.filter((p) => p.status === s).length
  return (
    <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
      <Stat label="Total listings" value={all.length} />
      <Stat label="Published" value={count('published')} />
      <Stat label="Pending approval" value={count('pending_approval')} />
      <Stat label="Rejected" value={count('rejected')} />
    </div>
  )
}

export default function RoleHome({
  title, subtitle, actions = [], showListings = false, activity = false, leases = false,
}) {
  return (
    <DashboardShell title={title} subtitle={subtitle}>
      {showListings && <ListingStats />}

      <h2 className="mb-3 text-lg font-semibold text-gray-900">Quick actions</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {actions.map((a) => (
          <Link key={a.to} to={a.to}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-gray-400">
            <div className="font-medium text-gray-900">{a.title}</div>
            <div className="mt-1 text-sm text-gray-500">{a.desc}</div>
          </Link>
        ))}
      </div>

      {leases && <LeasePanel />}

      {showListings && (
        <>
          <div className="mb-3 mt-8 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent listings</h2>
            <Link to="/dashboard/landlord/properties" className="text-sm font-medium text-navy hover:underline">
              View all
            </Link>
          </div>
          <ListingsPanel limit={5} />
          <InboxPanel />
        </>
      )}

      {activity && <ActivityPanel />}
    </DashboardShell>
  )
}