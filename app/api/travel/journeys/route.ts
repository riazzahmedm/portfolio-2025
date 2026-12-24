import { isAdmin } from '@/lib/admin-auth'
import { dbError } from '@/lib/api-error'
import { supabase } from '@/lib/supabase'
import { sanitizeJourney } from '@/lib/travel-core'
import { notReadyResponse, travelNotReady } from '@/lib/travel.server'

/** Admin: add a journey. Wishlist places it arrives at become visited, dated the day of arrival. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const input = sanitizeJourney(await req.json().catch(() => null))
  if ('error' in input) return Response.json({ error: input.error }, { status: 400 })
  const { legs } = input.value

  const ids = [...new Set(legs.flatMap(l => [l.from, l.to]))]
  const { data: places, error: placeError } = await supabase.from('travel_places').select('id, status').in('id', ids)
  if (placeError) return travelNotReady(placeError) ? notReadyResponse() : dbError(placeError, 400)
  if (places.length !== ids.length) return Response.json({ error: 'One of those places is no longer on the map' }, { status: 400 })

  const { data, error } = await supabase.from('travel_journeys').insert(input.value).select('id').single()
  if (error) return travelNotReady(error) ? notReadyResponse() : dbError(error)

  for (const place of places.filter(p => p.status === 'wishlist')) {
    const arrived = legs.find(l => l.to === place.id)
    if (arrived) await supabase.from('travel_places').update({ status: 'visited', visited_on: arrived.on }).eq('id', place.id)
  }
  return Response.json(data, { status: 201 })
}
