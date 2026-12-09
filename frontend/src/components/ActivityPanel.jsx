import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import client from '../api/client'

const fmt = (d) => (d ? new Date(d).toLocaleString() : '')

export default function ActivityPanel() {
  const enq = useQuery({ queryKey: ['my-enquiries'], queryFn: () => client.get('/enquiries/mine').then((r) => r.data) })
  const vw = useQuery({ queryKey: ['my-viewings'], queryFn: () => client.get('/viewings/mine').then((r) => r.data) })

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2">
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">My enquiries</h2>
        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {(enq.data || []).map((e) => (
            <div key={e.id} className="p-4 text-sm">
              <Link to={`/property/${e.property_id}`} className="font-medium text-navy hover:underline">{e.property_title}</Link>
              <p className="mt-1 text-gray-600">{e.message}</p>
              <p className="mt-1 text-xs text-gray-400">{fmt(e.created_at)}</p>
            </div>
          ))}
          {!enq.data?.length && <p className="p-6 text-center text-sm text-gray-400">No enquiries yet.</p>}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">My viewings</h2>
        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {(vw.data || []).map((v) => (
            <div key={v.id} className="p-4 text-sm">
              <Link to={`/property/${v.property_id}`} className="font-medium text-navy hover:underline">{v.property_title}</Link>
              <p className="mt-1 text-gray-600">{fmt(v.scheduled_at)} UTC · <span className="capitalize">{v.status}</span></p>
            </div>
          ))}
          {!vw.data?.length && <p className="p-6 text-center text-sm text-gray-400">No viewings yet.</p>}
        </div>
      </section>
    </div>
  )
}