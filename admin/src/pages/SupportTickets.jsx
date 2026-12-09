import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { AlertTriangle, CheckCircle2, Clock, Loader2, Lock, Mail, Plus, Send, Timer, UserX } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api/queries'
import client from '../api/client'
import { useAdminAuth } from '../contexts/AdminAuthContext'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard, { COLORS, SERIES, axisTick, tooltipStyle } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import Badge from '../components/Badge'
import Tabs from '../components/Tabs'
import SearchInput from '../components/SearchInput'
import Avatar from '../components/Avatar'
import Modal from '../components/Modal'
import { buildDailySeries, countBy, errMsg, fmt, fmtDuration, parseDate, timeAgo } from '../utils'

const EMPTY = []
const ACTIVE = ['open', 'in_progress']
const CATEGORIES = {
  general: 'General', listing: 'Listings', payments: 'Payments', verification: 'Verification',
  account: 'Account', bug: 'Bug / technical', other: 'Other',
}
const PRIORITIES = ['low', 'normal', 'high', 'urgent']
const STATUSES = [['open', 'Open'], ['in_progress', 'In progress'], ['resolved', 'Resolved'], ['closed', 'Closed']]
const prioRank = { low: 0, normal: 1, high: 2, urgent: 3 }
const prioTone = {
  low: 'bg-gray-100 text-gray-600 ring-gray-500/20',
  normal: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  high: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  urgent: 'bg-red-50 text-red-700 ring-red-600/20',
}

