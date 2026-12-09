import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { ArrowLeft, Phone, Mail, Receipt, Ban, StopCircle, FileText } from 'lucide-react'
import client from '../../api/client'
import ListerLayout from '../../components/lister/ListerLayout'
import { Pill } from '../../components/dash/ui'
import RecordPaymentModal from '../../components/dash/RecordPaymentModal'
import ReceiptModal from '../../components/dash/ReceiptModal'
import { useLease, refreshLeases } from '../../hooks/useLeases'
import { kes } from '../../utils/listerStats'
import { errorText } from '../../utils/errors'
import { METHOD_LABEL, fmtDate, leaseHealth, monthLabel } from '../../utils/leases'

function Stat({ label, value, tone = 'text-navy', hint }) {
  return (
    <div className="card p-5">
      <p className={`text-2xl font-extrabold ${tone}`}>{value}</p>
      <p className="mt-1 text-xs text-gray-500">{label}</p>
      {hint && <p className="text-[11px] text-gray-400">{hint}</p>}
    </div>
  )
}

export default function LeaseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: l, isLoading, isError } = useLease(id)
  const [pay, setPay] = useState(false)
  const [receipt, setReceipt] = useState(null)

  const voidPay = useMutation({
    mutationFn: (pid) => client.delete(`/leases/${id}/payments/${pid}`),
    onSuccess: () => { toast.success('Payment voided'); refreshLeases(qc, id) },
    onError: (e) => toast.error(errorText(e)),
  })
  const endLease = useMutation({
    mutationFn: (relist) => client.post(`/leases/${id}/end`, { relist }),
    onSuccess: () => { toast.success('Lease ended'); refreshLeases(qc, id) },
    onError: (e) => toast.error(errorText(e)),
  })

  const askEnd = () => {
    if (!window.confirm(`End the lease for ${l.tenant_name}? Any unpaid rent stays on record as a balance.`)) return
    const relist = l.property_status === 'rented'
      && window.confirm('Put the property back on the marketplace so new tenants can find it?')
    endLease.mutate(relist)
  }

  const askVoid = (p) => {
    if (window.confirm(`Void the ${kes(p.amount)} payment for ${monthLabel(p.period)}? It will no longer count towards the balance.`)) voidPay.mutate(p.id)
  }

  const h = l ? leaseHealth(l) : null
  const canManage = l?.is_landlord

  return (
    <ListerLayout
      title={l ? l.tenant_name : 'Lease'}
      subtitle={l ? l.property_title : ''}
      actions={(
        <>
          <Link to="/dashboard/landlord/leases" className="btn-outline"><ArrowLeft size={16} /> All leases</Link>
          {l && canManage && l.status === 'active' && (
            <button className="btn-primary" onClick={() => setPay(true)}><Receipt size={16} /> Record payment</button>
          )}
        </>
      )}
    >
      {isLoading && <div className="h-64 animate-pulse rounded-2xl bg-gray-200" />}
      {isError && (
        <div className="card p-10 text-center">
          <p className="font-semibold text-gray-900">Lease not found</p>
          <Link to="/dashboard/landlord/leases" className="btn-primary mt-4">Back to leases</Link>
        </div>
      )}

      {l && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Monthly rent" value={kes(l.rent_amount)} />
            <Stat label="Balance" tone={l.balance > 0 ? 'text-red-600' : 'text-green-700'}
              value={l.balance > 0 ? kes(l.balance) : l.balance < 0 ? `${kes(-l.balance)} ahead` : 'Settled'}
              hint={l.balance > 0 ? 'Owed, all months' : undefined} />
            <Stat label={`Paid for ${monthLabel(l.period)}`} value={kes(l.paid_this_period)} />
            <Stat label="Deposit held" value={kes(l.deposit)} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="card p-5 lg:col-span-1">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-navy">Tenant and lease</h2>
                <Pill tone={h.tone}>{h.label}</Pill>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div><dt className="text-xs text-gray-500">Tenant</dt><dd className="font-semibold text-gray-900">{l.tenant_name}</dd></div>
                <div>
                  <dt className="text-xs text-gray-500">Contact</dt>
                  <dd className="space-y-1">
                    {l.tenant_phone ? <a href={`tel:${l.tenant_phone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-navy hover:underline"><Phone size={14} /> {l.tenant_phone}</a> : <span className="text-gray-400">No phone</span>}
                    {l.tenant_email && <a href={`mailto:${l.tenant_email}`} className="flex items-center gap-2 text-navy hover:underline"><Mail size={14} /> {l.tenant_email}</a>}
                    <span className="block text-xs text-gray-400">{l.has_account ? 'Has a NATIIR account and can pay in the app' : 'No NATIIR account'}</span>
                  </dd>
                </div>
                <div><dt className="text-xs text-gray-500">Property</dt><dd><Link to={`/property/${l.property_id}`} className="font-semibold text-navy hover:underline">{l.property_title}</Link></dd></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><dt className="text-xs text-gray-500">Started</dt><dd className="font-medium">{fmtDate(l.start_date)}</dd></div>
                  <div><dt className="text-xs text-gray-500">{l.ended_on ? 'Ended' : 'Ends'}</dt><dd className="font-medium">{fmtDate(l.ended_on || l.end_date)}</dd></div>
                </div>
                {l.notes && <div><dt className="text-xs text-gray-500">Notes</dt><dd className="whitespace-pre-line text-gray-700">{l.notes}</dd></div>}
              </dl>

              {canManage && l.status === 'active' && (
                <button onClick={askEnd} disabled={endLease.isPending}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                  <StopCircle size={16} /> End this lease
                </button>
              )}
            </section>

            <section className="card p-5 lg:col-span-2">
              <h2 className="flex items-center gap-2 font-bold text-navy"><FileText size={18} /> Payment history</h2>
              {l.payments.length === 0 ? (
                <p className="mt-4 rounded-lg bg-gray-50 p-10 text-center text-sm text-gray-400">
                  No payments recorded yet.{canManage && l.status === 'active' ? ' Use Record payment when your tenant pays.' : ''}
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="text-left text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="py-2 pr-4">Received</th><th className="py-2 pr-4">For</th><th className="py-2 pr-4">Amount</th>
                        <th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Reference</th><th className="py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {l.payments.map((p) => {
                        const voided = p.status === 'voided'
                        return (
                          <tr key={p.id} className={voided ? 'text-gray-400' : ''}>
                            <td className="py-2.5 pr-4">{fmtDate(p.paid_at)}</td>
                            <td className="py-2.5 pr-4">{monthLabel(p.period)}</td>
                            <td className={`py-2.5 pr-4 font-semibold ${voided ? 'line-through' : 'text-gray-900'}`}>{kes(p.amount)}</td>
                            <td className="py-2.5 pr-4">
                              {METHOD_LABEL[p.method] || p.method}
                              {!p.manual && <span className="ml-1 text-[11px] text-gray-400">(in app)</span>}
                            </td>
                            <td className="py-2.5 pr-4">
                              {p.reference || '—'}
                              {p.note && <span className="block text-xs text-gray-400">{p.note}</span>}
                            </td>
                            <td className="py-2.5 text-right">
                              {voided ? <Pill>Voided</Pill> : (
                                <div className="flex justify-end gap-3">
                                  <button onClick={() => setReceipt(p)} className="text-xs font-semibold text-navy hover:underline">Receipt</button>
                                  {canManage && p.manual && (
                                    <button onClick={() => askVoid(p)} disabled={voidPay.isPending}
                                      className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50">
                                      <Ban size={12} /> Void
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-4 text-xs text-gray-400">
                Billed {kes(l.expected_to_date)} to date, received {kes(l.total_paid)}. Rent is billed in full for each month from the start month.
                Payments made through the app cannot be voided here.
              </p>
            </section>
          </div>
        </div>
      )}

      {pay && l && (
        <RecordPaymentModal lease={l} onClose={() => setPay(false)} onSaved={(p) => setReceipt(p)} />
      )}
      {receipt && l && <ReceiptModal lease={l} payment={receipt} onClose={() => setReceipt(null)} />}
    </ListerLayout>
  )
}