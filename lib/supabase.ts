import { createClient } from '@supabase/supabase-js'

// All Supabase access is server-side (API routes and server components only) — no NEXT_PUBLIC_ keys, and this file
// must never be imported from a client component.
//
// SECURITY MODEL: every table has row-level security ON and NO policies (see supabase/full-schema.sql), so the public
// (anon) key can read and write nothing. Data is therefore reached with the service-role key, and the API routes decide
// who may do what (isAdmin() for writes, "published only" filters for reads). If the anon key ever leaked, it would be useless.
const url        = process.env.SUPABASE_URL!
const anonKey    = process.env.SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// The shared client never holds a login: on a warm server instance it would otherwise keep whichever customer verified
// last and send their token with every later query. Anything that signs a customer in uses `createAuthClient()` instead.
const noSession = { auth: { persistSession: false, autoRefreshToken: false } } as const

/** The data client: service role, server only. */
export const supabase = createClient(url, serviceKey, noSession)

/** A throwaway client for one customer sign-in, verify or refresh call. It uses the anon key, because it only talks to Supabase Auth, never to the tables. */
export const createAuthClient = () => createClient(url, anonKey, noSession)
