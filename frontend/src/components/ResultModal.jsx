import { useEffect, useRef } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

const THEME = {
  success: { Icon: CheckCircle2, bar: 'from-green-400 to-emerald-600', ring: 'bg-green-400', circle: 'bg-green-100 text-green-600' },
  error: { Icon: XCircle, bar: 'from-red-400 to-red-600', ring: 'bg-red-400', circle: 'bg-red-100 text-red-600' },
}

export default function ResultModal({ type = 'success', title, message, detail, onClose, progressMs, children }) {
  const theme = THEME[type] || THEME.success
  const { Icon } = theme
  const boxRef = useRef(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    boxRef.current?.focus()
    const onKey = (e) => { if (e.key === 'Escape' && onClose) onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={boxRef}
        tabIndex={-1}
        role={type === 'error' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby="result-title"
        aria-describedby="result-message"
        onClick={(e) => e.stopPropagation()}
        className="modal-pop relative w-full max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-2xl outline-none"
      >
        <div className={`h-1.5 w-full bg-gradient-to-r ${theme.bar}`} />

        <div className="px-6 pb-7 pt-8 sm:px-8">
          <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center">
            <span className={`icon-ring absolute inset-0 rounded-full ${theme.ring}`} aria-hidden="true" />
            <span className={`${type === 'error' ? 'icon-shake' : 'icon-pop'} relative flex h-20 w-20 items-center justify-center rounded-full ${theme.circle}`}>
              <Icon size={44} strokeWidth={2.2} />
            </span>
          </div>

          <h2 id="result-title" className="text-2xl font-extrabold tracking-tight text-navy">{title}</h2>
          <p id="result-message" className="mt-2 text-sm leading-relaxed text-gray-600">{message}</p>
          {detail && <p className="mt-1 text-xs text-gray-400">{detail}</p>}

          {children && <div className="mt-6 flex flex-col gap-3">{children}</div>}
        </div>

        {progressMs && (
          <div className="h-1.5 w-full bg-gray-100" aria-hidden="true">
            <div className={`h-full bg-gradient-to-r ${theme.bar}`} style={{ animation: `bar-fill ${progressMs}ms linear forwards` }} />
          </div>
        )}
      </div>
    </div>
  )
}