import { useQueries, useQuery } from '@tanstack/react-query'
import client from '../api/client'

export const useMyEnquiries = () => useQuery({
  queryKey: ['my-enquiries'],
  queryFn: () => client.get('/enquiries/mine').then((r) => r.data),
})

export const useMyViewings = () => useQuery({
  queryKey: ['my-viewings'],
  queryFn: () => client.get('/viewings/mine').then((r) => r.data),
})

export const useTenantLeases = () => useQuery({
  queryKey: ['my-leases'],
  queryFn: () => client.get('/leases/tenant/mine').then((r) => r.data),
  retry: false,
})

export const usePayments = () => useQuery({
  queryKey: ['payments'],
  queryFn: () => client.get('/payments/history').then((r) => r.data),
})

// Same key as the home and about pages, so it is fetched once
export const useStats = () => useQuery({
  queryKey: ['home-stats'],
  queryFn: () => client.get('/properties/stats').then((r) => r.data),
  staleTime: 60_000,
})

// Same keys as the Saved page, so cached listings are shared
export function useSavedProperties(ids) {
  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['property', String(id)],
      queryFn: () => client.get(`/properties/${id}`).then((r) => r.data),
      retry: false,
      staleTime: 60_000,
    })),
  })
  return ids.map((id, i) => ({
    id,
    data: results[i]?.data,
    loading: Boolean(results[i]?.isLoading),
    gone: results[i]?.error?.response?.status === 404,
  }))
}