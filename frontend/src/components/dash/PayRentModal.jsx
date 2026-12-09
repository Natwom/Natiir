import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Loader2, Smartphone, CheckCircle2, FlaskConical } from 'lucide-react'
import client from '../../api/client'
import { useAuth } from '../../contexts/AuthContext'
import { errorText } from '../../utils/errors'
import { kes } from '../../utils/listerStats'
import { Modal } from './ui'

export default function PayRentModal({ lease, onClose }) {
  const { user } = useAuth()
  const qc = useQueryClient()

  const max = Math.max(1, Math.round(lease.rent_amount))
  const due = Math.round(lease.outstanding_this_period)
  const [phone, setPhone] = useState(user?.phone || '')
  const [amount, setAmount] = useState(String(due > 0 ? Math.min(due, max) : max))
  const [sent, setSent] = useState(null)
  const startDue = useRef(lease.outstanding_this_period)

  const amountNum = Number(amount)
  const amountOk = Number.isInteger(amountNum) && amountNum >= 1 && amountNum <= max

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['my-leases'] })
    qc.invalidateQueries({ queryKey: ['payments'] })
  }

  const pay = useMutation({
    mutationFn: () => client.post('/payments/initiate', {
      phone: phone.trim(), purpose: 'rent', reference_id: lease.lease_id, amount: amountNum,
    }).then((r) => r.data),
    onSuccess: (d) => setSent(d),
    onError: (e) => toast.error(errorText(e, 'Could not start the payment')),
  })

  const simulate = useMutation({
    mutationFn: () => client.post(`/payments/${sent.checkout_request_id}/mock-confirm`),
    onSuccess: () => { toast.success('Payment recorded (sandbox)'); refresh(); onClose() },
    onError: (e) => toast.error(errorText(e, 'Could not confirm the sandbox payment')),
  })

  // Real M-Pesa: check for the confirmation every 5 seconds, for up to a minute
  useEffect(() => {
    if (!sent || sent.mock) return undefined
    let n = 0
    const t = setInterval(() => { n += 1; refresh(); if (n >= 12) clearInterval(t) }, 5000)
    return () => clearInterval(t)
  }, [sent]) // eslint-disable-line react-hooks/exhaustive-deps

  // The lease prop is refreshed by the parent, so a lower balance means the payment arrived
  useEffect(() => {
    if (sent && !sent.mock && lease.outstanding_this_period < startDue.current - 0.5) {
      toast.success('Payment received. Thank you!')
      onClose()
    }
  }, [lease.outstanding_this_period]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal title={`Pay rent: ${lease.property_title}`} onClose={onClose}>
      {!sent ? (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (amountOk) pay.mutate() }}>
          <div className="rounded-xl bg-gray-50 p-4 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Monthly rent</span><span className="font-semibold">{kes(lease.rent_amount)}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-gray-500">Paid for {lease.period}</span><span className="font-semibold">{kes(lease.paid_this_period)}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-gray-500">Still due</span><span className="font-semibold text-red-600">{kes(lease.outstanding_this_period)}</span></div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-gray-700">M-Pesa phone number</span>
            <input className="input" type="tel" inputMode="tel" placeholder="0712 345 678" autoComplete="tel"
              value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-gray-700">Amount (KSh)</span>
            <input className="input" type="number" min="1" max={max} step="1" inputMode="numeric"
              value={amount} onChange={(e) => setAmount(e.target.value)} required />
            <span className={`mt-1 block text-xs ${amountOk ? 'text-gray-400' : 'text-red-600'}`}>
              Whole shillings, between 1 and {max.toLocaleString()}
            </span>
          </label>

          <button className="btn-primary w-full py-3" disabled={pay.isPending || !amountOk || !phone.trim()}>
            {pay.isPending ? <><Loader2 size={18} className="animate-spin" /> Sending request…</> : <><Smartphone size={18} /> Pay {amountOk ? kes(amountNum) : ''} with M-Pesa</>}
          </button>
        </form>
      ) : sent.mock ? (
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-3 rounded-xl bg-yellow-50 p-4 text-yellow-900">
            <FlaskConical size={20} className="mt-0.5 shrink-0" />
            <p><strong>Sandbox mode.</strong> M-Pesa is not connected yet, so no real prompt was sent to your phone. You can simulate a successful payment to test the flow.</p>
          </div>
          <button className="btn-primary w-full py-3" disabled={simulate.isPending} onClick={() => simulate.mutate()}>
            {simulate.isPending ? <><Loader2 size={18} className="animate-spin" /> Recording…</> : 'Simulate a successful payment'}
          </button>
          <button className="btn-outline w-full" onClick={onClose}>Cancel</button>
        </div>
      ) : (
        <div className="space-y-4 text-center text-sm">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600"><Smartphone size={30} /></span>
          <div>
            <p className="text-lg font-bold text-navy">Check your phone</p>
            <p className="mt-1 text-gray-600">Enter your M-Pesa PIN to pay {kes(sent.amount)}. This window updates when the payment is confirmed.</p>
          </div>
          <p className="flex items-center justify-center gap-2 text-xs text-gray-400"><Loader2 size={14} className="animate-spin" /> Waiting for confirmation…</p>
          <button className="btn-outline w-full" onClick={onClose}>Close</button>
        </div>
      )}
    </Modal>
  )
}