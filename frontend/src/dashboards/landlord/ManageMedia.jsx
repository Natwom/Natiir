import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { ArrowLeft, Camera, Video, Upload, Trash2, Loader2 } from 'lucide-react'
import client from '../../api/client'
import ListerLayout from '../../components/lister/ListerLayout'
import { errorText } from '../../utils/errors'
import {
  MAX_IMAGES, MAX_IMAGE_MB, MAX_VIDEO_MB, checkImages, checkVideo, mediaUrl,
} from '../../utils/media'

export default function ManageMedia() {
  const params = useParams()
  const id = params.id ?? params.propertyId ?? params.propId
  const qc = useQueryClient()
  const [busy, setBusy] = useState(false)

  const propQ = useQuery({
    queryKey: ['property-media', id],
    queryFn: async () => (await client.get(`/properties/${id}`)).data,
    enabled: Boolean(id),
  })

  const prop = propQ.data
  const images = prop?.images || []

  const refresh = async () => {
    await propQ.refetch()
    qc.invalidateQueries({ queryKey: ['my-properties'] })
  }

  const run = async (fn, okMsg) => {
    setBusy(true)
    try {
      await fn()
      toast.success(okMsg)
      await refresh()
    } catch (e) {
      toast.error(errorText(e, 'Upload failed'))
    } finally {
      setBusy(false)
    }
  }

  const addImages = (e) => {
    const res = checkImages(e.target.files, images.length)
    e.target.value = ''
    if (res.error) return toast.error(res.error)
    if (!res.files.length) return
    run(async () => {
      const fd = new FormData()
      res.files.forEach((f) => fd.append('files', f))
      await client.post(`/properties/${id}/images`, fd)
    }, 'Photos uploaded')
  }

  const removeImage = (imageId) => {
    if (!window.confirm('Remove this photo?')) return
    run(() => client.delete(`/properties/${id}/images/${imageId}`), 'Photo removed')
  }

  const addVideo = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const res = checkVideo(f)
    if (res.error) return toast.error(res.error)
    run(async () => {
      const fd = new FormData()
      fd.append('file', res.file)
      await client.post(`/properties/${id}/video`, fd)
    }, 'Video uploaded')
  }

  const removeVideo = () => {
    if (!window.confirm('Remove the video?')) return
    run(() => client.delete(`/properties/${id}/video`), 'Video removed')
  }

  return (
    <ListerLayout
      title="Photos and video"
      subtitle={prop ? prop.title : 'Manage the media for this listing'}
      actions={
        <Link to="/dashboard/landlord/properties" className="btn-outline">
          <ArrowLeft size={16} /> My properties
        </Link>
      }
    >
      {propQ.isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-gray-200" />
      ) : propQ.isError || !prop ? (
        <div className="card p-6 text-sm text-gray-600">
          Could not load this property.{' '}
          <button className="font-semibold text-navy underline" onClick={() => propQ.refetch()}>Try again</button>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-accent"><Camera size={20} /></span>
              <div>
                <h2 className="font-bold text-navy">Photos</h2>
                <p className="text-xs text-gray-500">
                  Up to {MAX_IMAGES} photos, JPG, PNG or WebP, {MAX_IMAGE_MB} MB each. The first is the cover.
                  Adding media to a published listing sends it back for review.
                </p>
              </div>
            </div>

            {images.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {images.map((img, i) => (
                  <div key={img.id} className="relative">
                    <img src={mediaUrl(img.url)} alt="" className="h-32 w-full rounded-lg object-cover" />
                    {i === 0 && <span className="absolute left-1 top-1 rounded bg-accent px-1.5 text-[10px] font-bold text-navy">COVER</span>}
                    <button type="button" aria-label="Remove photo" disabled={busy} onClick={() => removeImage(img.id)}
                      className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-red-600 disabled:opacity-50">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No photos yet.</p>
            )}

            <label className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-7 text-center transition hover:border-navy hover:bg-white ${busy ? 'pointer-events-none opacity-60' : ''}`}>
              {busy ? <Loader2 size={24} className="animate-spin text-gray-400" /> : <Upload size={24} className="text-gray-400" />}
              <span className="mt-2 text-sm font-semibold text-navy">{busy ? 'Uploading…' : 'Click to add photos'}</span>
              <span className="text-xs text-gray-400">{images.length} of {MAX_IMAGES} used</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addImages} disabled={busy} className="sr-only" />
            </label>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-accent"><Video size={20} /></span>
              <div>
                <h2 className="font-bold text-navy">Video (optional)</h2>
                <p className="text-xs text-gray-500">One MP4, MOV or WebM video, up to {MAX_VIDEO_MB} MB.</p>
              </div>
            </div>

            {prop.video_url && (
              <div className="mb-4">
                <video src={mediaUrl(prop.video_url)} controls className="max-h-64 w-full rounded-lg bg-black" />
                <button type="button" disabled={busy} onClick={removeVideo} className="mt-1 text-xs text-red-600 disabled:opacity-50">
                  Remove video
                </button>
              </div>
            )}

            <label className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center transition hover:border-navy hover:bg-white ${busy ? 'pointer-events-none opacity-60' : ''}`}>
              <Upload size={24} className="text-gray-400" />
              <span className="mt-2 text-sm font-semibold text-navy">
                {prop.video_url ? 'Click to replace the video' : 'Click to choose a video'}
              </span>
              <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={addVideo} disabled={busy} className="sr-only" />
            </label>
          </section>
        </div>
      )}
    </ListerLayout>
  )
}