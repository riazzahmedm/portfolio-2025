// Saves everything in the database to your computer: every table as a JSON file and every uploaded photo.
//   node scripts/backup-db.mjs                 → backups/2026-12-03/ in this project (git-ignored)
//   node scripts/backup-db.mjs ~/Backups/site  → backups/ goes under that folder instead (use a synced or external drive)
// Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local. The files hold private data (orders, addresses,
// drafts): never commit them (this repo is public) and keep them somewhere only you can reach.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs'
import { resolve, join, dirname } from 'path'
import { homedir } from 'os'
import { createClient } from '@supabase/supabase-js'

// Keys come from .env.local on your computer, or straight from the environment (the weekly GitHub Actions job)
const envPath = resolve(process.cwd(), '.env.local')
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim(); if (!t || t.startsWith('#')) continue
    const eq = t.indexOf('='); if (eq === -1) continue
    const k = t.slice(0, eq).trim(), v = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '')
    if (!(k in process.env)) process.env[k] = v
  }
}
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) { console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local or the environment'); process.exit(1) }

const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

const TABLES = [
  'logs', 'watchlist', 'movie_lists', 'movie_list_items', 'series_progress',
  'places', 'place_visits', 'blog_posts', 'art_pieces',
  'shop_categories', 'shop_tags', 'shop_products', 'shop_product_tags', 'shop_variants',
  'shop_orders', 'shop_order_items', 'shop_bundle_deals', 'shop_coupons', 'shop_settings', 'shop_events',
  'travel_places', 'travel_journeys',
]
// Tables added later: until their SQL has been run they are skipped, so the weekly backup does not fail
const OPTIONAL = new Set(['travel_places', 'travel_journeys'])
const BUCKETS = ['blog-images', 'shop-images', 'place-photos']

const base = process.argv[2] ? resolve(process.argv[2].replace(/^~/, homedir())) : process.cwd()
const day = new Date().toISOString().slice(0, 10)
const root = join(base, 'backups', day)
mkdirSync(root, { recursive: true })

const problems = []
let rows = 0, files = 0

for (const table of TABLES) {
  const all = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select('*').range(from, from + 999)
    if (error) {
      if (!(OPTIONAL.has(table) && error.code === 'PGRST205')) problems.push(`${table}: ${error.message}`)
      break
    }
    all.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  writeFileSync(join(root, `${table}.json`), JSON.stringify(all, null, 2))
  rows += all.length
  console.log(`${table.padEnd(20)} ${String(all.length).padStart(6)} rows`)
}

async function walk(bucket, prefix = '') {
  const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000 })
  if (error) { problems.push(`${bucket}/${prefix}: ${error.message}`); return }
  for (const item of data ?? []) {
    const path = prefix ? `${prefix}/${item.name}` : item.name
    if (item.id === null) { await walk(bucket, path); continue }            // a folder
    const { data: blob, error: e } = await db.storage.from(bucket).download(path)
    if (e || !blob) { problems.push(`${bucket}/${path}: ${e?.message ?? 'empty'}`); continue }
    const out = join(root, 'files', bucket, path)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, Buffer.from(await blob.arrayBuffer()))
    files++
  }
}
for (const bucket of BUCKETS) await walk(bucket)

console.log(`\nSaved ${rows} rows and ${files} files to ${root}`)
if (problems.length) { console.error(`\n${problems.length} problem(s):`); for (const p of problems) console.error('  - ' + p); process.exit(2) }
