import { supabase } from './supabase'
import { buildAtlas, type Atlas, type JourneyRow, type PlaceRow } from './travel-core'

export const NOT_READY = 'Run the travel map SQL block in supabase/full-schema.sql first'

type DbError = { message: string; code?: string }

/** True when the two travel tables have not been created yet. */
export const travelNotReady = (error: DbError) =>
  error.code === '42P01' || error.code === 'PGRST205' || /travel_(places|journeys).*(does not exist|schema cache)/i.test(error.message)

export const notReadyResponse = () => Response.json({ error: NOT_READY }, { status: 503 })

/** The whole map as one viewer may see it. `ready` is false before the SQL has been run. */
export async function readAtlas(exact: boolean): Promise<{ ready: boolean; atlas: Atlas } | { error: DbError }> {
  const [places, journeys] = await Promise.all([
    supabase.from('travel_places').select('id, name, country, lat, lng, status, visited_on, note, photos, blog_slug').order('created_at'),
    supabase.from('travel_journeys').select('id, title, travelled_on, legs').order('travelled_on'),
  ])
  const error = places.error ?? journeys.error
  if (error) return travelNotReady(error) ? { ready: false, atlas: { places: [], journeys: [] } } : { error }
  return { ready: true, atlas: buildAtlas(places.data as PlaceRow[], journeys.data as JourneyRow[], exact) }
}

const BUCKET_PATH = '/storage/v1/object/public/place-photos/'

/** Best effort: a photo that cannot be removed only takes up space. */
export async function removePhotos(urls: string[]) {
  const paths = urls.map(u => u.split(BUCKET_PATH)[1]).filter((p): p is string => !!p && p.startsWith('travel/'))
  if (paths.length) await supabase.storage.from('place-photos').remove(paths)
}

/** `ilike` treats % and _ as wildcards; this makes a name match only itself. */
export const literal = (value: string) => value.replace(/[\\%_]/g, '\\$&')
