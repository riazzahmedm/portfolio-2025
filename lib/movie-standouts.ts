// Saving "what stood out" before its column has been added to the database. Imports nothing, so it runs under node --test.

/**
 * 'none': not this problem. 'retry': nothing was picked, so save without the field.
 * 'run-sql': something was picked and would be lost, so tell the owner to add the column.
 */
export function standoutsFallback(error: { message?: string } | null | undefined, standouts: unknown): 'none' | 'retry' | 'run-sql' {
  if (!error || !/standouts/i.test(error.message ?? '')) return 'none'
  return Array.isArray(standouts) && standouts.length > 0 ? 'run-sql' : 'retry'
}

export const STANDOUTS_SQL_HINT = 'Run the "what stood out" line in supabase/full-schema.sql first'
