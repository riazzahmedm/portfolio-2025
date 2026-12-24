import { isAdmin } from '@/lib/admin-auth'
import { dbError } from '@/lib/api-error'
import { supabase } from '@/lib/supabase'
import { sanitizeTravelPlace } from '@/lib/travel-core'
import { literal, notReadyResponse, travelNotReady } from '@/lib/travel.server'

/** Admin: add a place. One already on the map (same name and country) is reported instead of being added twice. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const input = sanitizeTravelPlace(await req.json().catch(() => null), true)
  if ('error' in input) return Response.json({ error: input.error }, { status: 400 })
  const { name, country } = input.value as { name: string; country?: string | null }

  let same = supabase.from('travel_places').select('id').ilike('name', literal(name))
  same = country ? same.ilike('country', literal(country)) : same.is('country', null)
  const { data: found, error: findError } = await same.limit(1).maybeSingle()
  if (findError) return travelNotReady(findError) ? notReadyResponse() : dbError(findError)
  if (found) return Response.json({ error: 'Already on your map', id: found.id }, { status: 409 })

  const { data, error } = await supabase.from('travel_places').insert(input.value).select('id').single()
  if (error) return dbError(error)
  return Response.json(data, { status: 201 })
}
