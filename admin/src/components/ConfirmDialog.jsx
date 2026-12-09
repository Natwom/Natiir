import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import Modal from './Modal'

const tones = { primary: 'btn-primary', success: 'btn-success', danger: 'btn-danger' }

// Replaces window.prompt / window.confirm. onConfirm receives the typed text (if withInput).
export default function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', tone = 'primary',
  withInput = false, inputLabel = 'Notes (optional)', placeholder = '', required = false,
  busy = false, onConfirm, onCancel,
}) {
  const [text, setText] = useState('')
  useEffect(() => { if (open) setText('') }, [open])
  const disabled = busy || (withInput && required && !text.trim())

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onCancel}
      title={title}
      size="sm"
      z="z-[60]"
      footer={
        <>
          <button className="btn-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={tones[tone]} disabled={disabled} onClick={() => onConfirm(text.trim())}>
            {busy && <Loader2 size={15} className="animate-spin" />} {confirmLabel}
          </button>
        </>
      }
    >
      {message && <p className="text-sm leading-relaxed text-gray-600">{message}</p>}
      {withInput && (
        <div className={message ? 'mt-4' : ''}>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">
            {inputLabel}{required && <span className="text-red-500"> *</span>}
          </label>
          <textarea
            className="input min-h-[96px] resize-y"
            placeholder={placeholder}
            value={text}
            autoFocus
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
      )}
    </Modal>
  )
}