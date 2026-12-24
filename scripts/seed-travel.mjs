// Loads the travel map's starting places and journeys into Supabase.
//   node --env-file=.env.local scripts/seed-travel.mjs          shows what it would add
//   node --env-file=.env.local scripts/seed-travel.mjs --write  adds it
// The data is read from scripts/travel-seed.local.json, which git ignores (it holds exact travel dates).
// Run the travel map SQL block in supabase/full-schema.sql first. Safe to run again: what is there is left alone.
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) { console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (use --env-file=.env.local)'); process.exit(1) }
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const write = process.argv.includes('--write')

const seed = JSON.parse(await readFile(new URL('./travel-seed.local.json', import.meta.url), 'utf8'))
const check = ({ data, error }) => { if (error) { console.error(error.code === 'PGRST205' ? 'The travel tables are missing: run the SQL block in supabase/full-schema.sql first.' : error.message); process.exit(1) } return data }
const same = place => `${place.name}|${place.country ?? ''}`.toLowerCase()

const have = new Map(check(await db.from('travel_places').select('id, name, country')).map(p => [same(p), p.id]))
const missing = seed.places.filter(p => !have.has(same(p)))
console.log(`Places: ${missing.length} to add, ${seed.places.length - missing.length} already there`)
if (write && missing.length) {
  const added = check(await db.from('travel_places').insert(missing.map(({ key: _key, ...place }) => place)).select('id, name, country'))
  added.forEach(p => have.set(same(p), p.id))
}

const idOf = new Map(seed.places.map(p => [p.key, have.get(same(p)) ?? p.key]))
const journeys = seed.journeys.map(j => ({ travelled_on: j.date, title: j.title ?? null, legs: j.legs.map(l => ({ from: idOf.get(l.from), to: idOf.get(l.to), mode: l.mode, on: l.on })) }))
const route = j => `${j.travelled_on}|${j.legs.map(l => `${l.from}>${l.to}`).join(',')}`
const logged = new Set(check(await db.from('travel_journeys').select('travelled_on, legs')).map(route))
const fresh = journeys.filter(j => !logged.has(route(j)))
console.log(`Journeys: ${fresh.length} to add, ${journeys.length - fresh.length} already there`)
if (write && fresh.length) check(await db.from('travel_journeys').insert(fresh))

console.log(write ? 'Done.' : 'Nothing written. Add --write to do it.')
