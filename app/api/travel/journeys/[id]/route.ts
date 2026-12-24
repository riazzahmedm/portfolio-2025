import { isAdmin } from '@/lib/admin-auth'
import { dbError } from '@/lib/api-error'
import { supabase } from '@/lib/supabase'

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const { error } = await supabase.from('travel_journeys').delete().eq('id', id)
  if (error) return dbError(error)
  return Response.json({ ok: true })
}
