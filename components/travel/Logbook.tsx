import { MODES, MODE_KEYS, formatDate, journeyName, totalKm, type Atlas, type AtlasJourney, type AtlasPlace } from '@/lib/travel-core'
import { icon } from './vehicles'

export const howTravelled = (journey: AtlasJourney) => [...new Set(journey.legs.map(l => MODES[l.mode].name.toLowerCase()))].join(', ')

const rounded = (km: number) => (km < 100 ? Math.round(km / 5) * 5 : Math.round(km / 50) * 50).toLocaleString('en-IN')

const Drawing = ({ mode, size }: { mode: keyof typeof MODES; size: number }) =>
  <b title={MODES[mode].name} dangerouslySetInnerHTML={{ __html: icon(mode, size) }} />

interface Props {
  atlas: Atlas
  places: Record<string, AtlasPlace>
  admin: boolean
  open: boolean | null
  selected: string | null
  onShow: (journey: AtlasJourney) => void
  onAdd: () => void
  onDelete: (journey: AtlasJourney) => void
}

/** Every journey, newest first. Tapping one draws it on the map. */
export default function Logbook({ atlas, places, admin, open, selected, onShow, onAdd, onDelete }: Props) {
  const { journeys } = atlas
  const state = open === null ? 'auto' : open ? 'shown' : 'hidden'
  return (
    <aside className={`at-log at-sheet ${state}`} aria-label="Logbook">
      <h2>Logbook</h2>
      <div className="km">
        {journeys.length === 0 ? 'No journeys yet' : `${journeys.length} ${journeys.length === 1 ? 'journey' : 'journeys'}, about ${rounded(totalKm(journeys, places))} km as the crow flies`}
        {admin && <button type="button" className="at-ticket" onClick={onAdd}>Add journey</button>}
      </div>
      <div className="key">
        {MODE_KEYS.map(m => (
          <span key={m}><Drawing mode={m} size={17} /><i style={{ borderColor: MODES[m].color, borderTopStyle: MODES[m].dash === null ? 'solid' : m === 'foot' ? 'dotted' : 'dashed' }} />{MODES[m].name}</span>
        ))}
      </div>
      <ol>
        {[...journeys].reverse().map(journey => {
          const [year, , day] = journey.date.split('-')
          const month = formatDate(journey.date.slice(0, 7)).split(' ')[0]
          return (
            <li key={journey.id}>
              <button type="button" className={`entry${selected === journey.id ? ' on' : ''}`} onClick={() => onShow(journey)}>
                <span className="d">{day ? Number(day) : month}<small>{day ? `${month} ’${year.slice(2)}` : `’${year.slice(2)}`}</small></span>
                <span>
                  {journeyName(journey, places)}<br />
                  <span className="how">{[...new Set(journey.legs.map(l => l.mode))].map(m => <Drawing key={m} mode={m} size={18} />)} {howTravelled(journey)}</span>
                </span>
              </button>
              {admin && <button type="button" className="remove" aria-label={`Delete the journey of ${formatDate(journey.date)}`} onClick={() => onDelete(journey)}>×</button>}
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
