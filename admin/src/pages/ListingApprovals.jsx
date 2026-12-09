import { useMemo, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { CheckCircle2, Eye, ImageOff, LayoutGrid, List, MapPin, Video, XCircle } from 'lucide-react'
import { api } from '../api/queries'
import client from '../api/client'
import PageHeader from '../components/PageHeader'
import DataTable from '../components/DataTable'
import Badge from '../components/Badge'
import Tabs from '../components/Tabs'
import SearchInput from '../components/SearchInput'
import ListingReview from '../components/ListingReview'
import ConfirmDialog from '../components/ConfirmDialog'
import { errMsg, fmt, kes, mediaUrl, parseDate, runBulk } from '../utils'

const EMPTY = []

function ListingCard({ p, onReview, onApprove, onReject }) {
  return (
    <div className="card overflow-hidden transition hover:shadow-md">
      <button className="relative block aspect-video w-full bg-gray-100" onClick={() => onReview(p.id)}>
        {p.cover
          ? <img src={mediaUrl(p.cover)} alt="" className="h-full w-full object-cover" />
          : <div className="flex h-full flex-col items-center justify-center gap-1 text-gray-400"><ImageOff size={24} /><span className="text-xs">No photo</span></div>}
        <span className="absolute left-2 top-2"><Badge value={p.status} /></span>
        <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-navy/80 px-2 py-0.5 text-[11px] text-white">
          {p.image_count} photo{p.image_count === 1 ? '' : 's'}{p.has_video && <Video size={11} />}
        </span>
      </button>
      <div className="space-y-2 p-4">
        <p className="truncate font-semibold text-gray-900">{p.title}</p>
        <p className="flex items-center gap-1 truncate text-xs text-gray-500"><MapPin size={12} />{[p.town, p.county].filter(Boolean).join(', ') || '—'}</p>
        <div className="flex items-center justify-between">
          <p className="font-bold text-navy">{kes(p.price)}</p>
          <p className="text-[11px] text-gray-400">{p.reference}</p>
        </div>
        <div className="flex gap-2 pt-1">
          <button className="btn-secondary btn-sm flex-1" onClick={() => onReview(p.id)}><Eye size={13} /> Review</button>
          {p.status !== 'published' && <button className="btn-success btn-sm" onClick={() => onApprove([p.id])}>Approve</button>}
          {p.status !== 'rejected' && <button className="btn-outline-danger btn-sm" onClick={() => onReject([p.id])}>Reject</button>}
        </div>
      </div>
    </div>
  )
}

export default function ListingApprovals() {
  const qc = useQueryClient()
  const [status, setStatus] = useState('pending_approval')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [view, setView] = useState('table')
  const [reviewId, setReviewId] = useState(null)
  const [selected, setSelected] = useState([])
  const [rejectIds, setRejectIds] = useState(null)
  const [approveIds, setApproveIds] = useState(null)

  const stats = useQuery({ queryKey: ['admin-stats'], queryFn: api.stats })
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-listings', status],
    queryFn: () => api.listings(status),
    placeholderData: keepPreviousData,
  })
  const rows = data ?? EMPTY

  const types = useMemo(() => [...new Set(rows.map((r) => r.listing_type).filter(Boolean))], [rows])
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase()
    return rows.filter(
      (p) =>
        (type === 'all' || p.listing_type === type) &&
        (!s || [p.reference, p.title, p.town, p.county].some((x) => String(x || '').toLowerCase().includes(s))),
    )
  }, [rows, search, type])

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-listings'] })
    qc.invalidateQueries({ queryKey: ['admin-listing'] })
    qc.invalidateQueries({ queryKey: ['admin-stats'] })
    qc.invalidateQueries({ queryKey: ['admin-audit'] })
  }
  const report = (verb, { ok, fail }) => {
    if (ok) toast.success(`${ok} listing${ok === 1 ? '' : 's'} ${verb}`)
    if (fail) toast.error(`${fail} could not be updated`)
    setSelected([]); setReviewId(null); setApproveIds(null); setRejectIds(null); refresh()
  }

  const approve = useMutation({
    mutationFn: (ids) => runBulk(ids, (id) => client.post(`/admin/listings/${id}/approve`)),
    onSuccess: (r) => report('published', r),
    onError: (e) => toast.error(errMsg(e)),
  })
  const reject = useMutation({
    mutationFn: ({ ids, reason }) => runBulk(ids, (id) => client.post(`/admin/listings/${id}/reject`, { reason: reason || null })),
    onSuccess: (r) => report('rejected', r),
    onError: (e) => toast.error(errMsg(e)),
  })

  const by = stats.data?.listings_by_status || {}
  const tabs = [
    { value: 'pending_approval', label: 'Pending', count: by.pending_approval ?? stats.data?.pending_listings },
    { value: 'published', label: 'Published', count: by.published },
    { value: 'rejected', label: 'Rejected', count: by.rejected },
    { value: 'suspended', label: 'Suspended', count: by.suspended },
    { value: 'all', label: 'All', count: stats.data?.total_properties },
  ]

  const columns = [
    {
      label: '', stop: true,
      render: (p) => (
        <button onClick={() => setReviewId(p.id)} aria-label="Review listing">
          {p.cover
            ? <img src={mediaUrl(p.cover)} alt="" className="h-12 w-16 rounded-lg object-cover" />
            : <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-gray-100 text-[10px] text-gray-400">No photo</div>}
        </button>
      ),
    },
    { label: 'Listing', sortValue: (p) => p.title?.toLowerCase(), render: (p) => (<div className="min-w-[10rem]"><p className="font-medium text-gray-900">{p.title}</p><p className="text-xs text-gray-400">{p.reference}</p></div>) },
    { label: 'Location', sortValue: (p) => p.town, render: (p) => [p.town, p.county].filter(Boolean).join(', ') || '—' },
    { label: 'Price', sortValue: (p) => p.price, render: (p) => <span className="whitespace-nowrap font-medium">{kes(p.price)}</span> },
    { label: 'Media', sortValue: (p) => p.image_count, render: (p) => <span className="whitespace-nowrap text-gray-500">{p.image_count} photo{p.image_count === 1 ? '' : 's'}{p.has_video ? ' + video' : ''}</span> },
    { label: 'Status', sortValue: (p) => p.status, render: (p) => <Badge value={p.status} /> },
    { label: 'Submitted', sortValue: (p) => parseDate(p.created_at)?.getTime(), render: (p) => <span className="whitespace-nowrap text-gray-500">{fmt(p.created_at)}</span> },
    {
      label: '', stop: true,
      render: (p) => (
        <div className="flex gap-1.5">
          <button className="btn-secondary btn-sm" onClick={() => setReviewId(p.id)}>Review</button>
          {p.status !== 'published' && <button className="btn-success btn-sm" onClick={() => approve.mutate([p.id])}>Approve</button>}
          {p.status !== 'rejected' && <button className="btn-outline-danger btn-sm" onClick={() => setRejectIds([p.id])}>Reject</button>}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader title="Listing Approvals" subtitle="Review submissions, then publish or reject them." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} value={status} onChange={(v) => { setStatus(v); setSelected([]) }} />
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput className="w-56" value={search} onChange={setSearch} placeholder="Search listings" />
          {types.length > 1 && (
            <select className="input w-auto py-2 capitalize" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="all">All types</option>
              {types.map((t) => <option key={t} value={t}>{String(t).replaceAll('_', ' ')}</option>)}
            </select>
          )}
          <div className="flex rounded-lg border border-gray-300 bg-white p-0.5">
            {[['table', List], ['grid', LayoutGrid]].map(([v, Icon]) => (
              <button key={v} onClick={() => setView(v)} aria-label={`${v} view`}
                className={`rounded-md p-1.5 ${view === v ? 'bg-navy text-white' : 'text-gray-500 hover:text-gray-800'}`}>
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3">
          <p className="text-sm font-semibold text-navy">{selected.length} selected</p>
          <button className="btn-success btn-sm" onClick={() => setApproveIds(selected)}><CheckCircle2 size={13} /> Approve selected</button>
          <button className="btn-outline-danger btn-sm" onClick={() => setRejectIds(selected)}><XCircle size={13} /> Reject selected</button>
          <button className="ml-auto text-xs text-gray-500 hover:text-gray-800" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load listings.</p>}

      {view === 'table' ? (
        <DataTable columns={columns} rows={filtered} loading={isLoading} selection={{ selected, onChange: setSelected }} onRowClick={(p) => setReviewId(p.id)} empty="No listings in this state" />
      ) : (
        <>
          {isLoading && <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />}
          {!isLoading && filtered.length === 0 && <p className="card p-10 text-center text-sm text-gray-400">No listings in this state</p>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((p) => <ListingCard key={p.id} p={p} onReview={setReviewId} onApprove={(ids) => approve.mutate(ids)} onReject={setRejectIds} />)}
          </div>
        </>
      )}

      {reviewId && (
        <ListingReview
          id={reviewId}
          busy={approve.isPending || reject.isPending}
          onClose={() => setReviewId(null)}
          onApprove={(id) => approve.mutate([id])}
          onReject={(id) => setRejectIds([id])}
        />
      )}

      <ConfirmDialog
        open={!!rejectIds}
        busy={reject.isPending}
        tone="danger"
        withInput
        inputLabel="Reason (shared in the audit log)"
        placeholder="e.g. Photos are blurry, please upload clearer images"
        title={rejectIds?.length > 1 ? `Reject ${rejectIds.length} listings?` : 'Reject this listing?'}
        confirmLabel="Reject"
        onCancel={() => setRejectIds(null)}
        onConfirm={(reason) => reject.mutate({ ids: rejectIds, reason })}
      />
      <ConfirmDialog
        open={!!approveIds}
        busy={approve.isPending}
        tone="success"
        title={`Publish ${approveIds?.length || 0} listing${approveIds?.length === 1 ? '' : 's'}?`}
        message="They will become visible to the public immediately."
        confirmLabel="Approve & publish"
        onCancel={() => setApproveIds(null)}
        onConfirm={() => approve.mutate(approveIds)}
      />
    </div>
  )
}