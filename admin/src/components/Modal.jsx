import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' }
const stack = [] // so Escape only closes the top-most modal

export default function Modal({ open, onClose, title, subtitle, size = 'md', z = 'z-40', footer, children }) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const id = Symbol('modal')
    stack.push(id)
    const onKey = (e) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === id) closeRef.current?.()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      const i = stack.indexOf(id)
      if (i > -1) stack.splice(i, 1)
      document.body.style.overflow = prev
    }
  }, [open])

  if (!open) return null
  return (
    <div className={`fixed inset-0 ${z} flex items-end justify-center sm:items-center sm:p-4`} role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-navy/60 backdrop-blur-sm" onClick={() => closeRef.current?.()} />
      <div className={`relative flex max-h-[92vh] w-full ${sizes[size]} flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`}>
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-navy">{title}</h2>
              {subtitle && <p className="truncate text-sm text-gray-500">{subtitle}</p>}
            </div>
            <button onClick={() => closeRef.current?.()} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600" aria-label="Close">
              <X size={18} />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 bg-gray-50/60 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}