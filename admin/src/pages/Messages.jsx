import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { CheckCheck, ChevronDown, Copy, Mail, Phone, User } from 'lucide-react'
import { api } from '../api/queries'
import client from '../api/client'
import PageHeader from '../components/PageHeader'
import ChartCard, { SERIES } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import Tabs from '../components/Tabs'
import SearchInput from '../components/SearchInput'
import Badge from '../components/Badge'
import Avatar from '../components/Avatar'
import { countBy, errMsg, fmt, runBulk, timeAgo } from '../utils'

const EMPTY = []
const topicLabel = {
  general: 'General question', listing: 'Listing a property', viewing: 'Viewings and enquiries',
  payments: 'Payments and rent', verification: 'Verification', report: 'Report', other: 'Other',
}

export default function Messages() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('new')
  const [topic, setTopic] = useState('all')
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null)

  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-messages'], queryFn: api.messages, refetchInterval: 60000 })
  const all = data ?? EMPTY

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-messages'] })
    qc.invalidateQueries({ queryKey: ['admin-msg-summary'] })
  }

  const update = useMutation({
    mutationFn: ({ id, status }) => client.post(`/admin/messages/${id}/status`, { status }),
    onSuccess: (_, vars) => { if (!vars.quiet) toast.success('Message updated'); refresh() },
    onError: (e) => toast.error(errMsg(e)),
  })
  const markAllRead = useMutation({
    mutationFn: (ids) => runBulk(ids, (id) => client.post(`/admin/messages/${id}/status`, { status: 'read' })),
    onSuccess: ({ ok }) => { toast.success(`${ok} message${ok === 1 ? '' : 's'} marked as read`); refresh() },
    onError: (e) => toast.error(errMsg(e)),
  })

  const count = (st) => all.filter((m) => m.status === st).length
  const tabs = [
    { value: 'new', label: 'New', count: count('new') },
    { value: 'read', label: 'Read', count: count('read') },
    { value: 'resolved', label: 'Resolved', count: count('resolved') },
    { value: 'all', label: 'All', count: all.length },
  ]

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase()
    return all.filter((m) =>
      (tab === 'all' || m.status === tab) &&
      (topic === 'all' || m.topic === topic) &&
      (!s || `${m.name} ${m.email} ${m.message}`.toLowerCase().includes(s)))
  }, [all, tab, topic, search])

  const topics = [...new Set(all.map((m) => m.topic).filter(Boolean))]
  const topicData = countBy(all, (m) => topicLabel[m.topic] || m.topic).map((d, i) => ({ ...d, color: SERIES[i % SERIES.length] }))
  const newIds = rows.filter((m) => m.status === 'new').map((m) => m.id)

  const toggle = (m) => {
    const opening = openId !== m.id
    setOpenId(opening ? m.id : null)
    if (opening && m.status === 'new') update.mutate({ id: m.id, status: 'read', quiet: true })
  }

  const copyEmail = async (email) => {
    try { await navigator.clipboard.writeText(email); toast.success('Email copied') } catch { toast.error('Could not copy') }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        subtitle="Contact-form messages from visitors and users."
        actions={newIds.length > 1 && (
          <button className="btn-secondary" disabled={markAllRead.isPending} onClick={() => markAllRead.mutate(newIds)}>
            <CheckCheck size={15} /> Mark {newIds.length} as read
          </button>
        )}
      />

      <div className="grid gap-6 xl:grid-cols-4">
        <div className="space-y-4 xl:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs items={tabs} value={tab} onChange={(v) => { setTab(v); setOpenId(null) }} />
            <div className="flex flex-wrap gap-2">
              <SearchInput className="w-56" value={search} onChange={setSearch} placeholder="Search messages" />
              <select className="input w-auto py-2" value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="all">All topics</option>
                {topics.map((t) => <option key={t} value={t}>{topicLabel[t] || t}</option>)}
              </select>
            </div>
          </div>

          {isLoading && <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />}
          {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load messages.</p>}

          <div className="space-y-3">
            {rows.map((m) => {
              const open = openId === m.id
              return (
                <div key={m.id} className={`card overflow-hidden transition ${m.status === 'new' ? 'border-l-4 border-l-accent' : ''}`}>
                  <button onClick={() => toggle(m)} aria-expanded={open} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-gray-50/60">
                    <Avatar name={m.name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={`truncate ${m.status === 'new' ? 'font-bold' : 'font-semibold'} text-gray-900`}>{m.name}</span>
                        <span className="hidden shrink-0 rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500 sm:inline">{topicLabel[m.topic] || m.topic}</span>
                      </span>
                      {!open && <span className="block truncate text-sm text-gray-500">{m.message}</span>}
                    </span>
                    <Badge value={m.status} />
                    <span className="hidden shrink-0 text-xs text-gray-400 sm:block" title={fmt(m.created_at)}>{timeAgo(m.created_at)}</span>
                    <ChevronDown size={18} className={`shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>

                  {open && (
                    <div className="border-t border-gray-100 px-5 py-4">
                      <p className="whitespace-pre-line text-sm leading-relaxed text-gray-800">{m.message}</p>
                      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-500">
                        <span className="flex items-center gap-1.5"><Mail size={14} />{m.email}</span>
                        {m.phone && <span className="flex items-center gap-1.5"><Phone size={14} />{m.phone}</span>}
                        {m.user_id && <span className="flex items-center gap-1.5"><User size={14} />Signed-in user #{m.user_id}</span>}
                        <span>{fmt(m.created_at)}</span>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a className="btn-primary"
                          href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${topicLabel[m.topic] || 'Your message to NATIIR'}`)}`}>
                          <Mail size={15} /> Reply by email
                        </a>
                        <button className="btn-secondary" onClick={() => copyEmail(m.email)}><Copy size={14} /> Copy email</button>
                        {m.status !== 'resolved' && <button className="btn-success" onClick={() => update.mutate({ id: m.id, status: 'resolved' })}>Mark resolved</button>}
                        {m.status !== 'new' && <button className="btn-secondary" onClick={() => update.mutate({ id: m.id, status: 'new' })}>Mark as new</button>}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            {!isLoading && rows.length === 0 && <p className="card p-10 text-center text-sm text-gray-400">No messages here.</p>}
          </div>
        </div>

        <ChartCard title="Topics" subtitle="All messages" loading={isLoading} className="h-fit">
          <DonutChart data={topicData} centerLabel="messages" />
        </ChartCard>
      </div>
    </div>
  )
}