import { forwardRef, useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-gray-400">{hint}</span>
      ) : null}
    </label>
  )
}

export const IconInput = forwardRef(function IconInput({ icon: Icon, invalid, className = '', ...props }, ref) {
  return (
    <div className="relative">
      <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        ref={ref}
        aria-invalid={invalid ? 'true' : undefined}
        className={`input pl-10 ${invalid ? 'border-red-400 focus:ring-red-300' : ''} ${className}`}
        {...props}
      />
    </div>
  )
})

export const PasswordField = forwardRef(function PasswordField({ invalid, ...props }, ref) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        ref={ref}
        type={show ? 'text' : 'password'}
        aria-invalid={invalid ? 'true' : undefined}
        className={`input pl-10 pr-11 ${invalid ? 'border-red-400 focus:ring-red-300' : ''}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-gray-400 hover:text-navy"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
})