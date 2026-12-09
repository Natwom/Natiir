import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { ArrowLeft, Info, Loader2 } from 'lucide-react'
import client from '../../api/client'
import ListerLayout from '../../components/lister/ListerLayout'
import LocationPicker from '../../components/LocationPicker'
import { statusOf } from '../../utils/listerStats'
import { errorText } from '../../utils/errors'

export default function ManageLocation() {
  const { id } = useParams()
  const qc = useQueryClient()
  const [loc, setLoc] = useState(null)
  const [ready, setReady] = useState(false)

  const { data: p, isLoading, isError } = useQuery({
    queryKey: ['property-location', id],
    queryFn: () => client.get(`/properties/${id}`).then((r) => r.data),
  })

  // Start from the saved pin once, so the map opens on it
  useEffect(() => {
    if (p && !ready) {
      setLoc(p.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : null)
      setReady(true)
    }
  }, [p, ready])

  const save = useMutation({
    mutationFn: () => client.patch(`/properties/${id}/location`, { latitude: loc.lat, longitude: loc.lng }),
    onSuccess: (res) => {
      const after = res.data.status
      toast.success(after === 'pending_approval' && p.status === 'published'
        ? 'Location saved. The listing is back in review because the pin moved.'
        : 'Location saved')
      qc.invalidateQueries({ queryKey: ['property-location', id] })
      qc.invalidateQueries({ queryKey: ['my-properties'] })
    },
    onError: (e) => toast.error(errorText(e, 'Could not save the location')),
  })

  const st = p ? statusOf(p.status) : null
  const changed = p && loc && (p.latitude !== loc.lat || p.longitude !== loc.lng)
  const hint = p ? [p.town, p.county].filter(Boolean).join(', ') : ''

  return (
    <ListerLayout
      title="Map location"
      subtitle={p ? `${p.title} (${p.reference})` : ''}
      actions={<Link to="/dashboard/landlord/properties" className="btn-outline"><ArrowLeft size={16} /> My properties</Link>}
    >
      {isLoading && <div className="h-80 animate-pulse rounded-2xl bg-gray-200" />}
      {isError && <div className="card p-8 text-center text-red-600">Could not load this listing.</div>}

      {p && ready && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-900">
            <Info size={18} className="shrink-0" />
            <p className="min-w-0 flex-1">
              Adding a pin to a listing that has none does not need a new review. Moving the pin of a published listing sends it back to our team.
            </p>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.pill}`}>{st.label}</span>
          </div>

          <section className="card p-5 sm:p-6">
            <LocationPicker value={loc} onChange={setLoc} hint={hint} className="h-96" />
            <div className="mt-5 flex justify-end">
              <button className="btn-primary" disabled={!loc || !changed || save.isPending} onClick={() => save.mutate()}>
                {save.isPending ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : 'Save location'}
              </button>
            </div>
          </section>
        </div>
      )}
    </ListerLayout>
  )
}