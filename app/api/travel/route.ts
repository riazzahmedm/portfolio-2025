import { isAdmin } from '@/lib/admin-auth'
import { dbError } from '@/lib/api-error'
import { readAtlas } from '@/lib/travel.server'

/** Public read. The answer depends on who asks (visitors get month and year only), so it must never be shared or cached. */
export async function GET() {
  const admin = await isAdmin()
  const result = await readAtlas(admin)
  if ('error' in result) return dbError(result.error)
  return Response.json({ ...result.atlas, ready: result.ready, admin }, { headers: { 'Cache-Control': 'private, no-store' } })
}
