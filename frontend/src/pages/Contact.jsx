import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  Mail, Phone, MapPin, Clock, User, Send, CheckCircle2, Loader2, HelpCircle, Search,
} from 'lucide-react'
import client from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { errorText } from '../utils/errors'
import { Field, IconInput } from '../components/FormControls'

const topics = [
  ['general', 'General question'], ['listing', 'Listing a property'],
  ['viewing', 'Viewings and enquiries'], ['payments', 'Payments and rent'],
  ['verification', 'Verification'], ['report', 'Report a listing or user'],
  ['other', 'Something else'],
]

const MAX = 2000

// Shown only when you set them in frontend/.env, so nothing is invented
const env = import.meta.env
const contactCards = [
  [Mail, 'Email', env.VITE_CONTACT_EMAIL, (v) => `mailto:${v}`],
  [Phone, 'Phone', env.VITE_CONTACT_PHONE, (v) => `tel:${v.replace(/\s/g, '')}`],
  [MapPin, 'Office', env.VITE_CONTACT_ADDRESS, null],
  [Clock, 'Hours', env.VITE_CONTACT_HOURS, null],
].filter(([, , value]) => value)

export default function Contact() {
  const { user } = useAuth()
  const [sent, setSent] = useState(null)
  const {
    register, handleSubmit, watch, reset, setValue, getValues, formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { topic: 'general', website: '' } })

  useEffect(() => { document.title = 'Contact NATIIR' }, [])

  // Pre-fill name and email for signed-in users
  useEffect(() => {
    if (!user) return
    if (!getValues('name')) setValue('name', user.full_name || '')
    if (!getValues('email')) setValue('email', user.email || '')
  }, [user, getValues, setValue])

  const len = (watch('message') || '').length

  const onSubmit = async (d) => {
    try {
      const res = await client.post('/contact', {
        name: d.name.trim(),
        email: d.email.trim(),
        phone: d.phone?.trim() || null,
        topic: d.topic,
        message: d.message.trim(),
        website: d.website,
      })
      setSent({ id: res.data.id, email: d.email.trim() })
      reset({ topic: 'general', website: '' })
    } catch (e) {
      toast.error(errorText(e, 'Could not send your message'))
    }
  }

  return (
    <div>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center md:py-20">
          <h1 className="fade-up text-4xl font-extrabold tracking-tight md:text-5xl">
            Get in <span className="text-accent">touch</span>
          </h1>
          <p className="fade-up mx-auto mt-4 max-w-2xl text-white/70" style={{ animationDelay: '0.1s' }}>
            Questions about a listing, your account, payments or verification? Send us a message
            and our team will read it and get back to you by email.
          </p>
        </div>
      </section>

      <section className="mx-auto -mt-8 max-w-6xl px-4 pb-16">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* ---------- Form ---------- */}
          <div className="card p-6 shadow-xl sm:p-8 lg:col-span-2">
            {sent ? (
              <div className="flex flex-col items-center py-10 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                  <CheckCircle2 size={34} />
                </span>
                <h2 className="mt-5 text-2xl font-bold text-navy">Message received</h2>
                <p className="mt-2 max-w-md text-gray-600">
                  Thank you. We will reply to <span className="font-semibold">{sent.email}</span>.
                  {sent.id > 0 && <> Your reference is <span className="font-semibold">#{sent.id}</span>.</>}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button className="btn-outline" onClick={() => setSent(null)}>Send another message</button>
                  <Link to="/properties" className="btn-primary"><Search size={16} /> Browse properties</Link>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-bold text-navy">Send us a message</h2>
                <p className="mt-1 text-sm text-gray-500">Fields marked with * are required.</p>

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Your name *" error={errors.name?.message}>
                      <IconInput icon={User} placeholder="Daniel Natwom" autoComplete="name" invalid={!!errors.name}
                        {...register('name', {
                          required: 'Your name is required',
                          minLength: { value: 2, message: 'At least 2 characters' },
                        })} />
                    </Field>
                    <Field label="Email *" error={errors.email?.message}>
                      <IconInput icon={Mail} type="email" placeholder="you@example.com" autoComplete="email"
                        invalid={!!errors.email}
                        {...register('email', {
                          required: 'Email is required',
                          pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                        })} />
                    </Field>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Phone (optional)" hint="So we can call you if needed">
                      <IconInput icon={Phone} type="tel" placeholder="0712 345 678" autoComplete="tel"
                        {...register('phone')} />
                    </Field>
                    <Field label="Topic *">
                      <select className="input" {...register('topic')}>
                        {topics.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </Field>
                  </div>

                  <Field label="How can we help? *" error={errors.message?.message}>
                    <textarea rows={6} maxLength={MAX} placeholder="Tell us a little about your question…"
                      aria-invalid={errors.message ? 'true' : undefined}
                      className={`input resize-y ${errors.message ? 'border-red-400' : ''}`}
                      {...register('message', {
                        required: 'Please write a message',
                        minLength: { value: 10, message: 'Please write at least 10 characters' },
                      })} />
                    <span className="mt-1 block text-right text-xs text-gray-400">{len} / {MAX}</span>
                  </Field>

                  {/* Honeypot: hidden from people, filled in by bots */}
                  <div className="absolute -left-[9999px]" aria-hidden="true">
                    <label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label>
                  </div>

                  <button className="btn-primary w-full py-3 text-base sm:w-auto sm:px-8" disabled={isSubmitting}>
                    {isSubmitting
                      ? <><Loader2 size={18} className="animate-spin" /> Sending…</>
                      : <><Send size={18} /> Send message</>}
                  </button>
                </form>
              </>
            )}
          </div>

          {/* ---------- Side cards ---------- */}
          <div className="space-y-4">
            {contactCards.length > 0 && (
              <div className="card divide-y divide-gray-100">
                {contactCards.map(([Icon, label, value, href]) => (
                  <div key={label} className="flex items-start gap-3 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy text-accent">
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
                      {href
                        ? <a href={href(value)} className="break-words font-semibold text-navy hover:text-accent-dark">{value}</a>
                        : <p className="font-semibold text-navy">{value}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy/5 text-navy"><HelpCircle size={20} /></span>
              <h3 className="mt-3 font-semibold text-navy">Looking for a quick answer?</h3>
              <p className="mt-1 text-sm text-gray-600">Common questions about listing, viewings and rent payments are answered on our About page.</p>
              <Link to="/about" className="mt-3 inline-block text-sm font-semibold text-navy hover:text-accent-dark">Read the FAQ →</Link>
            </div>

            <div className="card p-5">
              <h3 className="font-semibold text-navy">Question about a property?</h3>
              <p className="mt-1 text-sm text-gray-600">
                Use the enquiry form on the listing page instead. It goes straight to the owner or agent,
                who can answer faster than we can.
              </p>
              <Link to="/properties" className="mt-3 inline-block text-sm font-semibold text-navy hover:text-accent-dark">Browse listings →</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}