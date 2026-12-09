import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Loader2 } from 'lucide-react'
import client from '../../api/client'
import { refreshLeases } from '../../hooks/useLeases'
import { errorText } from '../../utils/errors'
import { kes } from '../../utils/listerStats'
import { METHODS, monthOptions, thisMonth, todayStr } from '../../utils/leases'
import { Modal } from './ui'

function F({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1 block text-xs text-red-600">{error}</span>
        : hint ? <span className="mt-1 block text-xs text-gray-400">{hint}</span> : null}
    </label>
  )
}

export default function RecordPaymentModal({ lease, onClose, onSaved }) {
  const qc = useQueryClient()
  const months = useMemo(() => monthOptions(), [])
  const owing = Math.round(lease.outstanding_this_period || 0)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      amount: owing > 0 ? owing : Math.round(lease.rent_amount),
      period: thisMonth(), method: 'cash', paid_on: todayStr(), reference: '', note: '',
    },
  })

  const onSubmit = async (d) => {
    try {
      const res = await client.post(`/leases/${lease.lease_id}/payments`, {
        amount: Number(d.amount),
        period: d.period,
        method: d.method,
        paid_on: d.paid_on || null,
        reference: d.reference?.trim() || null,
        note: d.note?.trim() || null,
      })
      toast.success('Payment recorded')
      refreshLeases(qc, lease.lease_id)
      onClose()
      onSaved?.(res.data)
    } catch (e) {
      toast.error(errorText(e, 'Could not record the payment'))
    }
  }

  return (
    <Modal title={`Record a payment: ${lease.tenant_name}`} onClose={onClose}>
      <div className="mb-4 rounded-xl bg-gray-50 p-4 text-sm">
        <div className="flex justify-between"><span className="text-gray-500">Monthly rent</span><span className="font-semibold">{kes(lease.rent_amount)}</span></div>
        <div className="mt-1 flex justify-between">
          <span className="text-gray-500">Balance now</span>
          <span className={`font-semibold ${lease.balance > 0 ? 'text-red-600' : 'text-green-700'}`}>
            {lease.balance > 0 ? `${kes(lease.balance)} owed` : lease.balance < 0 ? `${kes(-lease.balance)} ahead` : 'Settled'}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Amount received (KSh) *" error={errors.amount?.message}>
            <input className="input" type="number" step="any" min="0" inputMode="decimal"
              {...register('amount', { required: 'Amount is required', min: { value: 1, message: 'Must be above 0' } })} />
          </F>
          <F label="Rent for *" hint="The month this payment covers">
            <select className="input" {...register('period')}>
              {months.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </F>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <F label="How was it paid? *">
            <select className="input" {...register('method')}>
              {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </F>
          <F label="Date received *" error={errors.paid_on?.message}>
            <input className="input" type="date" max={todayStr()}
              {...register('paid_on', { required: 'Date is required' })} />
          </F>
        </div>

        <F label="Reference (optional)" hint="M-Pesa code, bank reference or receipt number">
          <input className="input" placeholder="e.g. SJK4X9ABCD" {...register('reference')} />
        </F>
        <F label="Note (optional)">
          <input className="input" placeholder="e.g. Paid by his brother" {...register('note')} />
        </F>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : 'Record payment'}
          </button>
        </div>
      </form>
    </Modal>
  )
}