import client from './client'

const get = (url, params) => client.get(url, { params }).then((r) => r.data)

export const api = {
  stats: () => get('/admin/stats'),
  users: (q) => get('/admin/users', { page_size: 200, ...(q ? { q } : {}) }),
  pendingListings: () => get('/admin/listings/pending'),
  listings: (status) => get('/admin/listings', { status, limit: 300 }),
  verifications: () => get('/admin/verifications', { status: 'all', limit: 300 }),
  payments: () => get('/admin/payments', { limit: 500 }),
  subscriptions: () => get('/admin/subscriptions', { limit: 500 }),
  audit: () => get('/admin/audit-logs', { limit: 500 }),
  messages: () => get('/admin/messages', { status: 'all' }),
  messageSummary: () => get('/admin/messages/summary'),
  tickets: () => get('/admin/tickets', { limit: 500 }),
  ticketSummary: () => get('/admin/tickets/summary'),
  ticket: (id) => get(`/admin/tickets/${id}`),
}