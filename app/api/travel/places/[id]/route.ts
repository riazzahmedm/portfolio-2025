import { isAdmin } from '@/lib/admin-auth'
import { dbError } from '@/lib/api-error'
import { supabase } from '@/lib/supabase'
import { sanitizeTravelPlace, type JourneyRow } from '@/lib/travel-core'
import { removePhotos } from '@/lib/travel.server'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(req: Request, { params }: Params) {
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const input = sanitizeTravelPlace(await req.json().catch(() => null), false)
  if ('error' in input) return Response.json({ error: input.error }, { status: 400 })

  const { data: before, error: readError } = await supabase.from('travel_places').select('photos').eq('id', id).single()
  if (readError) return dbError(readError)
  const { error } = await supabase.from('travel_places').update({ ...input.value, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) return dbError(error)
  const kept = input.value.photos as string[] | undefined
  if (kept) await removePhotos((before.photos ?? []).filter((u: string) => !kept.includes(u)))
  return Response.json({ ok: true })
}

/** A place that a journey passes through stays until the journey is removed, or the route would break. */
export async function DELETE(_req: Request, { params }: Params) {
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const { data: journeys, error: journeyError } = await supabase.from('travel_journeys').select('legs')
  if (journeyError) return dbError(journeyError)
  if ((journeys as Pick<JourneyRow, 'legs'>[]).some(j => j.legs.some(l => l.from === id || l.to === id))) {
    return Response.json({ error: 'A journey uses this place. Delete that journey first.' }, { status: 409 })
  }
  const { data, error } = await supabase.from('travel_places').delete().eq('id', id).select('photos').single()
  if (error) return dbError(error)
  await removePhotos(data.photos ?? [])
  return Response.json({ ok: true })
}
