import { useQuery } from '@tanstack/react-query'
import client from '../api/client'

// Same query keys as the inbox and listings panels, so the data is fetched once and shared
export const useListings = () => useQuery({
  queryKey: ['my-properties'],
  queryFn: () => client.get('/properties/mine').then((r) => r.data),
})

export const useReceivedEnquiries = () => useQuery({
  queryKey: ['inbox-enquiries'],
  queryFn: () => client.get('/enquiries/received').then((r) => r.data),
})

export const useReceivedViewings = () => useQuery({
  queryKey: ['inbox-viewings'],
  queryFn: () => client.get('/viewings/received').then((r) => r.data),
})

export const useLandlordLeases = (enabled = true) => useQuery({
  queryKey: ['landlord-leases'],
  queryFn: () => client.get('/leases/landlord').then((r) => r.data),
  enabled,
  retry: false,
})