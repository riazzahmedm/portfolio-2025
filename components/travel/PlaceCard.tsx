import Image from 'next/image'
import Link from 'next/link'
import { formatDate, type AtlasPlace } from '@/lib/travel-core'

interface Props {
  place: AtlasPlace
  admin: boolean
  onClose: () => void
  onLook: () => void
  onVisited: () => void
  onEdit: () => void
}

/** The index card for one place. */
export default function PlaceCard({ place, admin, onClose, onLook, onVisited, onEdit }: Props) {
  const when = [...new Set(place.dates.map(formatDate))]
  const [kind, mark] = place.status === 'wishlist' ? ['wish', 'Still to go']
    : place.status === 'via' ? ['wish', 'A stop on the way']
    : ['visited', place.visits > 1 ? `Arrived ${place.visits} times` : when[0] ? `Been, ${when[0]}` : 'Been there']

  return (
    <section className="at-card at-sheet" aria-label={place.name}>
      <i className="tape" />
      <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
      {place.photos.length > 0 && (
        <div className="photos">
          {place.photos.map((url, i) => (
            <div className="photo" key={url}>
              <Image src={url} alt={`${place.name}, photo ${i + 1}`} fill sizes="300px" />
            </div>
          ))}
        </div>
      )}
      <h2>{place.name}</h2>
      <div className="country">{place.country}</div>
      <span className={`mark ${kind}`}>{mark}</span>
      {place.status === 'visited' && place.visits > 1 && <div className="times">{[...when].reverse().join(' · ')}</div>}
      {place.note && <p className="note">{place.note}</p>}
      {place.blog && <p><Link href={`/blog/${place.blog}`}>Read the story</Link></p>}
      <div className="row">
        {admin && place.status !== 'visited' && <button type="button" className="at-ticket pri" onClick={onVisited}>I’ve been here</button>}
        <button type="button" className="at-ticket" onClick={onLook}>Take a closer look</button>
        {admin && <button type="button" className="at-ticket" onClick={onEdit}>Edit</button>}
      </div>
    </section>
  )
}
