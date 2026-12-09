import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { CheckCircle2, Clock, ShieldCheck, Timer, XCircle } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api/queries'
import client from '../api/client'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard, { COLORS, axisTick, statusColor, tooltipStyle } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import Badge from '../components/Badge'
import Tabs from '../components/Tabs'
import SearchInput from '../components/SearchInput'
import ConfirmDialog from '../components/ConfirmDialog'
import { buildDailySeries, countBy, errMsg, fmt, fmtDuration, parseDate, runBulk } from '../utils'

const EMPTY = []
const NEEDS = ['pending', 'under_review']

const META = {
  verified: { title: 'Verify applicant', label: 'Verify', tone: 'success', required: false, hint: 'Optional note for the applicant' },
  more_info_required: { title: 'Request more information', label: 'Request info', tone: 'primary', required: true, hint: 'Tell the applicant exactly what is missing' },
  rejected: { title: 'Reject verification', label: 'Reject', tone: 'danger', required: true, hint: 'Explain why this verification was rejected' },
}

const inTab = (v, tab) =>
  tab === 'all' ? true : tab === 'review' ? NEEDS.includes(v.status) : v.status === tab

export default function Verifications() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('review')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [decision, setDecision] = useState(null) // { ids, status }

  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-verifications'], queryFn: api.verifications, refetchInterval: 60000 })
  const all = data ?? EMPTY

  const decide = useMutation({
    mutationFn: ({ ids, status, notes }) =>
      runBulk(ids, (id) => client.post(`/admin/verifications/${id}/decision`, { status, notes: notes || null })),
    onSuccess: ({ ok, fail }) => {
      if (ok) toast.success(`${ok} case${ok === 1 ? '' : 's'} updated`)
      if (fail) toast.error(`${fail} could not be updated`)
      setDecision(null); setSelected([])
      ;['admin-verifications', 'admin-stats', 'admin-users', 'admin-audit'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }))
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  const counts = {
    review: all.filter((v) => NEEDS.includes(v.status)).length,
    more_info_required: all.filter((v) => v.status === 'more_info_required').length,
    verified: all.filter((v) => v.status === 'verified').length,
    rejected: all.filter((v) => v.status === 'rejected').length,
    all: all.length,
  }
  const tabs = [
    { value: 'review', label: 'Needs review', count: counts.review },
    { value: 'more_info_required', label: 'More info', count: counts.more_info_required },
    { value: 'verified', label: 'Verified', count: counts.verified },
    { value: 'rejected', label: 'Rejected', count: counts.rejected },
    { value: 'all', label: 'All', count: counts.all },
  ]

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase()
    return all.filter((v) => inTab(v, tab) && (!s || `${v.id} ${v.subject_type} ${v.subject_id} ${v.submitted_by} ${v.review_notes || ''}`.toLowerCase().includes(s)))
  }, [all, tab, search])

  const turnaround = useMemo(() => {
    const done = all.filter((v) => v.reviewed_at && v.created_at)
    if (!done.length) return null
    const total = done.reduce((a, v) => a + (parseDate(v.reviewed_at) - parseDate(v.created_at)), 0)
    return total / done.length
  }, [all])

  const submissions = useMemo(() => buildDailySeries(all, (v) => v.created_at, () => 1, 14), [all])
  const statusData = countBy(all, (v) => v.status).map((d) => ({ ...d, color: statusColor[d.name] || COLORS.slate }))

  const waiting = (v) => {
    if (!NEEDS.includes(v.status)) return null
    const days = (Date.now() - (parseDate(v.created_at)?.getTime() || Date.now())) / 864e5
    return days
  }

  const ask = (ids, status) => setDecision({ ids, status })
  const meta = decision && META[decision.status]
  const selectedReviewable = selected.filter((id) => all.find((v) => v.id === id && v.status !== 'verified'))

  const columns = [
    { label: 'Case', key: 'id', render: (v) => <span className="font-medium">#{v.id}</span> },
    { label: 'Subject', sortValue: (v) => v.subject_type, render: (v) => <span className="capitalize">{v.subject_type} <span className="text-gray-400">#{v.subject_id}</span></span> },
    { label: 'Submitted by', sortValue: (v) => v.submitted_by, render: (v) => `User #${v.submitted_by}` },
    { label: 'Status', sortValue: (v) => v.status, render: (v) => <Badge value={v.status} /> },
    {
      label: 'Waiting', sortValue: (v) => waiting(v) ?? -1,
      render: (v) => {
        const d = waiting(v)
        if (d === null) return <span className="text-gray-300">—</span>
        const cls = d >= 3 ? 'text-red-600 font-semibold' : d >= 1 ? 'text-amber-600' : 'text-gray-500'
        return <span className={`flex items-center gap-1 whitespace-nowrap ${cls}`}><Clock size={13} />{d < 1 ? `${Math.max(1, Math.round(d * 24))}h` : `${Math.floor(d)}d`}</span>
      },
    },
    { label: 'Notes', render: (v) => <span className="line-clamp-2 max-w-xs text-gray-600">{v.review_notes || '—'}</span> },
    { label: 'Created', sortValue: (v) => parseDate(v.created_at)?.getTime(), render: (v) => <span className="whitespace-nowrap text-gray-500">{fmt(v.created_at)}</span> },
    {
      label: '', stop: true,
      render: (v) => (
        <div className="flex flex-wrap gap-1.5">
          {v.status === 'pending' && <button className="btn-secondary btn-sm" onClick={() => decide.mutate({ ids: [v.id], status: 'under_review' })}>Start review</button>}
          {v.status !== 'verified' && v.status !== 'rejected' && (
            <>
              <button className="btn-success btn-sm" onClick={() => ask([v.id], 'verified')}>Verify</button>
              <button className="btn-secondary btn-sm" onClick={() => ask([v.id], 'more_info_required')}>Need info</button>
              <button className="btn-outline-danger btn-sm" onClick={() => ask([v.id], 'rejected')}>Reject</button>
            </>
          )}
          {(v.status === 'verified' || v.status === 'rejected') && (
            <button className="btn-secondary btn-sm" onClick={() => decide.mutate({ ids: [v.id], status: 'under_review' })}>Reopen</button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Verifications" subtitle="Review identity and business verification cases." />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Awaiting review" value={counts.review} icon={Clock} tone="accent" loading={isLoading} hint={`${all.filter((v) => (waiting(v) ?? 0) >= 3).length} waiting 3+ days`} />
        <StatCard label="Verified" value={counts.verified} icon={CheckCircle2} tone="green" loading={isLoading} />
        <StatCard label="Rejected" value={counts.rejected} icon={XCircle} tone="red" loading={isLoading} />
        <StatCard label="Avg. turnaround" value={turnaround ? fmtDuration(turnaround) : '—'} icon={Timer} tone="blue" loading={isLoading} hint="From submission to decision" />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Submissions" subtitle="Cases opened in the last 14 days" loading={isLoading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={submissions} margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={20} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Cases']} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" fill={COLORS.navy} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Case status" loading={isLoading}><DonutChart data={statusData} centerLabel="cases" /></ChartCard>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} value={tab} onChange={(v) => { setTab(v); setSelected([]) }} />
        <SearchInput className="w-full sm:w-64" value={search} onChange={setSearch} placeholder="Search cases" />
      </div>

      {selectedReviewable.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3">
          <p className="text-sm font-semibold text-navy">{selectedReviewable.length} selected</p>
          <button className="btn-success btn-sm" onClick={() => ask(selectedReviewable, 'verified')}><ShieldCheck size={13} /> Verify selected</button>
          <button className="btn-outline-danger btn-sm" onClick={() => ask(selectedReviewable, 'rejected')}>Reject selected</button>
          <button className="ml-auto text-xs text-gray-500 hover:text-gray-800" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load verification cases.</p>}
      <DataTable columns={columns} rows={rows} loading={isLoading} selection={{ selected, onChange: setSelected }} empty="No verification cases here" />

      <ConfirmDialog
        open={!!decision}
        busy={decide.isPending}
        withInput
        required={meta?.required}
        tone={meta?.tone}
        title={decision?.ids.length > 1 ? `${meta?.title} (${decision.ids.length} cases)` : meta?.title}
        inputLabel={meta?.hint}
        confirmLabel={meta?.label}
        onCancel={() => setDecision(null)}
        onConfirm={(notes) => decide.mutate({ ids: decision.ids, status: decision.status, notes })}
      />
    </div>
  )
}