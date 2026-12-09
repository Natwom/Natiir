import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  AlertCircle, ArrowRight, Building2, CreditCard, Eye, EyeOff, Loader2,
  Lock, Mail, ShieldCheck, Ticket, Users,
} from 'lucide-react'
import { useAdminAuth } from '../contexts/AdminAuthContext'

const EMAIL_KEY = 'natiir_admin_email'
const TOAST_ID = 'admin-login' // one login toast at a time, so repeated clicks never stack

// Turns whatever the login call throws into a readable message.
function getErrorMessage(err) {
  if (err?.message === 'Not an admin account') {
    return 'This account does not have admin access.'
  }
  const status = err?.response?.status
  const detail = err?.response?.data?.detail

  if (status === 429) return 'Too many attempts. Please wait a moment and try again.'
  if (status === 401 || status === 400) {
    return typeof detail === 'string' ? detail : 'Invalid email or password.'
  }
  if (status === 403) return typeof detail === 'string' ? detail : 'Access denied.'
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg
  if (typeof detail === 'string') return detail
  if (!err?.response && err?.request) return 'Cannot reach the server. Check your connection.'
  return 'Login failed. Please try again.'
}

const features = [
  { icon: Building2, title: 'Listings', text: 'Review and publish property submissions' },
  { icon: ShieldCheck, title: 'Verifications', text: 'Approve landlords, agents and businesses' },
  { icon: CreditCard, title: 'Payments', text: 'Track M-Pesa transactions and subscriptions' },
  { icon: Ticket, title: 'Support', text: 'Resolve tickets and customer messages' },
]

function readSavedEmail() {
  try { return localStorage.getItem(EMAIL_KEY) || '' } catch { return '' }
}

export default function Login() {
  const [email, setEmail] = useState(readSavedEmail)
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(() => !!readSavedEmail())
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [failed, setFailed] = useState(false) // only used to highlight the fields in red
  const [submitting, setSubmitting] = useState(false)

  const { admin, loading: authLoading, login } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo = location.state?.from?.pathname || '/'

  useEffect(() => { document.title = 'Sign in · NATIIR Admin' }, [])

  // Still restoring the session: avoid flashing the form.
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  // Already signed in: skip the form.
  if (admin && !submitting) return <Navigate to={redirectTo} replace />

  const submit = async (e) => {
    e.preventDefault()
    if (submitting) return

    setFailed(false)
    setSubmitting(true)
    toast.dismiss(TOAST_ID)

    try {
      const me = await login(email.trim(), password)

      try {
        if (remember) localStorage.setItem(EMAIL_KEY, email.trim())
        else localStorage.removeItem(EMAIL_KEY)
      } catch { /* storage unavailable, ignore */ }

      const firstName = (me?.full_name || '').split(' ')[0]
      toast.success(firstName ? `Welcome back, ${firstName}!` : 'Signed in successfully', {
        toastId: TOAST_ID,
        autoClose: 3000,
      })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err), { toastId: TOAST_ID, autoClose: 5000 })
      setFailed(true)
      setPassword('')
      setSubmitting(false)
    }
  }

  const checkCaps = (e) => setCapsLock(!!e.getModifierState?.('CapsLock'))

  const fieldBase =
    'w-full rounded-xl border bg-white py-3 pl-11 text-sm text-gray-900 placeholder-gray-400 outline-none transition disabled:bg-gray-50 disabled:text-gray-500'
  const fieldTone = failed
    ? 'border-red-300 focus:border-red-400 focus:ring-4 focus:ring-red-100'
    : 'border-gray-300 focus:border-accent focus:ring-4 focus:ring-accent/20'

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* ------------------------------ Brand panel ------------------------------ */}
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex xl:p-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            maskImage: 'linear-gradient(to bottom right, black, transparent 75%)',
            WebkitMaskImage: 'linear-gradient(to bottom right, black, transparent 75%)',
          }}
        />
        <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-navy-light blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-xl font-extrabold text-navy shadow-lg shadow-accent/20">
            N
          </div>
          <div className="leading-tight">
            <p className="text-lg font-bold tracking-wide">NATIIR</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">Admin Console</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-accent ring-1 ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Staff workspace
          </span>
          <h2 className="mt-5 text-4xl font-bold leading-tight xl:text-5xl">
            Run the platform <span className="text-accent">with confidence.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/65">
            One secure workspace to manage listings, people, payments and support.
          </p>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur-sm transition hover:bg-white/10"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <Icon size={18} />
                </div>
                <p className="mt-3 text-sm font-semibold">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/55">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between text-xs text-white/45">
          <p>© {new Date().getFullYear()} NATIIR. All rights reserved.</p>
          <p className="flex items-center gap-1.5"><Users size={13} /> Authorised staff only</p>
        </div>
      </aside>

      {/* ------------------------------- Form panel ------------------------------- */}
      <main className="relative flex w-full items-center justify-center px-5 py-10 sm:px-8 lg:w-1/2">
        <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-navy/5 blur-3xl" />

        <div className="relative w-full max-w-md">
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-xl font-extrabold text-accent shadow-lg">
              N
            </div>
            <div className="leading-tight">
              <p className="text-lg font-bold tracking-wide text-navy">NATIIR</p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400">Admin Console</p>
            </div>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-7 shadow-xl shadow-navy/5 sm:p-10">
            <div className="mb-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-accent">
                <ShieldCheck size={24} />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-navy">Welcome back</h1>
              <p className="mt-1.5 text-sm text-gray-500">
                Sign in to continue to the admin console.
              </p>
            </div>

            <form onSubmit={submit} className="space-y-5">
              {/* Email */}
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email address
                </label>
                <div className="relative">
                  <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    autoFocus={!email}
                    required
                    disabled={submitting}
                    placeholder="admin@natiir.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); if (failed) setFailed(false) }}
                    className={`${fieldBase} ${fieldTone} pr-4`}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus={!!email}
                    required
                    disabled={submitting}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (failed) setFailed(false) }}
                    onKeyUp={checkCaps}
                    onKeyDown={checkCaps}
                    onBlur={() => setCapsLock(false)}
                    className={`${fieldBase} ${fieldTone} pr-12`}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {capsLock && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-600">
                    <AlertCircle size={13} /> Caps Lock is on
                  </p>
                )}
              </div>

              {/* Remember */}
              <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-gray-600">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300 accent-navy"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember my email on this device
              </label>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting || !email || !password}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-navy/20 transition hover:bg-navy-light focus:outline-none focus:ring-4 focus:ring-navy/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" /> Signing in…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 flex items-center justify-center gap-2 border-t border-gray-100 pt-6 text-xs text-gray-400">
              <Lock size={13} className="text-accent-dark" />
              Secure connection · All admin activity is logged
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-gray-400">
            Trouble signing in? Contact the platform owner to reset your access.
          </p>
        </div>
      </main>
    </div>
  )
}