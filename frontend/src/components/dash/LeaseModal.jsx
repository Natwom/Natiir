import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Loader2 } from 'lucide-react'
import client from '../../api/client'
import { useListings } from '../../hooks/useListerData'
import { refreshLeases } from '../../hooks/useLeases'
import { errorText } from '../../utils/errors'
import { todayStr } from '../../utils/leases'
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

export default function LeaseModal({ onClose, onCreated }) {
  const qc = useQueryClient()
  const { data: props = [], isLoading } = useListings()
  const [mode, setMode] = useState('account')
  const {
    register, handleSubmit, watch, setValue, getValues, formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { start_date: todayStr(), deposit: 0, property_id: '', mark_rented: true } })

  const propertyId = watch('property_id')
  useEffect(() => {
    const p = props.find((x) => String(x.id) === String(propertyId))
    if (p && p.listing_type === 'rent' && !getValues('rent_amount')) setValue('rent_amount', Number(p.price))
  }, [propertyId, props]) // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = async (d) => {
    const payload = {
      property_id: Number(d.property_id),
      start_date: d.start_date,
      end_date: d.end_date || null,
      rent_amount: Number(d.rent_amount),
      deposit: Number(d.deposit || 0),
      notes: d.notes?.trim() || null,
      mark_rented: Boolean(d.mark_rented),
      ...(mode === 'account'
        ? { tenant_email: d.tenant_email.trim() }
        : { tenant_name: d.tenant_name.trim(), tenant_phone: d.tenant_phone?.trim() || null }),
    }
    try {
      const res = await client.post('/leases', payload)
      toast.success('Lease created')
      refreshLeases(qc)
      onClose()
      onCreated?.(res.data.lease_id)
    } catch (e) {
      toast.error(errorText(e, 'Could not create the lease'))
    }
  }

  return (
    <Modal title="New lease" onClose={onClose} size="lg">
      {isLoading ? (
        <div className="h-40 animate-pulse rounded-lg bg-gray-100" />
      ) : props.length === 0 ? (
        <div className="py-6 text-center text-sm text-gray-600">
          <p>You do not have any properties yet. A lease belongs to a property you have added.</p>
          <Link to="/dashboard/landlord/add" onClick={onClose} className="btn-primary mt-4">Add a property</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <F label="Property *" error={errors.property_id?.message}>
            <select className="input" {...register('property_id', { required: 'Choose a property' })}>
              <option value="">Select a property</option>
              {props.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.reference}){p.status !== 'published' && p.status !== 'rented' ? ` · ${String(p.status).replaceAll('_', ' ')}` : ''}
                </option>
              ))}
            </select>
          </F>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-gray-700">Who is the tenant?</span>
            <div className="inline-flex rounded-xl bg-gray-100 p-1" role="tablist">
              {[['account', 'Has a NATIIR account'], ['manual', 'No account']].map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                    mode === k ? 'bg-navy text-accent shadow' : 'text-gray-600 hover:text-navy'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {mode === 'account' ? (
            <F label="Tenant's NATIIR email *" error={errors.tenant_email?.message}
              hint="They will see this lease on their dashboard and can pay rent with M-Pesa.">
              <input className="input" type="email" placeholder="tenant@example.com"
                {...register('tenant_email', {
                  required: 'Tenant email is required',
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                })} />
            </F>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Tenant's name *" error={errors.tenant_name?.message}>
                <input className="input" placeholder="e.g. John Mwangi"
                  {...register('tenant_name', { required: "Tenant's name is required" })} />
              </F>
              <F label="Tenant's phone" hint="Optional, for your own records">
                <input className="input" type="tel" placeholder="0712 345 678" {...register('tenant_phone')} />
              </F>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Start date *" error={errors.start_date?.message}>
              <input className="input" type="date" {...register('start_date', { required: 'Start date is required' })} />
            </F>
            <F label="End date (optional)" error={errors.end_date?.message}>
              <input className="input" type="date"
                {...register('end_date', {
                  validate: (v) => !v || v > getValues('start_date') || 'End date must be after the start date',
                })} />
            </F>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Monthly rent (KSh) *" error={errors.rent_amount?.message}>
              <input className="input" type="number" step="any" min="0" inputMode="decimal"
                {...register('rent_amount', { required: 'Rent is required', min: { value: 1, message: 'Must be above 0' } })} />
            </F>
            <F label="Deposit held (KSh)" error={errors.deposit?.message} hint="Recorded on the lease only">
              <input className="input" type="number" step="any" min="0" inputMode="decimal"
                {...register('deposit', { min: { value: 0, message: 'Cannot be negative' } })} />
            </F>
          </div>

          <F label="Notes (optional)">
            <textarea className="input resize-y" rows={2} placeholder="e.g. Rent due on the 5th. Water billed separately." {...register('notes')} />
          </F>

          <label className="flex items-start gap-2.5 text-sm text-gray-600">
            <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-navy" {...register('mark_rented')} />
            <span>Mark the property as rented, so it no longer shows on the marketplace.</span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 size={16} className="animate-spin" /> Creating…</> : 'Create lease'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}