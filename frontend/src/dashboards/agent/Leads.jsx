// frontend/src/dashboards/agent/Leads.jsx
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import client from '../../api/client'

const STATUSES = ['new', 'contacted', 'interested', 'viewing_scheduled', 'negotiating', 'converted', 'lost']

export default function Leads() {
  const [status, setStatus] = useState('new')
  const { data: leads = [] } = useQuery({
    queryKey: ['leads', status],
    queryFn: () => client.get('/enquiries/mine').then((r) => r.data), // replace with /leads endpoint
  })
  return (
    <div className="card p-6">
      <div className="flex gap-2 mb-4 flex-wrap">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`px-3 py-1 rounded-full text-xs ${status === s ? 'bg-navy text-accent' : 'bg-gray-100'}`}>
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>
      {leads.map((l) => <p key={l.id} className="border-b py-2 text-sm">{l.message}</p>)}
    </div>
  )
}