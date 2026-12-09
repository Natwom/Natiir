import { useQuery } from '@tanstack/react-query'
import client from '../api/client'

export const useLease = (id) => useQuery({
  queryKey: ['lease', String(id)],
  queryFn: () => client.get(`/leases/${id}`).then((r) => r.data),
  retry: false,
})

// Call after anything that changes a lease or its payments
export function refreshLeases(qc, id) {
  qc.invalidateQueries({ queryKey: ['landlord-leases'] })
  qc.invalidateQueries({ queryKey: ['my-leases'] })
  qc.invalidateQueries({ queryKey: ['my-properties'] })
  if (id) qc.invalidateQueries({ queryKey: ['lease', String(id)] })
}