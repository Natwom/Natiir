import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  Mail, Loader2, Heart, CalendarCheck, Wallet, ShieldCheck, ArrowRight, RotateCcw, LifeBuoy, UserPlus,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { dashboardPath } from '../utils/dashboardPath'
import { errorText } from '../utils/errors'
import AuthLayout from '../components/AuthLayout'
import ResultModal from '../components/ResultModal'
import { Field, IconInput, PasswordField } from '../components/FormControls'

const AUTO_REDIRECT_MS = 3000

const aside = {
  heading: 'Welcome back',
  text: 'Pick up where you left off: your enquiries, viewings, listings and rent in one dashboard.',
  points: [
    [Heart, 'Your saved properties are waiting'],
    [CalendarCheck, 'Track viewings and replies from owners'],
    [Wallet, 'Pay rent and view your payment history'],
    [ShieldCheck, 'Your account is protected with secure sign-in'],
  ],
}

// Turns whatever went wrong into a clear message for the popup
function describe(e) {
  if (!e?.response) {
    return {
      kind: 'network',
      title: 'Cannot reach NATIIR',
      message: 'We could not connect to the server. Check your internet connection, then try again.',
    }
  }
  const status = e.response.status
  if (status === 401) {
    return {
      kind: 'credentials',
      title: 'Sign in failed',
      message: 'The email or password you entered is not correct. Check them and try again.',
    }
  }
  if (status === 403) {
    return {
      kind: 'suspended',
      title: 'Account suspended',
      message: 'This account has been suspended, so you cannot sign in right now. Contact support if you think this is a mistake.',
    }
  }
  if (status === 429) {
    return {
      kind: 'other',
      title: 'Too many attempts',
      message: 'Please wait a few minutes before trying to sign in again.',
    }
  }
  if (status >= 500) {
    return {
      kind: 'other',
      title: 'Something went wrong on our side',
      message: 'We could not sign you in because of a server problem. Please try again in a moment.',
    }
  }
  return { kind: 'other', title: 'Sign in failed', message: errorText(e, 'We could not sign you in') }
}

export default function Login() {
  const { register, handleSubmit, setFocus, resetField, formState: { errors } } = useForm()
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()

  // idle -> submitting -> success | error. While not idle, we never auto-redirect.
  const [phase, setPhase] = useState('idle')
  const [welcome, setWelcome] = useState(null)
  const [failure, setFailure] = useState(null)

  const target = dashboardPath(welcome)
  const firstName = (welcome?.full_name || '').trim().split(' ')[0]

  // After a successful sign-in, move on automatically (the button does the same, sooner)
  useEffect(() => {
    if (phase !== 'success') return undefined
    const t = setTimeout(() => navigate(target, { replace: true }), AUTO_REDIRECT_MS)
    return () => clearTimeout(t)
  }, [phase, target, navigate])

  // Someone who is already signed in has no reason to see this page
  if (!loading && user && phase === 'idle') return <Navigate to={dashboardPath(user)} replace />

  const onSubmit = async (data) => {
    setPhase('submitting')
    try {
      const me = await login(data.email.trim(), data.password)
      setWelcome(me)
      setPhase('success')
    } catch (e) {
      setFailure(describe(e))
      setPhase('error')
    }
  }

  const tryAgain = () => {
    setPhase('idle')
    resetField('password')
    setTimeout(() => setFocus('password'), 60)
  }

  const submitting = phase === 'submitting'

  return (
    <AuthLayout
      aside={aside}
      title="Sign in to NATIIR"
      subtitle="Enter your email and password to continue."
      footer={<>New to NATIIR? <Link to="/register" className="font-semibold text-navy hover:text-accent-dark">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Email" error={errors.email?.message}>
          <IconInput icon={Mail} type="email" placeholder="you@example.com" autoComplete="email"
            invalid={!!errors.email}
            {...register('email', { required: 'Email is required' })} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <PasswordField placeholder="Your password" autoComplete="current-password"
            invalid={!!errors.password}
            {...register('password', { required: 'Password is required' })} />
        </Field>

        <button className="btn-primary w-full py-3 text-base" disabled={submitting}>
          {submitting ? <><Loader2 size={18} className="animate-spin" /> Signing in…</> : 'Sign in'}
        </button>
      </form>

      {/* ---------- Success popup ---------- */}
      {phase === 'success' && (
        <ResultModal
          type="success"
          title={firstName ? `Welcome back, ${firstName}!` : 'Welcome back!'}
          message="You have signed in successfully."
          detail={welcome?.email ? `Signed in as ${welcome.email}` : undefined}
          progressMs={AUTO_REDIRECT_MS}
        >
          <button className="btn-primary w-full py-3 text-base" autoFocus
            onClick={() => navigate(target, { replace: true })}>
            {target === '/' ? 'Continue' : 'Go to your dashboard'} <ArrowRight size={18} />
          </button>
          <p className="text-xs text-gray-400">Taking you there automatically…</p>
        </ResultModal>
      )}

      {/* ---------- Failure popup ---------- */}
      {phase === 'error' && failure && (
        <ResultModal type="error" title={failure.title} message={failure.message} onClose={tryAgain}>
          <button className="btn-primary w-full py-3 text-base" autoFocus onClick={tryAgain}>
            <RotateCcw size={18} /> Try again
          </button>
          {failure.kind === 'credentials' && (
            <Link to="/register" className="btn-outline w-full"><UserPlus size={16} /> Create an account</Link>
          )}
          {(failure.kind === 'suspended' || failure.kind === 'other') && (
            <Link to="/contact" className="btn-outline w-full"><LifeBuoy size={16} /> Contact support</Link>
          )}
        </ResultModal>
      )}
    </AuthLayout>
  )
}