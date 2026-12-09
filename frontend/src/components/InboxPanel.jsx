import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import client from '../api/client'
import { errorText } from '../utils/errors'

const fmt = (d) => (d ? new Date(d).toLocaleString() : '')

export default function InboxPanel() {
  const qc = useQueryClient()
  const enq = useQuery({ queryKey: ['inbox-enquiries'], queryFn: () => client.get('/enquiries/received').then((r) => r.data) })
  const vw = useQuery({ queryKey: ['inbox-viewings'], queryFn: () => client.get('/viewings/received').then((r) => r.data) })

  const setStatus = useMutation({
    mutationFn: ({ id, status }) => client.post(`/viewings/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inbox-viewings'] }),
    onError: (e) => toast.error(errorText(e)),
  })

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2">
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Enquiries received</h2>
        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {(enq.data || []).map((e) => (
            <div key={e.id} className="p-4 text-sm">
              <p className="font-medium text-gray-900">{e.property_title}</p>
              <p className="mt-1 text-gray-600">{e.message}</p>
              <p className="mt-1 text-xs text-gray-500">
                {e.sender_name} · {e.sender_email}{e.sender_phone ? ` · ${e.sender_phone}` : ''} · {fmt(e.created_at)}
              </p>
            </div>
          ))}
          {!enq.data?.length && <p className="p-6 text-center text-sm text-gray-400">No enquiries yet.</p>}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Viewing requests</h2>
        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {(vw.data || []).map((v) => (
            <div key={v.id} className="p-4 text-sm">
              <p className="font-medium text-gray-900">{v.property_title}</p>
              <p className="mt-1 text-gray-600">
                {v.requester_name} · {fmt(v.scheduled_at)} UTC · <span className="capitalize">{v.status}</span>
              </p>
              {v.status === 'requested' && (
                <div className="mt-2 flex gap-2">
                  <button className="rounded-lg bg-green-600 px-3 py-1 text-xs text-white"
                    onClick={() => setStatus.mutate({ id: v.id, status: 'confirmed' })}>Confirm</button>
                  <button className="rounded-lg border border-gray-300 px-3 py-1 text-xs"
                    onClick={() => setStatus.mutate({ id: v.id, status: 'cancelled' })}>Decline</button>
                </div>
              )}
              {v.status === 'confirmed' && (
                <button className="mt-2 rounded-lg border border-gray-300 px-3 py-1 text-xs"
                  onClick={() => setStatus.mutate({ id: v.id, status: 'completed' })}>Mark completed</button>
              )}
            </div>
          ))}
          {!vw.data?.length && <p className="p-6 text-center text-sm text-gray-400">No viewing requests.</p>}
        </div>
      </section>
    </div>
  )
}