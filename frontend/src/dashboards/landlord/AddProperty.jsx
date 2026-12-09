import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  FileText, MapPin, ListChecks, Camera, Video, Check, Circle, Loader2, Upload, X,
} from 'lucide-react'
import client from '../../api/client'
import ListerLayout from '../../components/lister/ListerLayout'
import LocationPicker from '../../components/LocationPicker'
import { errorText } from '../../utils/errors'
import { COUNTIES, CATEGORIES } from '../../utils/kenya'
import { MAX_IMAGES, MAX_IMAGE_MB, MAX_VIDEO_MB, checkImages, checkVideo } from '../../utils/media'

const num = (v) => (v === '' || v == null ? null : Number(v))
const AMENITIES = ['Parking', 'Wi-Fi', 'Security', 'Water', 'Backup generator', 'Garden', 'Swimming pool', 'Gym', 'Balcony', 'Lift']

function Section({ icon: Icon, title, hint, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-accent"><Icon size={20} /></span>
        <div>
          <h2 className="font-bold text-navy">{title}</h2>
          {hint && <p className="text-xs text-gray-500">{hint}</p>}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function F({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1 block text-xs text-red-600">{error}</span>
        : hint ? <span className="mt-1 block text-xs text-gray-400">{hint}</span> : null}
    </label>
  )
}

export default function AddProperty() {
  const {
    register, handleSubmit, watch, setValue, formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { category: 'house', listing_type: 'rent' } })
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [images, setImages] = useState([])
  const [video, setVideo] = useState(null)
  const [loc, setLoc] = useState(null)

  const previews = useMemo(() => images.map((f) => URL.createObjectURL(f)), [images])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])
  const videoPreview = useMemo(() => (video ? URL.createObjectURL(video) : null), [video])
  useEffect(() => () => { if (videoPreview) URL.revokeObjectURL(videoPreview) }, [videoPreview])

  const [title, price, county, town] = watch(['title', 'price', 'county', 'town'])
  const amenityText = watch('amenities') || ''
  const amenityList = amenityText.split(',').map((s) => s.trim()).filter(Boolean)
  const rent = watch('listing_type') === 'rent'
  const searchHint = [town, county].map((s) => (s || '').trim()).filter(Boolean).join(', ')

  const checklist = [
    ['Title', (title || '').trim().length >= 3],
    ['Price', Number(price) > 0],
    ['Town and county', Boolean((county || '').trim() && (town || '').trim())],
    ['Pin on the map', Boolean(loc)],
    ['At least one photo', images.length > 0],
  ]
  const done = checklist.filter(([, ok]) => ok).length

  const toggleAmenity = (a) => {
    const has = amenityList.some((x) => x.toLowerCase() === a.toLowerCase())
    const next = has ? amenityList.filter((x) => x.toLowerCase() !== a.toLowerCase()) : [...amenityList, a]
    setValue('amenities', next.join(', '), { shouldDirty: true })
  }

  const pickImages = (e) => {
    const res = checkImages(e.target.files, images.length)
    e.target.value = ''
    if (res.error) return toast.error(res.error)
    setImages((prev) => [...prev, ...res.files])
  }

  const pickVideo = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const res = checkVideo(f)
    if (res.error) return toast.error(res.error)
    setVideo(res.file)
  }

  const onSubmit = async (d) => {
    let created
    try {
      const res = await client.post('/properties', {
        title: d.title.trim(),
        description: d.description?.trim() || null,
        category: d.category,
        listing_type: d.listing_type,
        price: Number(d.price),
        county: d.county.trim(),
        town: d.town.trim(),
        neighbourhood: d.neighbourhood?.trim() || null,
        bedrooms: num(d.bedrooms),
        bathrooms: num(d.bathrooms),
        latitude: loc ? loc.lat : null,
        longitude: loc ? loc.lng : null,
        amenities: amenityList,
      })
      created = res.data
    } catch (e) {
      return toast.error(errorText(e))
    }

    let mediaError = null
    try {
      if (images.length) {
        const fd = new FormData()
        images.forEach((f) => fd.append('files', f))
        await client.post(`/properties/${created.id}/images`, fd)
      }
      if (video) {
        const fd = new FormData()
        fd.append('file', video)
        await client.post(`/properties/${created.id}/video`, fd)
      }
    } catch (e) {
      mediaError = errorText(e, 'Upload failed')
    }

    await qc.invalidateQueries({ queryKey: ['my-properties'] })
    if (mediaError) {
      toast.warning(`Listing created, but the media upload failed: ${mediaError}`)
      navigate(`/dashboard/landlord/properties/${created.id}/media`)
    } else {
      toast.success('Listing submitted for approval')
      navigate('/dashboard/landlord/properties')
    }
  }

  return (
    <ListerLayout title="Add property" subtitle="New listings are reviewed by our team before they go live">
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <form id="add-property-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 lg:col-span-2">
          <Section icon={FileText} title="Basic information" hint="What are you listing, and for how much?">
            <F label="Title *" error={errors.title?.message}>
              <input className="input" placeholder="e.g. Spacious 3 bedroom maisonette in Kilimani"
                {...register('title', { required: 'Title is required', minLength: { value: 3, message: 'At least 3 characters' } })} />
            </F>
            <F label="Description">
              <textarea className="input resize-y" rows={5} placeholder="Describe the property, the neighbourhood and what is included…"
                {...register('description')} />
            </F>
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Category">
                <select className="input" {...register('category')}>
                  {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </F>
              <F label="Listing type">
                <select className="input" {...register('listing_type')}>
                  <option value="rent">For rent</option>
                  <option value="sale">For sale</option>
                </select>
              </F>
            </div>
            <F label={`Price (KSh)${rent ? ' per month' : ''} *`} error={errors.price?.message}>
              <input className="input" type="number" step="any" min="0" inputMode="decimal" placeholder={rent ? 'e.g. 35000' : 'e.g. 8500000'}
                {...register('price', { required: 'Price is required', min: { value: 1, message: 'Must be above 0' } })} />
            </F>
          </Section>

          <Section icon={MapPin} title="Location" hint="Tell people where it is, then drop a pin so it shows on the map.">
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="County *" error={errors.county?.message}>
                <input className="input" list="counties" placeholder="e.g. Nairobi"
                  {...register('county', { required: 'County is required' })} />
                <datalist id="counties">{COUNTIES.map((c) => <option key={c} value={c} />)}</datalist>
              </F>
              <F label="Town *" error={errors.town?.message}>
                <input className="input" placeholder="e.g. Westlands" {...register('town', { required: 'Town is required' })} />
              </F>
            </div>
            <F label="Neighbourhood (optional)">
              <input className="input" placeholder="e.g. Kilimani" {...register('neighbourhood')} />
            </F>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-gray-700">Pin the exact spot on the map</span>
              <LocationPicker value={loc} onChange={setLoc} hint={searchHint} />
            </div>
          </Section>

          <Section icon={ListChecks} title="Details and amenities">
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Bedrooms"><input className="input" type="number" min="0" placeholder="0" {...register('bedrooms')} /></F>
              <F label="Bathrooms"><input className="input" type="number" min="0" placeholder="0" {...register('bathrooms')} /></F>
            </div>
            <F label="Amenities" hint="Tap to add, or type your own separated by commas">
              <input className="input" placeholder="Parking, Wi-Fi, Security" {...register('amenities')} />
            </F>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((a) => {
                const on = amenityList.some((x) => x.toLowerCase() === a.toLowerCase())
                return (
                  <button type="button" key={a} onClick={() => toggleAmenity(a)} aria-pressed={on}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      on ? 'border-navy bg-navy text-accent' : 'border-gray-200 text-gray-600 hover:border-navy'}`}>
                    {on && '✓ '}{a}
                  </button>
                )
              })}
            </div>
          </Section>

          <Section icon={Camera} title="Photos" hint={`Up to ${MAX_IMAGES} photos, JPG, PNG or WebP, ${MAX_IMAGE_MB} MB each. The first is the cover.`}>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center transition hover:border-navy hover:bg-white">
              <Upload size={26} className="text-gray-400" />
              <span className="mt-2 text-sm font-semibold text-navy">Click to choose photos</span>
              <span className="text-xs text-gray-400">{images.length} of {MAX_IMAGES} selected</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={pickImages} className="sr-only" />
            </label>
            {previews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {previews.map((src, i) => (
                  <div key={src} className="relative">
                    <img src={src} alt="" className="h-24 w-full rounded-lg object-cover" />
                    {i === 0 && <span className="absolute left-1 top-1 rounded bg-accent px-1.5 text-[10px] font-bold text-navy">COVER</span>}
                    <button type="button" aria-label="Remove photo"
                      onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white"><X size={12} /></button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section icon={Video} title="Video (optional)" hint={`One MP4, MOV or WebM video, up to ${MAX_VIDEO_MB} MB.`}>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center transition hover:border-navy hover:bg-white">
              <Upload size={24} className="text-gray-400" />
              <span className="mt-2 text-sm font-semibold text-navy">{video ? video.name : 'Click to choose a video'}</span>
              <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={pickVideo} className="sr-only" />
            </label>
            {videoPreview && (
              <div>
                <video src={videoPreview} controls className="max-h-56 w-full rounded-lg bg-black" />
                <button type="button" className="mt-1 text-xs text-red-600" onClick={() => setVideo(null)}>Remove video</button>
              </div>
            )}
          </Section>

          <button className="btn-primary w-full py-3 text-base" disabled={isSubmitting}>
            {isSubmitting ? <><Loader2 size={18} className="animate-spin" /> Submitting…</> : 'Submit for approval'}
          </button>
        </form>

        {/* ---------- Checklist ---------- */}
        <aside className="card p-5 lg:sticky lg:top-8">
          <h2 className="font-bold text-navy">Ready to submit?</h2>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(done / checklist.length) * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-gray-500">{done} of {checklist.length} done</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {checklist.map(([label, ok]) => (
              <li key={label} className={`flex items-center gap-2 ${ok ? 'text-gray-900' : 'text-gray-400'}`}>
                {ok ? <Check size={16} className="text-green-600" /> : <Circle size={16} />} {label}
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-lg bg-gray-50 p-3 text-xs text-gray-500">
            Listings with a map pin, several clear photos and an accurate location get more enquiries. You can change the pin or photos later from <strong>My properties</strong>.
          </div>
        </aside>
      </div>
    </ListerLayout>
  )
}