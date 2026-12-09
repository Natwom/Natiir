import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  User, Mail, Phone, Check, Loader2, Home, KeyRound, Building2, UserCheck, Briefcase,
  ClipboardList, HardHat, TrendingUp, Search, MessageSquare, Wallet, ListPlus, ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { dashboardPath } from '../utils/dashboardPath'
import { errorText } from '../utils/errors'
import { TERMS_VERSION } from '../utils/legalConfig'
import AuthLayout from '../components/AuthLayout'
import LegalModal from '../components/LegalModal'
import { Field, IconInput, PasswordField } from '../components/FormControls'

const roleOptions = [
  ['buyer', 'Buyer', 'Looking to buy property', Home],
  ['tenant', 'Tenant', 'Looking to rent', KeyRound],
  ['landlord', 'Landlord / Owner', 'List and rent out property', Building2],
  ['agent', 'Agent', 'Market properties for clients', UserCheck],
  ['agency', 'Agency', 'Manage a team and listings', Briefcase],
  ['manager', 'Property manager', 'Manage rentals and tenants', ClipboardList],
  ['developer', 'Developer', 'Sell new developments', HardHat],
  ['investor', 'Investor', 'Find investment opportunities', TrendingUp],
]

const aside = {
  heading: "Join Kenya's property marketplace",
  text: 'One account to search, enquire, list and pay, whichever side of the market you are on.',
  points: [
    [Search, 'Search reviewed listings for sale and rent'],
    [MessageSquare, 'Message owners and book viewings in one place'],
    [Wallet, 'Pay rent with M-Pesa and keep every receipt'],
    [ListPlus, 'List your own properties and manage enquiries'],
  ],
}

const strengthLabels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
const strengthColours = ['bg-red-400', 'bg-red-400', 'bg-yellow-400', 'bg-green-400', 'bg-green-500']

function strength(pw = '') {
  if (pw.length < 8) return 0
  let s = 1
  if (pw.length >= 12) s++
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++
  return Math.min(s, 4)
}

// 0712 345 678, +254712345678 and 712345678 all become 254712345678
function normalisePhone(raw) {
  const digits = (raw || '').replace(/\D/g, '')
  if (!digits) return null
  if (digits.startsWith('254')) return digits
  if (digits.startsWith('0')) return `254${digits.slice(1)}`
  return `254${digits}`
}
const validPhone = (v) =>
  !v || /^254[17]\d{8}$/.test(normalisePhone(v) || '') || 'Enter a valid Kenyan number, e.g. 0712 345 678'

const linkBtn = 'font-semibold text-navy underline hover:text-accent-dark'

export default function Register() {
  const {
    register, handleSubmit, watch, setValue, formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { terms: false } })
  const [roles, setRoles] = useState(['buyer'])
  const [legal, setLegal] = useState(null) // null | 'terms' | 'privacy'
  const { user, loading, register: registerUser } = useAuth()
  const navigate = useNavigate()

  const pw = watch('password') || ''
  const score = strength(pw)

  if (!loading && user) return <Navigate to={dashboardPath(user)} replace />

  const toggleRole = (role) =>
    setRoles((prev) => {
      if (prev.includes(role)) return prev.length === 1 ? prev : prev.filter((r) => r !== role)
      return [...prev, role]
    })

  const agree = () => setValue('terms', true, { shouldValidate: true })

  const onSubmit = async (data) => {
    try {
      const me = await registerUser({
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone: normalisePhone(data.phone),
        password: data.password,
        roles,
        accept_terms: Boolean(data.terms),
        terms_version: TERMS_VERSION,
      })
      toast.success('Account created. Welcome to NATIIR!')
      navigate(dashboardPath(me))
    } catch (e) {
      toast.error(errorText(e, 'Registration failed'))
    }
  }

  return (
    <AuthLayout
      aside={aside}
      title="Create your account"
      subtitle="It takes less than a minute. No payment needed."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-navy hover:text-accent-dark">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Full name" error={errors.full_name?.message}>
          <IconInput icon={User} placeholder="Jane Wanjiru" autoComplete="name" invalid={!!errors.full_name}
            {...register('full_name', { required: 'Full name is required' })} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" error={errors.email?.message}>
            <IconInput icon={Mail} type="email" placeholder="you@example.com" autoComplete="email"
              invalid={!!errors.email}
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
              })} />
          </Field>
          <Field label="Phone (optional)" error={errors.phone?.message} hint="Used for M-Pesa and viewings">
            <IconInput icon={Phone} type="tel" placeholder="0712 345 678" autoComplete="tel"
              invalid={!!errors.phone}
              {...register('phone', { validate: validPhone })} />
          </Field>
        </div>

        <div>
          <Field label="Password" error={errors.password?.message}>
            <PasswordField placeholder="8 to 72 characters" autoComplete="new-password"
              invalid={!!errors.password}
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'At least 8 characters' },
                maxLength: { value: 72, message: 'At most 72 characters' },
              })} />
          </Field>
          {pw && (
            <div className="mt-2" aria-live="polite">
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? strengthColours[score] : 'bg-gray-200'}`} />
                ))}
              </div>
              <p className="mt-1 text-xs text-gray-500">Password strength: {strengthLabels[score]}</p>
            </div>
          )}
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-gray-700">I am a… <span className="font-normal text-gray-400">(choose all that apply)</span></legend>
          <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
            {roleOptions.map(([val, label, desc, Icon]) => {
              const on = roles.includes(val)
              return (
                <button type="button" key={val} onClick={() => toggleRole(val)} aria-pressed={on}
                  className={`relative flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    on ? 'border-navy bg-navy/5 ring-1 ring-navy' : 'border-gray-200 hover:border-navy/40'}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    on ? 'bg-navy text-accent' : 'bg-gray-100 text-gray-500'}`}>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-navy">{label}</span>
                    <span className="block text-xs text-gray-500">{desc}</span>
                  </span>
                  {on && (
                    <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-navy text-accent">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>

        {/* ---------- Terms and privacy ---------- */}
        <div className={`rounded-xl border p-4 ${errors.terms ? 'border-red-300 bg-red-50/50' : 'border-gray-200 bg-gray-50'}`}>
          <p className="flex items-center gap-2 text-sm font-semibold text-navy">
            <ShieldCheck size={16} /> In short
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-gray-600">
            <li>We use your name, email and phone to run your account. Your password is stored in scrambled (hashed) form.</li>
            <li>When you send an enquiry, the listing owner can see your name and contact details.</li>
            <li>We do not sell your personal data.</li>
          </ul>

          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-gray-700">
            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 accent-navy"
              {...register('terms', { required: 'Please accept the Terms and the Privacy Policy to continue' })} />
            <span>
              I am 18 or older, and I agree to the{' '}
              <button type="button" className={linkBtn} onClick={(e) => { e.preventDefault(); setLegal('terms') }}>Terms and Conditions</button>
              {' '}and the{' '}
              <button type="button" className={linkBtn} onClick={(e) => { e.preventDefault(); setLegal('privacy') }}>Privacy Policy</button>.
            </span>
          </label>
          {errors.terms && <p role="alert" className="mt-2 text-xs text-red-600">{errors.terms.message}</p>}
        </div>

        <button className="btn-primary w-full py-3 text-base" disabled={isSubmitting}>
          {isSubmitting ? <><Loader2 size={18} className="animate-spin" /> Creating account…</> : 'Create account'}
        </button>
      </form>

      {legal && <LegalModal initial={legal} onClose={() => setLegal(null)} onAgree={agree} />}
    </AuthLayout>
  )
}