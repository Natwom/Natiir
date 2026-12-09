import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import client from '../api/client'
import { mediaUrl } from '../utils/media'

const badge = {
  published: 'bg-green-100 text-green-700',
  pending_approval: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-red-100 text-red-700',
  draft: 'bg-gray-100 text-gray-700',
}

export function useMyListings() {
  return useQuery({
    queryKey: ['my-properties'],
    queryFn: async () => (await client.get('/properties/mine')).data,
  })
}

export default function ListingsPanel({ limit }) {
  const { data, isLoading, isError } = useMyListings()
  const rows = limit ? (data || []).slice(0, limit) : data || []

  if (isLoading) return <p className="text-gray-500">Loading listings…</p>
  if (isError) return <p className="text-red-600">Could not load your listings.</p>

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-4 py-3"></th>
            <th className="px-4 py-3">Reference</th>
            <th className="px-4 py-3">Title</th>
            <th className="px-4 py-3">Location</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3">
                {p.images?.[0]
                  ? <img src={mediaUrl(p.images[0].url)} alt="" className="h-10 w-14 rounded object-cover" />
                  : <div className="h-10 w-14 rounded bg-gray-100" />}
              </td>
              <td className="px-4 py-3 text-gray-500">{p.reference}</td>
              <td className="px-4 py-3">
                <Link to={`/property/${p.id}`} className="font-medium text-navy hover:underline">{p.title}</Link>
              </td>
              <td className="px-4 py-3">{[p.town, p.county].filter(Boolean).join(', ') || '—'}</td>
              <td className="px-4 py-3">KES {Number(p.price).toLocaleString()}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[p.status] || 'bg-gray-100 text-gray-700'}`}>
                  {String(p.status).replaceAll('_', ' ')}
                </span>
              </td>
              <td className="px-4 py-3">
                <Link to={`/dashboard/landlord/properties/${p.id}/media`} className="text-xs font-medium text-navy hover:underline">
                  Photos &amp; video
                </Link>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No listings yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}