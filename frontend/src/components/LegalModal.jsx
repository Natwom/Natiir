import { useEffect, useRef, useState } from 'react'
import { X, FileText, Shield, Check } from 'lucide-react'
import LegalDocument from './LegalDocument'
import { LAST_UPDATED } from '../utils/legalConfig'

const TABS = [['terms', 'Terms and Conditions', FileText], ['privacy', 'Privacy Policy', Shield]]

export default function LegalModal({ initial = 'terms', onClose, onAgree }) {
  const [doc, setDoc] = useState(initial)
  const scroller = useRef(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  useEffect(() => { scroller.current?.scrollTo({ top: 0 }) }, [doc])

  return (
    <div className="modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label="Terms and Privacy Policy"
        onClick={(e) => e.stopPropagation()}
        className="modal-pop flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="inline-flex rounded-xl bg-gray-100 p-1" role="tablist">
            {TABS.map(([key, label, Icon]) => (
              <button key={key} type="button" role="tab" aria-selected={doc === key} onClick={() => setDoc(key)}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  doc === key ? 'bg-navy text-accent shadow' : 'text-gray-600 hover:text-navy'}`}>
                <Icon size={15} /> <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{key === 'terms' ? 'Terms' : 'Privacy'}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100">
            <X size={20} />
          </button>
        </div>

        <div ref={scroller} className="flex-1 overflow-y-auto px-6 py-5">
          <p className="mb-4 text-xs text-gray-400">Last updated {LAST_UPDATED}</p>
          <LegalDocument doc={doc} compact />
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:justify-end">
          <button type="button" className="btn-outline" onClick={onClose}>Close</button>
          <button type="button" className="btn-primary" onClick={() => { onAgree(); onClose() }}>
            <Check size={16} /> I have read and agree to both
          </button>
        </div>
      </div>
    </div>
  )
}