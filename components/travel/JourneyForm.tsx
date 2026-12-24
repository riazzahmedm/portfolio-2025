'use client'
import { useState } from 'react'
import { toast } from 'sonner'
import { MODES, MODE_KEYS, type AtlasPlace, type Mode } from '@/lib/travel-core'
import { api, today } from './api'

interface Stop { to: string; mode: Mode; on: string }

/** Admin: add a journey as a starting place and the stops after it. */
export default function JourneyForm({ places, onClose, onSaved }: { places: AtlasPlace[]; onClose: () => void; onSaved: () => void }) {
  const [date, setDate] = useState(today)
  const [title, setTitle] = useState('')
  const [from, setFrom] = useState('')
  const [stops, setStops] = useState<Stop[]>([{ to: '', mode: 'flight', on: '' }])
  const [busy, setBusy] = useState(false)

  const options = [...places].sort((a, b) => a.name.localeCompare(b.name))
  const change = (i: number, patch: Partial<Stop>) => setStops(list => list.map((s, n) => (n === i ? { ...s, ...patch } : s)))

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    const legs = stops.map((s, i) => ({ from: i ? stops[i - 1].to : from, to: s.to, mode: s.mode, on: s.on }))
    setBusy(true)
    try {
      await api('/api/travel/journeys', 'POST', { travelled_on: date, title, legs })
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'That did not save')
      setBusy(false)
    }
  }

  const choose = (value: string, set: (id: string) => void, label: string) => (
    <select className="field" value={value} onChange={e => set(e.target.value)} aria-label={label} required>
      <option value="">{label}</option>
      {options.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  )

  return (
    <section className="at-card at-sheet" aria-label="Add a journey">
      <i className="tape" />
      <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
      <h2>A new journey</h2>
      <p className="country">A place that is not listed needs adding with “Add place” first.</p>
      <form onSubmit={save}>
        <label className="labelled">Set off on<input className="field" type="date" value={date} onChange={e => setDate(e.target.value)} required /></label>
        <input className="field" value={title} onChange={e => setTitle(e.target.value)} placeholder="Name it (optional)" aria-label="Name of the journey" maxLength={80} />
        {choose(from, setFrom, 'From')}
        {stops.map((stop, i) => (
          <fieldset key={i}>
            <select className="field" value={stop.mode} onChange={e => change(i, { mode: e.target.value as Mode })} aria-label="How">
              {MODE_KEYS.map(m => <option key={m} value={m}>{MODES[m].name}</option>)}
            </select>
            {choose(stop.to, to => change(i, { to }), 'To')}
            {stops.length > 1 && (
              <>
                <label className="labelled">Arrived (if another day)<input className="field" type="date" min={date} value={stop.on} onChange={e => change(i, { on: e.target.value })} /></label>
                <button type="button" className="at-ticket" onClick={() => setStops(list => list.filter((_, n) => n !== i))}>Remove stop</button>
              </>
            )}
          </fieldset>
        ))}
        <div className="row">
          <button type="button" className="at-ticket" onClick={() => setStops(list => [...list, { to: '', mode: list[list.length - 1].mode, on: '' }])}>Add a stop</button>
          <button type="submit" className="at-ticket pri" disabled={busy}>{busy ? 'Saving…' : 'Write it in the logbook'}</button>
        </div>
      </form>
    </section>
  )
}
