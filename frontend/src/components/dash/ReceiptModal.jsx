import { Printer } from 'lucide-react'
import { kes } from '../../utils/listerStats'
import { METHOD_LABEL, fmtDate, monthLabel } from '../../utils/leases'
import { Modal } from './ui'

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-6 border-b border-gray-100 py-2 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-900">{children || '—'}</span>
    </div>
  )
}

export default function ReceiptModal({ lease, payment, onClose }) {
  const number = `RCT-${String(payment.id).padStart(6, '0')}`
  return (
    <Modal title="Rent receipt" onClose={onClose}>
      <div id="print-area">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-2xl font-extrabold text-navy">NATIIR</p>
            <p className="text-xs text-gray-500">Rent receipt</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold text-gray-900">{number}</p>
            <p className="text-gray-500">{fmtDate(payment.paid_at)}</p>
          </div>
        </div>

        <div className="my-5 rounded-xl bg-gray-50 p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-gray-500">Amount received</p>
          <p className="mt-1 text-3xl font-extrabold text-navy">{kes(payment.amount)}</p>
        </div>

        <Row label="Received from">{lease.tenant_name}</Row>
        <Row label="Property">{lease.property_title}</Row>
        <Row label="Rent for">{monthLabel(payment.period)}</Row>
        <Row label="Payment method">{METHOD_LABEL[payment.method] || payment.method}</Row>
        <Row label="Reference">{payment.reference}</Row>
        <Row label="Received by">{lease.landlord_name}</Row>
        {payment.note && <Row label="Note">{payment.note}</Row>}
        {payment.status === 'voided' && <p className="mt-3 text-center text-sm font-bold text-red-600">VOIDED</p>}

        <p className="mt-6 text-center text-xs text-gray-400">
          Recorded on NATIIR. This receipt confirms the payment above and is not a legal tenancy document.
        </p>
      </div>

      <div className="no-print mt-5 flex justify-end gap-3">
        <button className="btn-outline" onClick={onClose}>Close</button>
        <button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> Print or save as PDF</button>
      </div>
    </Modal>
  )
}