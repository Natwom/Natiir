import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import client from '../api/client'
import { errorText } from '../utils/errors'

export default function LeasePanel() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['my-leases'],
    queryFn: () => client.get('/leases/tenant/mine').then((r) => r.data),
  })

  const pay = useMutation({
    mutationFn: async (lease) => {
      const phone = window.prompt('M-Pesa phone number (e.g. 0712345678)')
      if (!phone) return null
      const res = await client.post('/payments/initiate', {
        phone, purpose: 'rent', reference_id: lease.lease_id,
        amount: Math.round(lease.outstanding_this_period) || undefined,
      })
      if (res.data.mock && window.confirm('Sandbox mode: simulate a successful payment?')) {
        await client.post(`/payments/${res.data.checkout_request_id}/mock-confirm`)
      } else if (!res.data.mock) {
        toast.info('Check your phone and enter your M-Pesa PIN')
      }
      return res.data
    },
    onSuccess: (r) => { if (r) qc.invalidateQueries({ queryKey: ['my-leases'] }) },
    onError: (e) => toast.error(errorText(e)),
  })

  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold text-gray-900">My lease and rent</h2>
      {isLoading && <p className="text-gray-500">Loading…</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {(data || []).map((l) => (
          <div key={l.lease_id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="font-medium text-gray-900">{l.property_title}</p>
            <p className="mt-1 text-sm text-gray-500">Rent KES {l.rent_amount.toLocaleString()} / month · {l.status}</p>
            <p className="mt-2 text-sm">
              {l.period}: paid KES {l.paid_this_period.toLocaleString()}, due{' '}
              <span className={l.outstanding_this_period > 0 ? 'font-semibold text-red-600' : 'font-semibold text-green-600'}>
                KES {l.outstanding_this_period.toLocaleString()}
              </span>
            </p>
            {l.outstanding_this_period > 0 && l.status === 'active' && (
              <button className="btn-primary mt-3 text-sm" disabled={pay.isPending} onClick={() => pay.mutate(l)}>
                {pay.isPending ? 'Working…' : 'Pay rent with M-Pesa'}
              </button>
            )}
          </div>
        ))}
        {!isLoading && !data?.length && (
          <p className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-400">
            No lease yet. Your landlord adds it using your account email.
          </p>
        )}
      </div>
    </section>
  )
}