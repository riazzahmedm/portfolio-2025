'use client'
import { useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { compressImage } from '@/lib/compress-image'
import { MAX_PHOTOS, type AtlasPlace, type Status } from '@/lib/travel-core'
import { ApiError, api, today } from './api'

export interface Spot { lat: number; lng: number; name: string; country: string; from: 'map' | 'search' }
type Hit = Omit<Spot, 'from'> & { label: string }

const STATUS_NAMES: [Status, string][] = [['wishlist', 'Still to go'], ['visited', 'Been there'], ['via', 'Passed through']]

interface Props {
  place?: AtlasPlace
  spot: Spot | null
  onSpot: (spot: Spot) => void
  onClose: () => void
  onSaved: (id: string, justVisited: boolean) => void
  onDeleted: () => void
  onDuplicate: (id: string) => void
}

/** Admin: add a place (search for it, or tap the map) or edit one. */
export default function PlaceForm({ place, spot, onSpot, onClose, onSaved, onDeleted, onDuplicate }: Props) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [name, setName] = useState(place?.name ?? '')
  const [country, setCountry] = useState(place?.country ?? '')
  const [status, setStatus] = useState<Status>(place?.status ?? 'wishlist')
  const [date, setDate] = useState(place?.dates[0] ?? '')
  const [note, setNote] = useState(place?.note ?? '')
  const [blog, setBlog] = useState(place?.blog ?? '')
  const [photos, setPhotos] = useState(place?.photos ?? [])
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)

  // A new spot (tapped or searched) brings its name with it
  const [filled, setFilled] = useState(spot)
  if (spot !== filled) {
    setFilled(spot)
    if (spot && (spot.name || spot.country)) { setName(spot.name); setCountry(spot.country) }
  }

  const search = async () => {
    if (!query.trim() || searching) return
    setSearching(true)
    try {
      setHits(await api<Hit[]>(`/api/travel/geocode?q=${encodeURIComponent(query.trim())}`))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The search did not answer')
    } finally {
      setSearching(false)
    }
  }

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    try {
      for (const file of [...files].slice(0, MAX_PHOTOS - photos.length)) {
        const form = new FormData()
        form.append('file', await compressImage(file))
        const { url } = await api<{ url: string }>('/api/travel/upload', 'POST', form)
        setPhotos(list => [...list, url])
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The photo did not upload')
    } finally {
      setBusy(false)
    }
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!place && !spot) { toast.error('Search for the place, or tap it on the map'); return }
    const justVisited = status === 'visited' && place?.status !== 'visited'
    const body = {
      name, country, status, note, photos, blog_slug: blog,
      visited_on: status === 'visited' ? date || (justVisited ? today() : null) : null,
      ...(spot ? { lat: spot.lat, lng: spot.lng } : {}),
    }
    setBusy(true)
    try {
      if (place) {
        await api(`/api/travel/places/${place.id}`, 'PATCH', body)
        onSaved(place.id, justVisited)
      } else {
        const { id } = await api<{ id: string }>('/api/travel/places', 'POST', body)
        onSaved(id, justVisited)
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.body?.id) { toast('Already on your map'); onDuplicate(err.body.id) }
      else toast.error(err instanceof Error ? err.message : 'That did not save')
      setBusy(false)
    }
  }

  const remove = async () => {
    setAsking(false)
    try {
      await api(`/api/travel/places/${place!.id}`, 'DELETE')
      onDeleted()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That did not delete')
    }
  }

  return (
    <section className="at-card at-sheet" aria-label={place ? `Edit ${place.name}` : 'Add a place'}>
      <i className="tape" />
      <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
      <h2>{place ? 'Edit this place' : 'A new place'}</h2>

      <div className="search">
        <input className="field" value={query} onChange={e => setQuery(e.target.value)} placeholder={place ? 'Search to move the pin' : 'Search, or tap the map'} aria-label="Search for a place"
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void search() } }} />
        <button type="button" className="at-ticket" onClick={search} disabled={searching}>{searching ? '…' : 'Search'}</button>
      </div>
      {hits && (
        <ul className="hits">
          {hits.length === 0 && <li>Nothing found. Tap the map instead.</li>}
          {hits.map(hit => (
            <li key={`${hit.lat},${hit.lng}`}>
              <button type="button" onClick={() => { setHits(null); onSpot({ lat: hit.lat, lng: hit.lng, name: hit.name, country: hit.country, from: 'search' }) }}>{hit.label}</button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={save}>
        <input className="field" value={name} onChange={e => setName(e.target.value)} placeholder="Name of the place" aria-label="Name of the place" maxLength={80} required />
        <input className="field" value={country} onChange={e => setCountry(e.target.value)} placeholder="Country" aria-label="Country" maxLength={60} />
        <div className="row" role="group" aria-label="Have you been?">
          {STATUS_NAMES.map(([key, label]) => <button key={key} type="button" className="at-ticket" aria-pressed={status === key} onClick={() => setStatus(key)}>{label}</button>)}
        </div>
        {status === 'visited' && <label className="labelled">When<input className="field" type="date" value={date} onChange={e => setDate(e.target.value)} /></label>}
        <textarea className="field" value={note} onChange={e => setNote(e.target.value)} placeholder="A line about it" aria-label="Note" maxLength={400} rows={2} />
        <input className="field" value={blog} onChange={e => setBlog(e.target.value)} placeholder="Blog story address, e.g. everest-base-camp-2026" aria-label="Blog story address" maxLength={120} />
        <div className="thumbs">
          {photos.map(url => (
            <div className="thumb" key={url}>
              <Image src={url} alt="" fill sizes="70px" />
              <button type="button" aria-label="Remove this photo" onClick={() => setPhotos(list => list.filter(u => u !== url))}>×</button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="at-ticket">Add photos<input type="file" accept="image/*" multiple hidden onChange={e => { void upload(e.target.files); e.target.value = '' }} /></label>
          )}
        </div>
        <div className="row">
          <button type="submit" className="at-ticket pri" disabled={busy}>{busy ? 'Saving…' : place ? 'Save' : 'Put it on the map'}</button>
          {place && <button type="button" className="at-ticket" onClick={() => setAsking(true)}>Delete</button>}
        </div>
      </form>
      {asking && <ConfirmModal title={`Delete ${place!.name}?`} description="Its photos go with it." onCancel={() => setAsking(false)} onConfirm={remove} />}
    </section>
  )
}