function PriorityBadge({ value }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${prioTone[value] || prioTone.normal}`}>
      {(value === 'urgent' || value === 'high') && <AlertTriangle size={11} />}
      {value}
    </span>
  )
}

const inTab = (t, tab) =>
  tab === 'all' ? true
    : tab === 'active' ? ACTIVE.includes(t.status)
      : tab === 'unassigned' ? ACTIVE.includes(t.status) && !t.assignee_id
        : t.status === tab

/* ------------------------------------------------------------------ */
/* Ticket detail: conversation, reply box and controls                 */
/* ------------------------------------------------------------------ */
function TicketDetail({ id, agents, me, onClose }) {
  const qc = useQueryClient()
  const [body, setBody] = useState('')
  const [internal, setInternal] = useState(false)

  const { data: t, isLoading, isError } = useQuery({
    queryKey: ['admin-ticket', id],
    queryFn: () => api.ticket(id),
    refetchInterval: 20000,
  })

  const refresh = () =>
    ['admin-ticket', 'admin-tickets', 'admin-tickets-summary', 'admin-audit']
      .forEach((k) => qc.invalidateQueries({ queryKey: [k] }))

  const update = useMutation({
    mutationFn: (patch) => client.patch(`/admin/tickets/${id}`, patch),
    onSuccess: () => { toast.success('Ticket updated'); refresh() },
    onError: (e) => toast.error(errMsg(e)),
  })
  const reply = useMutation({
    mutationFn: (payload) => client.post(`/admin/tickets/${id}/reply`, payload),
    onSuccess: (r) => { toast.success(r.data.detail); setBody(''); setInternal(false); refresh() },
    onError: (e) => toast.error(errMsg(e)),
  })

  const send = (status) => {
    if (!body.trim() || reply.isPending) return
    reply.mutate({ body: body.trim(), internal, ...(status ? { status } : {}) })
  }
  const closed = t?.status === 'closed'

  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title={t ? t.subject : 'Ticket'}
      subtitle={t ? `${t.reference} · opened ${fmt(t.created_at)}` : undefined}
    >
      {isLoading && <div className="flex h-64 items-center justify-center text-gray-400"><Loader2 className="animate-spin" /></div>}
      {isError && <p className="py-10 text-center text-red-600">Could not load this ticket.</p>}

      {t && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Conversation */}
          <div className="space-y-4 lg:col-span-2">
            <div className="space-y-4">
              {t.replies.map((r) => {
                const staff = r.author_role === 'admin'
                const tone = r.internal
                  ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                  : staff ? 'bg-navy text-white' : 'bg-gray-100 text-gray-800'
                return (
                  <div key={r.id} className={`flex gap-3 ${staff ? 'flex-row-reverse' : ''}`}>
                    <Avatar name={r.author_name} size={32} />
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${tone}`}>
                      <div className={`mb-1 flex flex-wrap items-center gap-x-2 text-[11px] ${staff && !r.internal ? 'text-white/60' : 'text-gray-500'}`}>
                        <span className="font-semibold">{r.author_name}</span>
                        {r.internal && <span className="flex items-center gap-1"><Lock size={10} /> Internal note</span>}
                        <span title={fmt(r.created_at)}>{timeAgo(r.created_at)}</span>
                      </div>
                      <p className="whitespace-pre-line leading-relaxed">{r.body}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Composer */}
            <div className={`rounded-xl border p-3 ${internal ? 'border-amber-300 bg-amber-50/60' : 'border-gray-200'}`}>
              {closed ? (
                <p className="py-3 text-center text-sm text-gray-500">
                  This ticket is closed. Set the status to Open or In progress to reply.
                </p>
              ) : (
                <>
                  <textarea
                    className="input min-h-[110px] resize-y border-0 bg-transparent px-1 focus:ring-0"
                    placeholder={internal ? 'Write a private note for your team…' : 'Write a reply to the customer…'}
                    value={body}
                    maxLength={5000}
                    onChange={(e) => setBody(e.target.value)}
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
                      <input type="checkbox" className="h-4 w-4 accent-navy" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
                      <Lock size={13} /> Internal note
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {!internal && t.status !== 'resolved' && (
                        <button className="btn-success" disabled={!body.trim() || reply.isPending} onClick={() => send('resolved')}>
                          <CheckCircle2 size={15} /> Reply &amp; resolve
                        </button>
                      )}
                      <button className="btn-primary" disabled={!body.trim() || reply.isPending} onClick={() => send()}>
                        {reply.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                        {internal ? 'Add note' : 'Send reply'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
            <p className="text-xs text-gray-400">
              Replies are saved on the ticket. Use “Email requester” on the right to also reach them by email.
            </p>
          </div>

          {/* Controls */}
          <aside className="space-y-4">
            <div className="space-y-3 rounded-xl border border-gray-200 p-4">
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500">Status
                <select className="input mt-1 py-2" value={t.status} disabled={update.isPending}
                  onChange={(e) => update.mutate({ status: e.target.value })}>
                  {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500">Priority
                <select className="input mt-1 py-2 capitalize" value={t.priority} disabled={update.isPending}
                  onChange={(e) => update.mutate({ priority: e.target.value })}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500">Assignee
                <select className="input mt-1 py-2" value={t.assignee_id ?? ''} disabled={update.isPending}
                  onChange={(e) => update.mutate(e.target.value ? { assignee_id: Number(e.target.value) } : { unassign: true })}>
                  <option value="">Unassigned</option>
                  {agents.map((a) => <option key={a.id} value={a.id}>{a.id === me ? 'Me' : (a.full_name || a.email)}</option>)}
                </select>
              </label>
              {t.assignee_id !== me && (
                <button className="btn-secondary btn-sm w-full" disabled={update.isPending}
                  onClick={() => update.mutate({ assignee_id: me })}>Assign to me</button>
              )}
            </div>

            <div className="rounded-xl border border-gray-200 p-4 text-sm">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Requester</h3>
              <div className="flex items-center gap-3">
                <Avatar name={t.requester_name} size={38} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900">{t.requester_name}</p>
                  <p className="truncate text-xs text-gray-500">{t.requester_email}</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-400">{t.user_id ? `Registered user #${t.user_id}` : 'Not a registered user'}</p>
              <a className="btn-secondary btn-sm mt-3 w-full"
                href={`mailto:${t.requester_email}?subject=${encodeURIComponent(`Re: [${t.reference}] ${t.subject}`)}`}>
                <Mail size={13} /> Email requester
              </a>
            </div>

            <dl className="space-y-1.5 rounded-xl border border-gray-200 p-4 text-xs">
              <div className="flex justify-between"><dt className="text-gray-500">Category</dt><dd className="font-medium">{CATEGORIES[t.category] || t.category}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">First response</dt><dd className="font-medium">{t.first_response_at ? fmtDuration(parseDate(t.first_response_at) - parseDate(t.created_at)) : 'Waiting'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Resolved</dt><dd className="font-medium">{t.resolved_at ? fmt(t.resolved_at) : '—'}</dd></div>
            </dl>
          </aside>
        </div>
      )}
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* New ticket (staff logging a call, WhatsApp message, walk-in, …)     */
/* ------------------------------------------------------------------ */
function NewTicket({ onClose, onCreated }) {
  const [f, setF] = useState({ requester_name: '', requester_email: '', subject: '', category: 'general', priority: 'normal', body: '' })
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const valid = f.requester_name.trim() && f.requester_email.includes('@') && f.subject.trim().length >= 3 && f.body.trim()

  const create = useMutation({
    mutationFn: () => client.post('/admin/tickets', f).then((r) => r.data),
    onSuccess: (r) => { toast.success(`${r.reference} created`); onCreated(r.id) },
    onError: (e) => toast.error(errMsg(e)),
  })

  return (
    <Modal
      open
      size="md"
      onClose={onClose}
      title="New ticket"
      subtitle="Log an issue on behalf of a customer"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={!valid || create.isPending} onClick={() => create.mutate()}>
            {create.isPending && <Loader2 size={15} className="animate-spin" />} Create ticket
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="Customer name" value={f.requester_name} onChange={set('requester_name')} />
          <input className="input" type="email" placeholder="Customer email" value={f.requester_email} onChange={set('requester_email')} />
        </div>
        <input className="input" placeholder="Subject" maxLength={200} value={f.subject} onChange={set('subject')} />
        <div className="grid gap-3 sm:grid-cols-2">
          <select className="input" value={f.category} onChange={set('category')}>
            {Object.entries(CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select className="input capitalize" value={f.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p} priority</option>)}
          </select>
        </div>
        <textarea className="input min-h-[120px] resize-y" placeholder="Describe the issue…" maxLength={5000} value={f.body} onChange={set('body')} />
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function SupportTickets() {
  const { admin } = useAdminAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState('active')
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('all')
  const [assignee, setAssignee] = useState('all')
  const [openId, setOpenId] = useState(null)
  const [creating, setCreating] = useState(false)

  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-tickets'], queryFn: api.tickets, refetchInterval: 30000 })
  const users = useQuery({ queryKey: ['admin-users', ''], queryFn: () => api.users('') })
  const all = data ?? EMPTY
  const agents = useMemo(() => (users.data ?? EMPTY).filter((u) => u.roles?.includes('admin')), [users.data])

  const active = all.filter((t) => ACTIVE.includes(t.status))
  const unassigned = active.filter((t) => !t.assignee_id).length
  const urgent = active.filter((t) => t.priority === 'urgent' || t.priority === 'high').length
  const responded = all.filter((t) => t.first_response_at)
  const avgResponse = responded.length
    ? responded.reduce((a, t) => a + (parseDate(t.first_response_at) - parseDate(t.created_at)), 0) / responded.length
    : null
  const resolved7 = all.filter((t) => t.resolved_at && Date.now() - parseDate(t.resolved_at).getTime() < 7 * 864e5).length

  const tabs = [
    { value: 'active', label: 'Active', count: active.length },
    { value: 'unassigned', label: 'Unassigned', count: unassigned },
    { value: 'resolved', label: 'Resolved', count: all.filter((t) => t.status === 'resolved').length },
    { value: 'closed', label: 'Closed', count: all.filter((t) => t.status === 'closed').length },
    { value: 'all', label: 'All', count: all.length },
  ]

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase()
    return all.filter((t) =>
      inTab(t, tab) &&
      (priority === 'all' || t.priority === priority) &&
      (assignee === 'all' || (assignee === 'unassigned' ? !t.assignee_id : String(t.assignee_id) === assignee)) &&
      (!s || `${t.reference} ${t.subject} ${t.requester_name} ${t.requester_email}`.toLowerCase().includes(s)))
  }, [all, tab, priority, assignee, search])

  const volume = useMemo(() => buildDailySeries(all, (t) => t.created_at, () => 1, 14), [all])
  const categoryData = countBy(all, (t) => CATEGORIES[t.category] || t.category).map((d, i) => ({ ...d, color: SERIES[i % SERIES.length] }))

  const refresh = () =>
    ['admin-tickets', 'admin-tickets-summary', 'admin-audit'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }))

  const columns = [
    {
      label: 'Ticket', sortValue: (t) => t.id,
      render: (t) => (
        <div className="min-w-[14rem] max-w-sm">
          <p className="line-clamp-1 font-medium text-gray-900">{t.subject}</p>
          <p className="text-xs text-gray-400">{t.reference} · {CATEGORIES[t.category] || t.category}</p>
        </div>
      ),
    },
    {
      label: 'Requester', sortValue: (t) => t.requester_name?.toLowerCase(),
      render: (t) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={t.requester_name} size={30} />
          <div className="min-w-0">
            <p className="truncate text-sm text-gray-800">{t.requester_name}</p>
            <p className="truncate text-xs text-gray-400">{t.requester_email}</p>
          </div>
        </div>
      ),
    },
    { label: 'Priority', sortValue: (t) => prioRank[t.priority], render: (t) => <PriorityBadge value={t.priority} /> },
    { label: 'Status', sortValue: (t) => t.status, render: (t) => <Badge value={t.status} /> },
    {
      label: 'Assignee', sortValue: (t) => t.assignee_name || '',
      render: (t) => t.assignee_name
        ? <span className="text-sm text-gray-700">{t.assignee_name}</span>
        : ACTIVE.includes(t.status) ? <span className="text-xs font-medium text-amber-600">Unassigned</span> : <span className="text-gray-300">—</span>,
    },
    { label: 'Replies', sortValue: (t) => t.reply_count, render: (t) => t.reply_count },
    {
      label: 'Activity', sortValue: (t) => parseDate(t.updated_at)?.getTime(),
      render: (t) => {
        const waiting = ACTIVE.includes(t.status) && !t.first_response_at
        return waiting
          ? <span className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-red-600"><Clock size={12} /> No reply · {timeAgo(t.created_at)}</span>
          : <span className="whitespace-nowrap text-xs text-gray-500" title={fmt(t.updated_at)}>{timeAgo(t.updated_at)}</span>
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Tickets"
        subtitle="Track, assign and resolve customer issues."
        actions={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> New ticket</button>}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active tickets" value={active.length} icon={Clock} tone="accent" loading={isLoading} hint={`${all.length} in total`} />
        <StatCard label="Unassigned" value={unassigned} icon={UserX} tone="purple" loading={isLoading} hint="Active with no owner" />
        <StatCard label="High / urgent" value={urgent} icon={AlertTriangle} tone="red" loading={isLoading} />
        <StatCard label="Avg. first response" value={avgResponse ? fmtDuration(avgResponse) : '—'} icon={Timer} tone="blue" loading={isLoading} hint={`${resolved7} resolved in 7 days`} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Ticket volume" subtitle="Opened per day, last 14 days" loading={isLoading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={volume} margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={20} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Tickets']} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" fill={COLORS.accent} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="By category" loading={isLoading}><DonutChart data={categoryData} centerLabel="tickets" /></ChartCard>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} value={tab} onChange={setTab} />
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput className="w-56" value={search} onChange={setSearch} placeholder="Search tickets" />
          <select className="input w-auto py-2 capitalize" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="input w-auto py-2" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="all">Anyone</option>
            <option value="unassigned">Unassigned</option>
            {agents.map((a) => <option key={a.id} value={String(a.id)}>{a.id === admin?.id ? 'Me' : (a.full_name || a.email)}</option>)}
          </select>
        </div>
      </div>

      {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load tickets. Is the ticket API registered on the backend?</p>}
      <DataTable columns={columns} rows={rows} loading={isLoading} onRowClick={(t) => setOpenId(t.id)} empty="No tickets here" />

      {openId && <TicketDetail id={openId} agents={agents} me={admin?.id} onClose={() => setOpenId(null)} />}
      {creating && (
        <NewTicket
          onClose={() => setCreating(false)}
          onCreated={(id) => { setCreating(false); refresh(); setOpenId(id) }}
        />
      )}
    </div>
  )
}