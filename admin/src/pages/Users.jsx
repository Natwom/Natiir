import { useMemo, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { BadgeCheck, Download, Mail, Phone, ShieldCheck, UserCheck, UserX, Users as UsersIcon } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api/queries'
import client from '../api/client'
import { useAdminAuth } from '../contexts/AdminAuthContext'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard, { COLORS, SERIES, axisTick, tooltipStyle } from '../components/ChartCard'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import SearchInput from '../components/SearchInput'
import Badge from '../components/Badge'
import Avatar from '../components/Avatar'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { buildDailySeries, countBy, downloadCSV, errMsg, fmt, parseDate, useDebounce } from '../utils'

const EMPTY = []

export default function Users() {
  const { admin } = useAdminAuth()
  const qc = useQueryClient()
  const [text, setText] = useState('')
  const q = useDebounce(text.trim())
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [verified, setVerified] = useState('all')
  const [detailId, setDetailId] = useState(null)
  const [target, setTarget] = useState(null)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-users', q],
    queryFn: () => api.users(q),
    placeholderData: keepPreviousData,
  })
  const users = data ?? EMPTY

  const toggle = useMutation({
    mutationFn: ({ id, activate }) => client.post(`/admin/users/${id}/${activate ? 'activate' : 'suspend'}`),
    onSuccess: (r) => {
      toast.success(r.data.detail)
      setTarget(null)
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      qc.invalidateQueries({ queryKey: ['admin-audit'] })
    },
    onError: (e) => { toast.error(errMsg(e)); setTarget(null) },
  })

  const roles = useMemo(() => [...new Set(users.flatMap((u) => u.roles || []))].sort(), [users])
  const filtered = useMemo(
    () =>
      users.filter(
        (u) =>
          (role === 'all' || (u.roles || []).includes(role)) &&
          (status === 'all' || (status === 'active' ? u.is_active : !u.is_active)) &&
          (verified === 'all' || (verified === 'yes' ? u.is_verified : !u.is_verified)),
      ),
    [users, role, status, verified],
  )

  const roleData = countBy(users.flatMap((u) => (u.roles?.length ? u.roles : ['no role'])), (r) => r).map((d, i) => ({ ...d, color: SERIES[i % SERIES.length] }))
  const signups = useMemo(() => buildDailySeries(users, (u) => u.created_at, () => 1, 30), [users])
  const new7 = users.filter((u) => Date.now() - (parseDate(u.created_at)?.getTime() || 0) < 7 * 864e5).length

  const detail = users.find((u) => u.id === detailId)
  const askToggle = (u) => setTarget({ user: u, activate: !u.is_active })

  const columns = [
    {
      label: 'User', sortValue: (u) => u.full_name?.toLowerCase(),
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.full_name || u.email} size={34} />
          <div className="min-w-0">
            <p className="truncate font-medium text-gray-900">{u.full_name || '—'}</p>
            <p className="truncate text-xs text-gray-500">{u.email}</p>
          </div>
        </div>
      ),
    },
    { label: 'Phone', key: 'phone' },
    {
      label: 'Roles', sortValue: (u) => (u.roles || []).join(','),
      render: (u) => (
        <div className="flex flex-wrap gap-1">
          {(u.roles || []).length
            ? u.roles.map((r) => <span key={r} className="rounded-md bg-navy/10 px-1.5 py-0.5 text-[11px] font-medium capitalize text-navy">{r}</span>)
            : <span className="text-gray-400">—</span>}
        </div>
      ),
    },
    {
      label: 'Verified', sortValue: (u) => (u.is_verified ? 1 : 0),
      render: (u) => u.is_verified ? <BadgeCheck size={18} className="text-emerald-500" /> : <span className="text-gray-300">—</span>,
    },
    { label: 'Status', sortValue: (u) => (u.is_active ? 1 : 0), render: (u) => <Badge value={u.is_active ? 'active' : 'suspended'} /> },
    { label: 'Joined', sortValue: (u) => parseDate(u.created_at)?.getTime(), render: (u) => <span className="whitespace-nowrap text-gray-500">{fmt(u.created_at)}</span> },
    {
      label: '', stop: true,
      render: (u) => (
        <button
          className={`btn-sm ${u.is_active ? 'btn-outline-danger' : 'btn-success'}`}
          disabled={u.id === admin?.id}
          title={u.id === admin?.id ? 'You cannot suspend your own account' : undefined}
          onClick={() => askToggle(u)}
        >
          {u.is_active ? 'Suspend' : 'Reactivate'}
        </button>
      ),
    },
  ]

  const exportCsv = () =>
    downloadCSV('natiir-users.csv', [
      { label: 'ID', value: (u) => u.id }, { label: 'Name', value: (u) => u.full_name }, { label: 'Email', value: (u) => u.email },
      { label: 'Phone', value: (u) => u.phone }, { label: 'Roles', value: (u) => (u.roles || []).join('; ') },
      { label: 'Verified', value: (u) => (u.is_verified ? 'yes' : 'no') }, { label: 'Active', value: (u) => (u.is_active ? 'yes' : 'no') },
      { label: 'Joined', value: (u) => fmt(u.created_at) },
    ], filtered)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        subtitle="Search, filter and manage every account on the platform."
        actions={<button className="btn-secondary" onClick={exportCsv} disabled={!filtered.length}><Download size={15} /> Export CSV</button>}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Users loaded" value={users.length} icon={UsersIcon} tone="navy" loading={isLoading} hint={users.length === 200 ? 'Showing the latest 200 matches' : undefined} />
        <StatCard label="Active" value={users.filter((u) => u.is_active).length} icon={UserCheck} tone="green" loading={isLoading} />
        <StatCard label="Suspended" value={users.filter((u) => !u.is_active).length} icon={UserX} tone="red" loading={isLoading} />
        <StatCard label="New this week" value={new7} icon={ShieldCheck} tone="accent" loading={isLoading} hint={`${users.filter((u) => u.is_verified).length} verified overall`} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Signups" subtitle="Last 30 days" loading={isLoading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={signups} margin={{ top: 5, right: 0, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Signups']} cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" fill={COLORS.accent} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Role mix" loading={isLoading}><DonutChart data={roleData} centerLabel="roles" /></ChartCard>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput className="w-full sm:w-72" value={text} onChange={setText} placeholder="Search name or email" />
        <select className="input w-auto py-2" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="all">All roles</option>
          {roles.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}
        </select>
        <select className="input w-auto py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option>
        </select>
        <select className="input w-auto py-2" value={verified} onChange={(e) => setVerified(e.target.value)}>
          <option value="all">Verified or not</option><option value="yes">Verified</option><option value="no">Not verified</option>
        </select>
      </div>

      {isError && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Could not load users.</p>}
      <DataTable columns={columns} rows={filtered} loading={isLoading} onRowClick={(u) => setDetailId(u.id)} empty="No users match your filters" />

      <Modal
        open={!!detail}
        onClose={() => setDetailId(null)}
        title={detail?.full_name || 'User'}
        subtitle={detail?.email}
        footer={detail && (
          <>
            <button className="btn-secondary" onClick={() => setDetailId(null)}>Close</button>
            <button className={detail.is_active ? 'btn-outline-danger' : 'btn-success'} disabled={detail.id === admin?.id} onClick={() => askToggle(detail)}>
              {detail.is_active ? 'Suspend account' : 'Reactivate account'}
            </button>
          </>
        )}
      >
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <Avatar name={detail.full_name || detail.email} size={52} />
              <div className="flex flex-wrap gap-2">
                <Badge value={detail.is_active ? 'active' : 'suspended'} />
                {detail.is_verified && <Badge value="verified" />}
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-y-3">
              <dt className="text-gray-500">User ID</dt><dd className="col-span-2 font-medium">#{detail.id}</dd>
              <dt className="text-gray-500">Email</dt><dd className="col-span-2 flex items-center gap-1.5"><Mail size={14} className="text-gray-400" />{detail.email}</dd>
              <dt className="text-gray-500">Phone</dt><dd className="col-span-2 flex items-center gap-1.5"><Phone size={14} className="text-gray-400" />{detail.phone || '—'}</dd>
              <dt className="text-gray-500">Roles</dt><dd className="col-span-2 capitalize">{(detail.roles || []).join(', ') || '—'}</dd>
              <dt className="text-gray-500">Joined</dt><dd className="col-span-2">{fmt(detail.created_at)}</dd>
            </dl>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!target}
        busy={toggle.isPending}
        tone={target?.activate ? 'success' : 'danger'}
        title={target?.activate ? 'Reactivate this account?' : 'Suspend this account?'}
        message={target && `${target.user.full_name || target.user.email} (${target.user.email}) ${target.activate ? 'will be able to sign in again.' : 'will be blocked from signing in.'}`}
        confirmLabel={target?.activate ? 'Reactivate' : 'Suspend'}
        onCancel={() => setTarget(null)}
        onConfirm={() => toggle.mutate({ id: target.user.id, activate: target.activate })}
      />
    </div>
  )
}